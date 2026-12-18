// SSE 输出：每条 `data:` 是一个 ChatEvent 的 JSON；空闲时发注释行 `: ping` 作心跳
// （注释行不是 data 行，按 SSE 规范客户端会忽略），防止代理和手机网络掐断空闲连接。
import type { SSEStreamingApi } from 'hono/streaming';
import type { ChatEvent } from '../src/shared/types.js';
import { newMessageId } from './util.js';

export const SSE_HEADERS: Record<string, string> = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-store, no-transform',
  'X-Accel-Buffering': 'no',
  'X-Content-Type-Options': 'nosniff',
};

/** 心跳间隔，默认 10 秒；SSE_HEARTBEAT_MS 只给测试用 */
export const HEARTBEAT_MS = (() => {
  const n = Number(process.env.SSE_HEARTBEAT_MS);
  return Number.isFinite(n) && n >= 200 ? n : 10_000;
})();

export class ChatEmitter {
  private lastWrite = Date.now();
  private timer?: NodeJS.Timeout;
  private closed = false;
  /** 是否已经给访客发过可见内容（文字或卡片） */
  visible = false;
  private lastStatus = '';

  constructor(private readonly stream: SSEStreamingApi) {}

  startHeartbeat(intervalMs = HEARTBEAT_MS): void {
    this.timer = setInterval(() => {
      if (this.closed || this.stream.aborted || this.stream.closed) return;
      if (Date.now() - this.lastWrite >= intervalMs - 50) {
        this.lastWrite = Date.now();
        void this.stream.write(': ping\n\n');
      }
    }, Math.max(1000, Math.floor(intervalMs / 2)));
    this.timer.unref();
  }

  get gone(): boolean {
    return this.closed || this.stream.aborted;
  }

  async emit(event: ChatEvent): Promise<void> {
    if (this.gone) return;
    if (event.type === 'status') {
      // 连续重复的状态不再发
      const key = `${event.state}|${event.label ?? ''}`;
      if (key === this.lastStatus) return;
      this.lastStatus = key;
    } else if (event.type === 'text') {
      this.visible = true;
    } else if (event.type === 'card') {
      this.visible = true;
      this.lastStatus = ''; // 卡片之后同样的状态可以再发一次
    }
    this.lastWrite = Date.now();
    await this.stream.writeSSE({ data: JSON.stringify(event) });
  }

  async done(messageId = newMessageId()): Promise<void> {
    await this.emit({ type: 'done', messageId });
    this.stop();
  }

  stop(): void {
    this.closed = true;
    if (this.timer) clearInterval(this.timer);
  }
}

/** 还没进入流程就出错时（参数不对、限流、会话忙），直接回一个只含 error + done 的 SSE 响应 */
export function sseErrorResponse(
  status: number,
  message: string,
  retryable: boolean,
  extraHeaders: Record<string, string> = {},
): Response {
  const events: ChatEvent[] = [
    { type: 'error', message, retryable },
    { type: 'done', messageId: newMessageId() },
  ];
  const body = events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('');
  return new Response(body, { status, headers: { ...SSE_HEADERS, ...extraHeaders } });
}
