// 前台账号：data/accounts.json（不进 git），密码用 scrypt 加盐存。
// 同一工号连续输错 5 次锁 10 分钟（只存内存，重启清零）；登录 token 只存内存，12 小时有效。
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import { promisify } from 'node:util';
import { ACCOUNTS_FILE } from './config.js';
import { errMessage, log } from './log.js';
import { isRecord } from './util.js';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export const STAFF_ID_RE = /^[A-Za-z0-9]{2,16}$/;
export const MAX_FAILS = 5;
export const LOCK_MS = 10 * 60 * 1000;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const KEYLEN = 32;

export interface StaffAccount {
  staffId: string;
  salt: string; // base64
  hash: string; // base64，scrypt(password, salt, 32)
  createdAt: string;
}

export function normalizeStaffId(raw: string): string {
  return raw.trim().toUpperCase();
}

export function readAccounts(file = ACCOUNTS_FILE): StaffAccount[] {
  try {
    const raw: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
    const list = isRecord(raw) && Array.isArray(raw.accounts) ? raw.accounts : [];
    return list.filter(
      (a): a is StaffAccount => isRecord(a) && typeof a.staffId === 'string' && typeof a.salt === 'string' && typeof a.hash === 'string',
    );
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') log.error('读取前台账号失败', { error: errMessage(err) });
    return [];
  }
}

export async function hashPassword(password: string): Promise<{ salt: string; hash: string }> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, KEYLEN);
  return { salt: salt.toString('base64'), hash: hash.toString('base64') };
}

async function verify(account: StaffAccount | undefined, password: string): Promise<boolean> {
  // 工号不存在时也算一遍，免得靠耗时猜工号
  const salt = account ? Buffer.from(account.salt, 'base64') : randomBytes(16);
  const got = await scrypt(password, salt, KEYLEN);
  if (!account) return false;
  const want = Buffer.from(account.hash, 'base64');
  return want.length === got.length && timingSafeEqual(want, got);
}

export type LoginResult =
  | { ok: true; token: string; staffId: string }
  | { ok: false; error: 'bad_credentials'; left: number }
  | { ok: false; error: 'locked'; retryAfterSec: number };

export class StaffAuth {
  private fails = new Map<string, { count: number; lockedUntil: number }>();
  private tokens = new Map<string, { staffId: string; exp: number }>();

  constructor() {
    const t = setInterval(() => {
      const now = Date.now();
      for (const [k, v] of this.tokens) if (v.exp < now) this.tokens.delete(k);
      for (const [k, v] of this.fails) if (v.lockedUntil && v.lockedUntil < now) this.fails.delete(k);
    }, 10 * 60 * 1000);
    t.unref();
  }

  async login(rawId: string, password: string, now = Date.now()): Promise<LoginResult> {
    const staffId = normalizeStaffId(rawId);
    const f = this.fails.get(staffId);
    if (f && f.lockedUntil > now) return { ok: false, error: 'locked', retryAfterSec: Math.ceil((f.lockedUntil - now) / 1000) };
    if (f && f.lockedUntil && f.lockedUntil <= now) this.fails.delete(staffId);
    const account = readAccounts().find((a) => normalizeStaffId(a.staffId) === staffId);
    const good = password.length > 0 && password.length <= 200 && (await verify(account, password));
    if (!good) {
      const cur = this.fails.get(staffId) ?? { count: 0, lockedUntil: 0 };
      cur.count += 1;
      if (cur.count >= MAX_FAILS) {
        cur.lockedUntil = now + LOCK_MS;
        this.fails.set(staffId, cur);
        log.warn('前台工号连续输错，已锁定 10 分钟', { staffId });
        return { ok: false, error: 'locked', retryAfterSec: Math.ceil(LOCK_MS / 1000) };
      }
      this.fails.set(staffId, cur);
      return { ok: false, error: 'bad_credentials', left: MAX_FAILS - cur.count };
    }
    this.fails.delete(staffId);
    const token = randomBytes(32).toString('base64url');
    this.tokens.set(token, { staffId, exp: now + TOKEN_TTL_MS });
    return { ok: true, token, staffId };
  }

  check(token: string | undefined): string | undefined {
    if (!token) return undefined;
    const t = this.tokens.get(token);
    if (!t) return undefined;
    if (t.exp < Date.now()) {
      this.tokens.delete(token);
      return undefined;
    }
    return t.staffId;
  }

  logout(token: string | undefined): void {
    if (token) this.tokens.delete(token);
  }
}
