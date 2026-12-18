// OpenAI 兼容 Chat Completions（DeepSeek 官方 API）：流式对话 + 非流式小任务（翻译、摘要）。Node 内置 fetch，不引 SDK。
// 从豚豚服务端裁剪而来：去掉了工具循环，保留重试、看门狗、关思考、可选参数被拒时自动调整、内容安全处理。
//
// 一轮的流程：一次流式调用，text 事件原样转发增量（含 [[P03]] 标记）；答完后解析标记，发 basis，
// 有 [[HANDOFF]] 再发 offer-handoff 卡片。本轮消息整轮成功才一次性追加进历史。
// - 内容安全拦截：住客看到友好提示，本轮一条都不写进历史；
// - 出错或住客中途离开：本轮不写历史（下一轮重新问即可）。
import type { ChatEvent, Lang } from '../../src/shared/types.js';
import { t } from '../i18n.js';
import { getKb } from '../kb.js';
import { errMessage, log } from '../log.js';
import { parseMarkers } from '../markers.js';
import { buildTurnContext, composeUserContent, getSystemPrompt } from '../prompt/index.js';
import type { ChatEmitter } from '../sse.js';
import { type ChatMessage, store } from '../store.js';
import {
  UpstreamError,
  UpstreamNetworkError,
  bearerHeaders,
  errorFields,
  fetchOrNetworkError,
  readError,
  readSseData,
  withRetry,
} from '../upstream.js';
import { isRecord } from '../util.js';
import { MAX_TURNS, TurnError, type TurnInput, collectDeskNotes, markDeskNotesSeen } from './turn.js';

const BASE_MAX_TOKENS = 2048;
/** 429 / 5xx / 连接失败的退避重试次数（不含第一次） */
const HTTP_RETRIES = 2;

function envMs(name: string, fallback: number, min: number): number {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n >= min ? n : fallback;
}
/** 看门狗：等响应头最多这么久；之后多久没有新的 data 事件就判定卡住（只认 data，不认 keep-alive 注释） */
const CONNECT_TIMEOUT_MS = envMs('LLM_CONNECT_TIMEOUT_MS', 30_000, 100);
const STREAM_IDLE_MS = envMs('STREAM_IDLE_MS', 45_000, 100);
/** 非流式小任务（翻译、摘要）的总超时 */
const COMPLETE_TIMEOUT_MS = envMs('LLM_COMPLETE_TIMEOUT_MS', 25_000, 100);

export interface ChatProfile {
  label: string;
  chatUrl: string;
  apiKey: string;
  model: string;
  thinking: boolean;
  safetyCheck?: 'high';
}

/** 某个可选参数被 400/422 拒绝（报错里点名了它）时，去掉或换掉它重试，之后都不再发 */
interface CompatState {
  maxTokens: boolean;
  /** primary：thinking 对象；alt：reasoning_effort；none：不发 */
  thinking: 'primary' | 'alt' | 'none';
  streamOptions: boolean;
  safetyCheck: boolean;
}

export class ChatProvider {
  readonly compat: CompatState;
  readonly id = 'deepseek' as const;

  constructor(readonly profile: ChatProfile) {
    this.compat = { maxTokens: true, thinking: 'primary', streamOptions: true, safetyCheck: !!profile.safetyCheck };
  }

  get model(): string {
    return this.profile.model;
  }

  buildBody(messages: unknown[], maxTokens: number, stream: boolean): Record<string, unknown> {
    const p = this.profile;
    const c = this.compat;
    const body: Record<string, unknown> = { model: p.model, messages, stream };
    if (stream && c.streamOptions) body.stream_options = { include_usage: true };
    if (c.thinking === 'primary') body.thinking = { type: p.thinking ? 'enabled' : 'disabled' };
    else if (c.thinking === 'alt') body.reasoning_effort = p.thinking ? 'high' : 'none';
    if (c.maxTokens) body.max_tokens = maxTokens;
    if (c.safetyCheck && p.safetyCheck) body.safety_check = { level: p.safetyCheck };
    return body;
  }

