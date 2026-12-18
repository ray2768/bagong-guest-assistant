// 会话和转接单：进程内缓存 + 落盘到 app/.runtime/（临时文件 + rename，同一文件串行写）。
// - 会话：.runtime/sessions/<id>.json；messages 是 OpenAI 兼容格式的历史，只追加（前缀不变才能命中缓存）。
// - 转接单：.runtime/escalations.json。
// 落盘前所有住客文字都已经过 redact（在 app.ts 入口做）。
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import type { Esc, EscStatus, Lang, Msg, UrgentKind } from '../src/shared/types.js';
import { RUNTIME_DIR } from './config.js';
import { errMessage, log } from './log.js';
import { SESSION_ID_RE, isRecord, newSessionId, shortId } from './util.js';

export type ChatMessage = { role: 'user' | 'assistant'; content: string };

export interface SessionRecord {
  v: 3;
  id: string;
  createdAt: string;
  updatedAt: string;
  lang: Lang;
  turns: number;
  messages: ChatMessage[];
  /** 已经在「本轮情况」里告诉过模型的前台动态（消息 id / 单号@状态） */
  notedDesk: string[];
  promptHash?: string;
  mode: 'deepseek' | 'mock';
}

/** 内部存储：契约里的 Esc + 所属会话 */
export interface StoredEsc extends Esc {
  sessionId: string;
}

const SESSIONS_DIR = path.join(RUNTIME_DIR, 'sessions');
const ESCALATIONS_FILE = path.join(RUNTIME_DIR, 'escalations.json');
const SESSION_IDLE_EVICT_MS = 2 * 60 * 60 * 1000;
const MAX_ESCALATIONS = 2000;
const MAX_ESC_MESSAGES = 200;

class JsonWriter {
  private pending = new Map<string, () => unknown>();
  private running = new Map<string, Promise<void>>();

  schedule(file: string, snapshot: () => unknown): void {
    this.pending.set(file, snapshot);
    if (!this.running.has(file)) this.run(file);
  }

  private run(file: string): void {
    const job = (async () => {
      while (this.pending.has(file)) {
        const snap = this.pending.get(file)!;
        this.pending.delete(file);
        try {
          const json = JSON.stringify(snap());
          await fsp.mkdir(path.dirname(file), { recursive: true });
          const tmp = `${file}.${process.pid}.tmp`;
          await fsp.writeFile(tmp, json);
          await fsp.rename(tmp, file);
        } catch (err) {
          log.error('落盘失败', { file: path.relative(RUNTIME_DIR, file), error: errMessage(err) });
        }
      }
    })().finally(() => this.running.delete(file));
    this.running.set(file, job);
  }

  async flush(): Promise<void> {
    while (this.running.size) await Promise.all([...this.running.values()]);
  }
}

function readJsonFile(file: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      log.warn('读取运行时数据失败，按空处理', { file: path.relative(RUNTIME_DIR, file), error: errMessage(err) });
    }
    return undefined;
  }
}

function isSessionRecord(x: unknown): x is SessionRecord {
  return isRecord(x) && x.v === 3 && typeof x.id === 'string' && Array.isArray(x.messages) && typeof x.turns === 'number';
}

export class Store {
  private writer = new JsonWriter();
  private sessions = new Map<string, { rec: SessionRecord; touched: number }>();
  private escalations: StoredEsc[] = [];
  private sweepTimer?: NodeJS.Timeout;

  init(): void {
    fs.mkdirSync(SESSIONS_DIR, { recursive: true });
    const esc = readJsonFile(ESCALATIONS_FILE);
    if (Array.isArray(esc)) {
      this.escalations = esc.filter(
        (e): e is StoredEsc => isRecord(e) && typeof e.id === 'string' && typeof e.sessionId === 'string' && Array.isArray(e.messages),
      );
    }
    this.sweepTimer = setInterval(() => this.evictIdle(), 10 * 60 * 1000);
    this.sweepTimer.unref();
    log.info('运行时数据已加载', { dir: RUNTIME_DIR, escalations: this.escalations.length });
  }

  async close(): Promise<void> {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
    await this.writer.flush();
  }

  // ---------- 会话 ----------

  createSession(lang: Lang, mode: SessionRecord['mode'], id?: string): SessionRecord {
    const now = new Date().toISOString();
    const rec: SessionRecord = {
      v: 3,
      id: id && SESSION_ID_RE.test(id) ? id : newSessionId(),
      createdAt: now,
      updatedAt: now,
      lang,
      turns: 0,
      messages: [],
      notedDesk: [],
      mode,
    };
    this.sessions.set(rec.id, { rec, touched: Date.now() });
    this.saveSession(rec);
    return rec;
  }

