// 调上游 API（DeepSeek、阿里云百炼、火山引擎豆包语音）的公共部分：错误类型、错误解析、退避重试、SSE 读取。
// 只用 Node 内置 fetch / WebSocket，不引入 SDK。原来在 dashscope.ts 里，现在各家共用；dashscope.ts 保留同名导出。
//
// 各家的错误码怎么归类（出处见各自模块的注释）：
// - 429 / 408 / 500 / 502 / 503 / 504：可以退避重试（百炼的 insufficient_quota、欠费除外）；
// - 402（DeepSeek 余额不足）、401 / 403（鉴权）、400 / 422（参数）：不重试；
// - 内容安全拦截：百炼 data_inspection_failed，DeepSeek「Content Exists Risk」（HTTP 400）——给访客友好提示，不写历史。
import { errMessage } from './log.js';
import { isRecord, sleep } from './util.js';

export type UpstreamId = 'deepseek' | 'qwen' | 'doubao';

export class UpstreamError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly requestId?: string,
    readonly retryAfterMs?: number,
    readonly provider?: UpstreamId,
  ) {
    super(message || `上游 HTTP ${status}`);
    this.name = 'UpstreamError';
  }

  /** 输入或输出被内容安全拦截 */
  get contentBlocked(): boolean {
    return isContentBlocked(this.code, this.message);
  }

  /** 限流和 5xx 可以退避重试；额度用完、欠费、余额不足、参数错误、鉴权错误不重试 */
  get retryable(): boolean {
    if (this.contentBlocked) return false;
    const hay = `${this.code} ${this.message}`;
    if (this.status === 429) return !/insufficient_quota|AllocationQuota|Arrearage|quota exceeded(?! for types: concurrency)/i.test(hay);
    return this.status === 408 || this.status === 500 || this.status === 502 || this.status === 503 || this.status === 504;
  }
}

/** 网络层错误（连接失败、连接被重置、流读到一半断开），没有 HTTP 状态码 */
export class UpstreamNetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UpstreamNetworkError';
  }
}

/** 等上游超时（单独一类：语音接口超时不再重试，免得访客干等两倍时间） */
export class UpstreamTimeoutError extends UpstreamNetworkError {
  constructor(message: string) {
    super(message);
    this.name = 'UpstreamTimeoutError';
  }
}

/**
 * 内容安全拦截的特征：
 * - 百炼：code / type 为 data_inspection_failed（DataInspectionFailed），说明里有 inappropriate content；
 * - DeepSeek（https://api-docs.deepseek.com/zh-cn/guides/safety ，2026-11-18 查阅）：
 *   「未通过审核时，请求返回 400 Content Exists Risk」。
 */
export function isContentBlocked(code?: string, message?: string): boolean {
  return (
    /data_inspection_failed|DataInspectionFailed|content_exists_risk/i.test(code ?? '') ||
    /inappropriate content|Content Exists Risk/i.test(message ?? '')
  );
}

