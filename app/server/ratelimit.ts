// 滑动窗口限流（按 key 记最近的请求时间）。进程内存即可，单实例部署够用。
export class RateLimiter {
  private hits = new Map<string, number[]>();
  private timer: NodeJS.Timeout;

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {
    this.timer = setInterval(() => this.sweep(), Math.max(windowMs, 30_000));
    this.timer.unref();
  }

  /** 记一次；超限返回 ok=false 和建议的重试秒数 */
  take(key: string, now = Date.now()): { ok: boolean; retryAfterSec: number } {
    const from = now - this.windowMs;
    const list = (this.hits.get(key) ?? []).filter((t) => t > from);
    if (list.length >= this.limit) {
      this.hits.set(key, list);
      const retryAfterSec = Math.max(1, Math.ceil((list[0] + this.windowMs - now) / 1000));
      return { ok: false, retryAfterSec };
    }
    list.push(now);
    this.hits.set(key, list);
    return { ok: true, retryAfterSec: 0 };
  }

  private sweep(now = Date.now()): void {
    const from = now - this.windowMs;
    for (const [key, list] of this.hits) {
      const kept = list.filter((t) => t > from);
      if (kept.length) this.hits.set(key, kept);
      else this.hits.delete(key);
    }
  }
}