  adjustCompat(err: UpstreamError): string | undefined {
    const c = this.compat;
    const m = `${err.code} ${err.message}`.toLowerCase();
    if (m.includes('max_tokens') && c.maxTokens) {
      c.maxTokens = false;
      return '不再发 max_tokens';
    }
    if (m.includes('reasoning_effort') && c.thinking === 'alt') {
      c.thinking = 'none';
      return '不再发 reasoning_effort（模型按默认的思考模式跑，会慢一些）';
    }
    if (/\bthinking\b/.test(m) && c.thinking === 'primary') {
      c.thinking = 'alt';
      return 'thinking → reasoning_effort';
    }
    if (m.includes('stream_options') && c.streamOptions) {
      c.streamOptions = false;
      return '不再发 stream_options';
    }
    if (m.includes('safety_check') && c.safetyCheck) {
      c.safetyCheck = false;
      return '不再发 safety_check';
    }
    return undefined;
  }
}

/** 可选参数被拒时调整后再来（最多 4 次）；其余错误原样抛 */
async function withCompat<T>(provider: ChatProvider, fn: () => Promise<T>): Promise<T> {
  for (let tries = 0; ; tries++) {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof UpstreamError && (err.status === 400 || err.status === 422) && !err.contentBlocked && tries < 4) {
        const change = provider.adjustCompat(err);
        if (change) {
          log.banner([`${provider.profile.label} 拒绝了一个可选参数（${err.message.slice(0, 120)}），已调整：${change}。`]);
          continue;
        }
      }
      throw err;
    }
  }
}

// ---------- 一次流式调用 ----------

interface CallResult {
  content: string;
  reasoning: string;
  finishReason: string | null;
  usage?: Record<string, unknown>;
  model: string;
  firstTextMs?: number;
  totalMs: number;
}

const INTERRUPTED_FINISH = new Set(['insufficient_system_resource', 'aborted']);