/** Authorization: Bearer（DeepSeek 和百炼都用这种） */
export function bearerHeaders(apiKey: string, extra: Record<string, string> = {}): Record<string, string> {
  return { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', ...extra };
}

function parseRetryAfter(v: string | null): number | undefined {
  if (!v) return undefined;
  const sec = Number(v);
  if (Number.isFinite(sec) && sec >= 0) return Math.round(sec * 1000);
  const at = Date.parse(v);
  return Number.isFinite(at) ? Math.max(0, at - Date.now()) : undefined;
}

/** 从一段 JSON（OpenAI 兼容 {error:{…}}、百炼原生 {code,message,request_id}、豆包 {code:int,message}）里取错误码和说明 */
export function errorFields(body: unknown): { code: string; message: string; requestId?: string } | undefined {
  if (!isRecord(body)) return undefined;
  const rid = typeof body.request_id === 'string' ? body.request_id : typeof body.id === 'string' ? body.id : undefined;
  if (isRecord(body.error)) {
    const e = body.error;
    const code = [e.code, e.type].find((x) => (typeof x === 'string' && x) || typeof x === 'number');
    return { code: code === undefined ? '' : String(code), message: typeof e.message === 'string' ? e.message : '', requestId: rid };
  }
  if (typeof body.error === 'string' && body.error) return { code: '', message: body.error, requestId: rid };
  if ((typeof body.code === 'string' && body.code) || typeof body.code === 'number') {
    if (typeof body.message === 'string') return { code: String(body.code), message: body.message, requestId: rid };
  }
  return undefined;
}

/** 非 2xx 响应 → UpstreamError（只读前 64KB） */
export async function readError(res: Response, provider?: UpstreamId): Promise<UpstreamError> {
  let text = '';
  try {
    text = (await res.text()).slice(0, 64 * 1024);
  } catch {
    /* 读不出来就算了 */
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = undefined;
  }
  const f = errorFields(parsed);
  return new UpstreamError(
    res.status,
    f?.code ?? '',
    f?.message || text.slice(0, 300) || res.statusText,
    f?.requestId ?? res.headers.get('x-request-id') ?? res.headers.get('x-tt-logid') ?? undefined,
    parseRetryAfter(res.headers.get('retry-after')),
    provider,
  );
}

/** 重试的基础间隔；UPSTREAM_RETRY_BASE_MS（旧名 DASHSCOPE_RETRY_BASE_MS）只给测试用 */
export const RETRY_BASE_MS = (() => {
  const n = Number(process.env.UPSTREAM_RETRY_BASE_MS ?? process.env.DASHSCOPE_RETRY_BASE_MS);
  return Number.isFinite(n) && n >= 1 ? n : 700;
})();

export interface RetryOptions {
  /** 最多重试几次（不含第一次） */
  retries: number;
  signal?: AbortSignal;
  /** 每次重试前回调（给访客发「再整理一下」之类的状态） */
  onRetry?: (err: unknown, attempt: number, delayMs: number) => void | Promise<void>;
  /** 自定义哪些错误可以重试；默认：UpstreamError.retryable 和网络错误 */
  shouldRetry?: (err: unknown) => boolean;
}

export function defaultShouldRetry(err: unknown): boolean {
  if (err instanceof UpstreamError) return err.retryable;
  return err instanceof UpstreamNetworkError;
}

/** 指数退避 + 抖动；服务端给了 Retry-After 就至少等那么久（最多 8 秒） */
export function backoffMs(attempt: number, err: unknown): number {
  const exp = Math.min(5000, RETRY_BASE_MS * 2 ** (attempt - 1)) * (1 + Math.random() * 0.3);
  const ra = err instanceof UpstreamError ? err.retryAfterMs : undefined;
  return Math.round(ra !== undefined ? Math.min(8000, Math.max(exp, ra)) : exp);
}

export async function withRetry<T>(fn: (attempt: number) => Promise<T>, opts: RetryOptions): Promise<T> {
  const should = opts.shouldRetry ?? defaultShouldRetry;
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      if (opts.signal?.aborted || attempt >= opts.retries || !should(err)) throw err;
      const delay = backoffMs(attempt + 1, err);
      await opts.onRetry?.(err, attempt + 1, delay);
      await sleep(delay, opts.signal);
      if (opts.signal?.aborted) throw err;
    }
  }
}

/** fetch 的网络层异常（不是 HTTP 错误）统一包成 UpstreamNetworkError；中止（AbortError / TimeoutError）原样抛出 */
export async function fetchOrNetworkError(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (err) {
    if (init.signal?.aborted || (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError'))) throw err;
    throw new UpstreamNetworkError(errMessage(err));
  }
}

/**
 * 逐条读出 SSE 的 data 负载（多行 data 按规范用换行拼起来）。注释行（如 DeepSeek 排队时发的 `: keep-alive`）、
 * event/id/retry 行都忽略。每读到一块字节就调一次 onBytes（可不传）。
 */
export async function* readSseData(
  body: ReadableStream<Uint8Array>,
  onBytes?: () => void,
): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  let data: string[] = [];
  const read = async () => {
    try {
      return await reader.read();
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') throw err;
      throw new UpstreamNetworkError(`读流时连接断开：${errMessage(err)}`);
    }
  };
  try {
    for (;;) {
      const chunk = await read();
      if (chunk.done) break;
      onBytes?.();
      buf += decoder.decode(chunk.value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf('\n')) >= 0) {
        let line = buf.slice(0, nl);
        buf = buf.slice(nl + 1);
        if (line.endsWith('\r')) line = line.slice(0, -1);
        if (line === '') {
          if (data.length) {
            yield data.join('\n');
            data = [];
          }
          continue;
        }
        if (line.startsWith(':')) continue;
        const colon = line.indexOf(':');
        const field = colon < 0 ? line : line.slice(0, colon);
        let value = colon < 0 ? '' : line.slice(colon + 1);
        if (value.startsWith(' ')) value = value.slice(1);
        if (field === 'data') data.push(value);
      }
    }
    buf += decoder.decode();
    if (buf.trim().startsWith('data:')) data.push(buf.trim().slice(5).trimStart());
    if (data.length) yield data.join('\n');
  } finally {
    // 提前结束（收到 [DONE]、出错、被中止）时也把底层连接关掉
    reader.cancel().catch(() => {});
  }
}

/** 逐行读出换行分隔的 JSON（豆包语音合成的 HTTP Chunked 响应就是这样，一行一个 JSON 对象） */
export async function* readJsonLines(body: ReadableStream<Uint8Array>, onBytes?: () => void): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  const read = async () => {
    try {
      return await reader.read();
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError')) throw err;
      throw new UpstreamNetworkError(`读流时连接断开：${errMessage(err)}`);
    }
  };
  try {
    for (;;) {
      const chunk = await read();
      if (chunk.done) break;
      onBytes?.();
      buf += decoder.decode(chunk.value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line) yield line;
      }
    }
    buf += decoder.decode();
    if (buf.trim()) yield buf.trim();
  } finally {
    reader.cancel().catch(() => {});
  }
}
