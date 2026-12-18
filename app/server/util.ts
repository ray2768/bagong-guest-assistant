import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

// Crockford base32（去掉易混的 I L O U），给转接单、公告做短编号，值班员念起来方便
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function shortId(prefix: string, len = 6): string {
  const bytes = randomBytes(len);
  let out = prefix;
  for (const b of bytes) out += ALPHABET[b & 31];
  return out;
}

export function newSessionId(): string {
  return randomUUID();
}

export function newMessageId(): string {
  return 'm_' + randomBytes(9).toString('base64url');
}

/** 会话 ID 也用作 .runtime/sessions/<id>.json 文件名，必须先过这个白名单 */
export const SESSION_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
export const SHORT_ID_RE = /^[A-Z0-9]{2,16}$/;

export function sha256hex(s: string): string {
  return createHash('sha256').update(s).digest('hex');
}

/** 定长比较，避免逐字节比较的时序差 */
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

/** 按 Unicode 码点计数（中文一个字算 1） */
export function charCount(s: string): number {
  let n = 0;
  for (const _ of s) n++;
  return n;
}

export function clip(s: string, max: number): string {
  const arr = Array.from(s);
  return arr.length <= max ? s : arr.slice(0, Math.max(0, max - 1)).join('') + '…';
}

export function oneLine(s: string): string {
  return s.replace(/\s*[\r\n]+\s*/g, ' ').trim();
}

export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal?.aborted) return resolve();
    const t = setTimeout(done, ms);
    function done() {
      clearTimeout(t);
      signal?.removeEventListener('abort', done);
      resolve();
    }
    signal?.addEventListener('abort', done, { once: true });
  });
}

const WEEKDAYS_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

export interface BeijingTime {
  date: string; // 2026-11-18
  monthDay: string; // 11-18
  weekday: string; // 星期三
  time: string; // 14:05
}

/** 北京时间（Asia/Shanghai），不依赖服务器所在时区 */
export function beijingTime(d: Date = new Date()): BeijingTime {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    monthDay: `${get('month')}-${get('day')}`,
    weekday: WEEKDAYS_ZH[wd] ?? '',
    time: `${get('hour')}:${get('minute')}`,
  };
}

export function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}