async function streamOnce(
  provider: ChatProvider,
  body: Record<string, unknown>,
  onText: (delta: string) => Promise<void>,
  onThinking: () => Promise<void>,
  lang: Lang,
  signal: AbortSignal,
): Promise<CallResult> {
  const p = provider.profile;
  const started = Date.now();
  const watchdog = new AbortController();
  let timer = setTimeout(() => watchdog.abort(), CONNECT_TIMEOUT_MS);
  const bump = () => {
    clearTimeout(timer);
    timer = setTimeout(() => watchdog.abort(), STREAM_IDLE_MS);
  };
  const res: CallResult = { content: '', reasoning: '', finishReason: null, model: p.model, totalMs: 0 };
  let sawDone = false;
  let badChunks = 0;
  try {
    const resp = await fetchOrNetworkError(p.chatUrl, {
      method: 'POST',
      headers: bearerHeaders(p.apiKey, { Accept: 'text/event-stream' }),
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, watchdog.signal]),
    });
    if (!resp.ok) throw await readError(resp, 'deepseek');
    if (!resp.body) throw new UpstreamNetworkError('响应没有内容');
    if ((resp.headers.get('content-type') ?? '').includes('application/json')) throw await readError(resp, 'deepseek');
    bump();
    for await (const data of readSseData(resp.body)) {
      bump();
      if (data.trim() === '[DONE]') {
        sawDone = true;
        break;
      }
      let obj: unknown;
      try {
        obj = JSON.parse(data);
      } catch {
        if (badChunks++ === 0) log.warn('流里有一块不是 JSON，已跳过', { len: data.length });
        continue;
      }
      if (!isRecord(obj)) continue;
      const ef = errorFields(obj);
      if (ef && !Array.isArray(obj.choices)) throw new UpstreamError(200, ef.code, ef.message, ef.requestId, undefined, 'deepseek');
      if (typeof obj.model === 'string' && obj.model) res.model = obj.model;
      if (isRecord(obj.usage)) res.usage = obj.usage;
      const choices = Array.isArray(obj.choices) ? obj.choices : [];
      for (const ch of choices) {
        if (!isRecord(ch) || (typeof ch.index === 'number' && ch.index !== 0)) continue;
        const delta = isRecord(ch.delta) ? ch.delta : {};
        if (typeof delta.reasoning_content === 'string' && delta.reasoning_content) {
          res.reasoning += delta.reasoning_content;
          await onThinking();
        }
        if (typeof delta.content === 'string' && delta.content) {
          res.firstTextMs ??= Date.now() - started;
          res.content += delta.content;
          await onText(delta.content);
        }
        if (typeof ch.finish_reason === 'string' && ch.finish_reason) res.finishReason = ch.finish_reason;
      }
    }
    if (!sawDone && !res.finishReason) throw new UpstreamNetworkError('流提前结束（没有 finish_reason，也没有 [DONE]）');
  } catch (err) {
    if (watchdog.signal.aborted && !signal.aborted) {
      log.warn('上游长时间没有响应，已中断本次调用', { connectMs: CONNECT_TIMEOUT_MS, idleMs: STREAM_IDLE_MS });
      throw new TurnError(t('err_upstream_busy', lang), true);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
  if (res.finishReason && INTERRUPTED_FINISH.has(res.finishReason)) {
    throw new UpstreamError(503, res.finishReason, `生成被打断（finish_reason=${res.finishReason}）`, undefined, undefined, 'deepseek');
  }
  res.totalMs = Date.now() - started;
  return res;
}

function num(x: unknown): number {
  return typeof x === 'number' && Number.isFinite(x) ? x : 0;
}

function usageInfo(u: Record<string, unknown> = {}): { prompt: number; cached: number; completion: number } {
  const d = isRecord(u.prompt_tokens_details) ? u.prompt_tokens_details : {};
  return { prompt: num(u.prompt_tokens), cached: num(d.cached_tokens ?? u.prompt_cache_hit_tokens), completion: num(u.completion_tokens) };
}

// ---------- 一轮对话 ----------

export async function runChatTurn(input: TurnInput, emitter: ChatEmitter, provider: ChatProvider): Promise<void> {
  const { session, lang, signal } = input;
  if (session.turns >= MAX_TURNS) throw new TurnError(t('err_turn_limit', lang), false);
  const sid = session.id.slice(0, 8);
  const prompt = getSystemPrompt();
  if (session.promptHash && session.promptHash !== prompt.hash) log.info('资料或人设更新，本会话缓存前缀会重写一次', { s: sid });
  session.promptHash = prompt.hash;

  const desk = collectDeskNotes(session, store);
  const userMsg: ChatMessage = { role: 'user', content: composeUserContent(buildTurnContext({ lang, deskNotes: desk.notes }), input.text) };
  const messages = [{ role: 'system', content: prompt.text }, ...session.messages, userMsg];

  await emitter.emit({ type: 'status', state: 'thinking', label: t('thinking', lang) });
  let wrote = false;
  const onText = async (delta: string) => {
    if (!wrote) {
      wrote = true;
      await emitter.emit({ type: 'status', state: 'writing', label: t('writing', lang) });
    }
    await emitter.emit({ type: 'text', delta });
  };
  const onThinking = () => emitter.emit({ type: 'status', state: 'thinking', label: t('thinking', lang) });

  let r: CallResult;
  try {
    r = await withCompat(provider, () =>
      withRetry(() => streamOnce(provider, provider.buildBody(messages, BASE_MAX_TOKENS, true), onText, onThinking, lang, signal), {
        retries: HTTP_RETRIES,
        signal,
        // 已经给住客发出文字就不能再无感重试了
        shouldRetry: (err) => !wrote && ((err instanceof UpstreamError && err.retryable) || err instanceof UpstreamNetworkError),
        onRetry: async (err, attempt, delayMs) => {
          log.warn('上游暂时不可用，退避重试', { s: sid, attempt, delayMs, error: errMessage(err) });
          await emitter.emit({ type: 'status', state: 'thinking', label: t('retrying', lang) });
        },
      }),
    );
  } catch (err) {
    if (err instanceof UpstreamError && err.contentBlocked) {
      log.warn('内容安全拦截', { s: sid, status: err.status, code: err.code });
      throw new TurnError(t('err_content_blocked', lang), false);
    }
    throw err;
  }

  const u = usageInfo(r.usage);
  log.info('模型调用', { s: sid, model: r.model, finish: r.finishReason, in: u.prompt, cached: u.cached, out: u.completion, ttft: r.firstTextMs ?? null, ms: r.totalMs });
  if (r.finishReason === 'content_filter') {
    log.warn('内容安全拦截（finish_reason=content_filter）', { s: sid });
    throw new TurnError(t('err_content_blocked', lang), false);
  }
  if (r.finishReason === 'length') log.warn('回复被输出上限截断', { s: sid });

  let text = r.content;
  if (!text.trim()) {
    text = t('empty_reply', lang);
    await onText(text);
  }
  await finishTurn(emitter, text);
  session.turns += 1;
  markDeskNotesSeen(session, desk);
  // 不带工具时不用回传 reasoning_content（思考模式默认关），历史只存文字
  store.appendMessages(session, [userMsg, { role: 'assistant', content: text }]);
}

/** 答完后：basis（总是发，items 可以为空）→ 有 [[HANDOFF]] 时发 offer-handoff 卡片 */
export async function finishTurn(emitter: ChatEmitter, text: string): Promise<void> {
  const { basis, handoff } = parseMarkers(text, getKb());
  const ev: ChatEvent = { type: 'basis', items: basis };
  await emitter.emit(ev);
  if (handoff) await emitter.emit({ type: 'card', card: { kind: 'offer-handoff' } });
}

// ---------- 非流式小任务（翻译、摘要） ----------

/** 一问一答拿一段文字；失败抛错（调用方决定兜底） */
export async function completeText(provider: ChatProvider, system: string, user: string, maxTokens = 600): Promise<string> {
  const p = provider.profile;
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
  return withCompat(provider, () =>
    withRetry(
      async () => {
        const resp = await fetchOrNetworkError(p.chatUrl, {
          method: 'POST',
          headers: bearerHeaders(p.apiKey),
          body: JSON.stringify(provider.buildBody(messages, maxTokens, false)),
          signal: AbortSignal.timeout(COMPLETE_TIMEOUT_MS),
        });
        if (!resp.ok) throw await readError(resp, 'deepseek');
        const obj: unknown = await resp.json().catch(() => undefined);
        const choice = isRecord(obj) && Array.isArray(obj.choices) && isRecord(obj.choices[0]) ? obj.choices[0] : undefined;
        if (choice?.finish_reason === 'content_filter') throw new UpstreamError(200, 'content_filter', 'Content Exists Risk', undefined, undefined, 'deepseek');
        const msg = choice && isRecord(choice.message) ? choice.message : undefined;
        const content = msg && typeof msg.content === 'string' ? msg.content.trim() : '';
        if (!content) throw new UpstreamNetworkError('模型回了空内容');
        return content;
      },
      { retries: 1 },
    ),
  );
}

// ---------- 错误 → 住客看到的话 ----------

let lastBalanceBanner = 0;

export function describeTurnError(err: unknown, lang: Lang): { message: string; retryable: boolean } {
  if (err instanceof TurnError) return { message: err.userMessage, retryable: err.retryable };
  if (err instanceof UpstreamError) {
    if (err.contentBlocked) return { message: t('err_content_blocked', lang), retryable: false };
    if (err.retryable) {
      log.warn('上游暂时不可用', { status: err.status, code: err.code, error: errMessage(err) });
      return { message: t('err_upstream_busy', lang), retryable: true };
    }
    if (err.status === 402) {
      if (Date.now() - lastBalanceBanner > 10 * 60 * 1000) {
        lastBalanceBanner = Date.now();
        log.banner(['DeepSeek 账户余额不足（HTTP 402）：住客现在看到的是「暂时无法回答，请转前台」。', '到 https://platform.deepseek.com 充值后立刻恢复，不用重启。']);
      }
      return { message: t('err_service_paused', lang), retryable: false };
    }
    if (err.status === 401 || err.status === 403) {
      log.error(`DeepSeek 拒绝了请求（HTTP ${err.status}）：检查 DEEPSEEK_API_KEY 是否正确`, { code: err.code });
    } else {
      log.error('上游拒绝了请求（多半是配置或参数问题）', { status: err.status, code: err.code, error: errMessage(err) });
    }
    return { message: t('err_upstream', lang), retryable: false };
  }
  if (err instanceof UpstreamNetworkError) {
    log.warn('连不上上游或连接中途断开', { error: errMessage(err) });
    return { message: t('err_upstream_busy', lang), retryable: true };
  }
  log.error('本轮出错', { error: errMessage(err) });
  return { message: t('err_upstream', lang), retryable: true };
}
