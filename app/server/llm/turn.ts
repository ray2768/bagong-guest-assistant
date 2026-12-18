// 一轮对话（住客发一条 → 助手答完）的公共部分：入参、带住客可读文案的错误、前台动态。
import type { Lang } from '../../src/shared/types.js';
import type { SessionRecord, Store } from '../store.js';
import { clip, oneLine } from '../util.js';

export const MAX_TURNS = 40;

export interface TurnInput {
  session: SessionRecord;
  text: string;
  lang: Lang;
  signal: AbortSignal;
}

/** 带住客可读文案的错误（已本地化） */
export class TurnError extends Error {
  constructor(
    readonly userMessage: string,
    readonly retryable: boolean,
  ) {
    super(userMessage);
  }
}

export interface DeskNotes {
  notes: string[];
  keys: string[];
}

const KIND_ZH = { medical: '急救', fire: '火警', danger: '报警' } as const;

/** 还没告诉过模型的前台动态：住客转了前台、前台回复、前台结束。本轮提交时再标记为已告知。 */
export function collectDeskNotes(session: SessionRecord, store: Store): DeskNotes {
  const out: DeskNotes = { notes: [], keys: [] };
  const seen = new Set(session.notedDesk);
  for (const e of store.escalationsForSession(session.id)) {
    const openKey = `${e.id}@open${e.urgent ? ':urgent' : ''}`;
    if (!seen.has(openKey)) {
      out.notes.push(
        e.urgent
          ? `住客已加急转前台（单号 ${e.id}，${e.kind ? KIND_ZH[e.kind] : '加急'}），前台会尽快联系住客。`
          : `住客已转前台（单号 ${e.id}），前台会在这个对话里直接回复住客。`,
      );
      out.keys.push(openKey);
    }
    for (const m of e.messages) {
      if (m.who !== 'staff' || seen.has(m.id)) continue;
      const shown = e.lang === 'en' && m.textEn ? m.textEn : m.textZh;
      out.notes.push(`前台在单 ${e.id} 里回复了住客（住客已看到）：「${clip(oneLine(shown), 300)}」`);
      out.keys.push(m.id);
    }
    const closeKey = `${e.id}@closed`;
    if (e.status === 'closed' && !seen.has(closeKey)) {
      out.notes.push(`前台已结束单 ${e.id} 的服务。`);
      out.keys.push(closeKey);
    }
  }
  return out;
}

export function markDeskNotesSeen(session: SessionRecord, d: DeskNotes): void {
  session.notedDesk.push(...d.keys);
  if (session.notedDesk.length > 500) session.notedDesk = session.notedDesk.slice(-500);
}