  getSession(id: string): SessionRecord | undefined {
    if (!SESSION_ID_RE.test(id)) return undefined;
    const hit = this.sessions.get(id);
    if (hit) {
      hit.touched = Date.now();
      return hit.rec;
    }
    const raw = readJsonFile(path.join(SESSIONS_DIR, `${id}.json`));
    if (!isSessionRecord(raw) || raw.id !== id) return undefined;
    raw.notedDesk ??= [];
    this.sessions.set(id, { rec: raw, touched: Date.now() });
    return raw;
  }

  appendMessages(rec: SessionRecord, msgs: ChatMessage[]): void {
    if (!msgs.length) return;
    rec.messages.push(...msgs);
    this.saveSession(rec);
  }

  saveSession(rec: SessionRecord): void {
    rec.updatedAt = new Date().toISOString();
    this.writer.schedule(path.join(SESSIONS_DIR, `${rec.id}.json`), () => rec);
  }

  private evictIdle(): void {
    const cutoff = Date.now() - SESSION_IDLE_EVICT_MS;
    for (const [id, { touched }] of this.sessions) if (touched < cutoff) this.sessions.delete(id);
  }

  // ---------- 转接单 ----------

  get escalationCount(): number {
    return this.escalations.length;
  }

  /** 这个会话还没结束的那一单（open / answered） */
  activeEscalation(sessionId: string): StoredEsc | undefined {
    for (let i = this.escalations.length - 1; i >= 0; i--) {
      const e = this.escalations[i];
      if (e.sessionId === sessionId && e.status !== 'closed') return e;
    }
    return undefined;
  }

  /** 这个会话最新的一单（含已结束） */
  latestEscalation(sessionId: string): StoredEsc | undefined {
    for (let i = this.escalations.length - 1; i >= 0; i--) if (this.escalations[i].sessionId === sessionId) return this.escalations[i];
    return undefined;
  }

  escalationsForSession(sessionId: string): StoredEsc[] {
    return this.escalations.filter((e) => e.sessionId === sessionId);
  }

  getEscalation(id: string): StoredEsc | undefined {
    return this.escalations.find((e) => e.id === id);
  }

  createEscalation(input: {
    sessionId: string;
    lang: Lang;
    room: string;
    note: string;
    urgent: boolean;
    kind: UrgentKind | null;
    summaryZh: string;
    messages: Msg[];
    createdAt?: string;
  }): StoredEsc {
    const now = input.createdAt ?? new Date().toISOString();
    const ids = new Set(this.escalations.map((e) => e.id));
    let id = shortId('E');
    while (ids.has(id)) id = shortId('E');
    const esc: StoredEsc = {
      id,
      sessionId: input.sessionId,
      createdAt: now,
      updatedAt: now,
      status: 'open',
      urgent: input.urgent,
      kind: input.kind,
      lang: input.lang,
      room: input.room,
      note: input.note,
      summaryZh: input.summaryZh,
      messages: input.messages.slice(-MAX_ESC_MESSAGES),
    };
    this.escalations.push(esc);
    if (this.escalations.length > MAX_ESCALATIONS) this.escalations = this.escalations.slice(-MAX_ESCALATIONS);
    this.saveEscalations();
    return esc;
  }

  addMessage(esc: StoredEsc, msg: Msg): void {
    esc.messages.push(msg);
    if (esc.messages.length > MAX_ESC_MESSAGES) esc.messages = esc.messages.slice(-MAX_ESC_MESSAGES);
    esc.updatedAt = msg.at;
    this.saveEscalations();
  }

  setStatus(esc: StoredEsc, status: EscStatus): void {
    esc.status = status;
    esc.updatedAt = new Date().toISOString();
    this.saveEscalations();
  }

  /** 改了单子上的字段（房号、加急、摘要、译文）后调用 */
  touch(esc: StoredEsc, bumpUpdated = true): void {
    if (bumpUpdated) esc.updatedAt = new Date().toISOString();
    this.saveEscalations();
  }

  /** 前台列表：未结束的加急在前，然后未结束的按创建时间新→旧，最后已结束（按更新时间新→旧） */
  listEscalations(limit = 300): StoredEsc[] {
    const rank = (e: StoredEsc) => (e.status === 'closed' ? 2 : e.urgent ? 0 : 1);
    return [...this.escalations]
      .sort((a, b) => {
        const r = rank(a) - rank(b);
        if (r) return r;
        return a.status === 'closed' ? b.updatedAt.localeCompare(a.updatedAt) : b.createdAt.localeCompare(a.createdAt);
      })
      .slice(0, limit);
  }

  private saveEscalations(): void {
    this.writer.schedule(ESCALATIONS_FILE, () => this.escalations);
  }
}

/** 对外形状（去掉 sessionId） */
export function toPublicEsc(e: StoredEsc): Esc {
  const { sessionId: _sid, ...rest } = e;
  return rest;
}

export const store = new Store();
