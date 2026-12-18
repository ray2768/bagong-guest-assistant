// 转前台的业务：开单 / 追加 / 加急升级、住客留言、前台回复、结束、示例单。
// 开单时立刻返回单号，摘要和中文翻译在后台补（前台每 3 秒拉一次 state，会看到补好的内容）。
import type { Esc, InboxReply, Lang, Msg, UrgentKind } from '../src/shared/types.js';
import { log } from './log.js';
import { summarizeHandoff, translateToZh, translateZhToEn } from './llm/tasks.js';
import { type SessionRecord, type StoredEsc, store } from './store.js';
import { recentTranscript } from './transcript.js';
import { clip, oneLine, shortId } from './util.js';

export const KIND_ZH: Record<UrgentKind, string> = { medical: '急救', fire: '火警', danger: '报警' };

function msgId(): string {
  return shortId('M', 8);
}

function urgentSummary(kind: UrgentKind | null, note: string): string {
  return `加急（${kind ? KIND_ZH[kind] : '求助'}）：住客说「${clip(oneLine(note), 100) || '（没有留言）'}」`;
}

/** 后台补中文：英文单里 guest / bot 消息 textZh 还等于原文的，逐条翻译 */
const translating = new WeakSet<Msg>();

function fillTranslations(esc: StoredEsc): void {
  if (esc.lang !== 'en') return;
  for (const m of esc.messages) {
    if ((m.who !== 'guest' && m.who !== 'bot') || m.textZh !== m.text || translating.has(m)) continue;
    translating.add(m);
    void translateToZh(m.text).then((zh) => {
      if (zh && zh !== m.text) {
        m.textZh = zh;
        store.touch(esc, false);
      }
    });
  }
}

export interface HandoffInput {
  session: SessionRecord;
  lang: Lang;
  room: string;
  note: string;
  urgent: boolean;
  kind: UrgentKind | null;
}

export function handoff(input: HandoffInput): { esc: StoredEsc; reused: boolean } {
  const { session, lang, room, note, urgent, kind } = input;
  const now = new Date().toISOString();
  const existing = store.activeEscalation(session.id);
  if (existing) {
    if (room) existing.room = room;
    if (note) {
      existing.note = existing.note ? clip(`${existing.note}\n${note}`, 2000) : note;
      store.addMessage(existing, { id: msgId(), who: 'guest', text: note, textZh: note, at: now });
    }
    if (urgent && !existing.urgent) {
      existing.urgent = true;
      existing.kind = kind;
      existing.summaryZh = urgentSummary(kind, note);
      store.addMessage(existing, {
        id: msgId(),
        who: 'system',
        text: `已升级为加急（${kind ? KIND_ZH[kind] : '求助'}）`,
        textZh: `已升级为加急（${kind ? KIND_ZH[kind] : '求助'}）`,
        at: now,
      });
    }
    store.touch(existing);
    fillTranslations(existing);
    return { esc: existing, reused: true };
  }

  const lines = recentTranscript(session.messages);
  const messages: Msg[] = lines.map((l) => ({ id: msgId(), who: l.who, text: l.text, textZh: l.text, at: now }));
  if (note) messages.push({ id: msgId(), who: 'guest', text: note, textZh: note, at: now });
  const prefix = lang === 'en' ? '住客（英文）' : '住客';
  const summaryZh = urgent ? urgentSummary(kind, note) : note ? `${prefix}说：「${clip(oneLine(note), 80)}」` : `${prefix}请求人工协助（摘要生成中）。`;
  const esc = store.createEscalation({ sessionId: session.id, lang, room, note, urgent, kind, summaryZh, messages });
  fillTranslations(esc);
  if (!urgent) {
    void summarizeHandoff({ lang, room, note, lines }).then((s) => {
      if (s && !esc.urgent) {
        esc.summaryZh = s;
        store.touch(esc, false);
      }
    });
  }
  return { esc, reused: false };
}

/** 住客在转接期间发给前台的话；没有进行中的单返回 undefined */
export function guestMessage(sessionId: string, text: string): StoredEsc | undefined {
  const esc = store.activeEscalation(sessionId);
  if (!esc) return undefined;
  const m: Msg = { id: msgId(), who: 'guest', text, textZh: text, at: new Date().toISOString() };
  store.addMessage(esc, m);
  fillTranslations(esc);
  return esc;
}

/** 前台回复。英文单没给 textEn 时翻译；翻译失败就把中文原文发给住客（日志记一笔）。
 *  单子已结束（含翻译期间被别人结束）返回 null，不再追加。 */
export async function staffReply(esc: StoredEsc, staffId: string, textZh: string, textEn?: string): Promise<StoredEsc | null> {
  if (esc.status === 'closed') return null;
  let en = textEn?.trim() || undefined;
  if (esc.lang === 'en' && !en) {
    try {
      en = await translateZhToEn(textZh);
    } catch (err) {
      log.warn('前台回复翻译失败，住客会看到中文原文', { escalation: esc.id, error: String(err) });
      en = textZh;
    }
  }
  // 翻译要等几秒，期间可能被别的标签页结束（TS 按 await 前的判断收窄了类型，这里重新读一次）
  if ((esc.status as Esc['status']) === 'closed') return null;
  // 这一单还没有任何前台消息（没点开过就直接回复，或 join 还在路上）：先补接入语，保证接入语排在第一句
  if (!hasStaffMsg(esc)) autoMsg(esc, staffId, 'greet');
  const m: Msg = { id: msgId(), who: 'staff', text: textZh, textZh, at: new Date().toISOString(), staffId };
  if (esc.lang === 'en' && en) m.textEn = en;
  store.addMessage(esc, m);
  if (esc.status === 'open') store.setStatus(esc, 'answered');
  return esc;
}

// 人工接入、结束时自动发给住客的五星级话术（固定文案，不经过模型）
const GREET_ZH = '尊敬的住客，您好！巴公房子前台已为您接入，很荣幸为您服务。请问有什么可以帮到您？';
const GREET_EN = "Good day, and thank you for your patience. You're now connected with the Bagong House front desk. How may I assist you?";
// 加急单的接入语：不问「有什么可以帮到您」，只确认收到、正在处理
const GREET_URGENT_ZH = '尊敬的住客，巴公房子前台已收到您的紧急求助，正在为您处理，请稍候。';
const GREET_URGENT_EN = 'The Bagong House front desk has received your emergency request and is attending to it now. Please hold on.';
const BYE_ZH = '感谢您的耐心与信任，本次人工服务已结束。如还有任何需要，欢迎随时联系我们，住客助手也一直在线为您解答。祝您入住愉快！';
const BYE_EN = "Thank you for your patience. This conversation with the front desk has now ended. If there's anything else we can do for you, please don't hesitate to reach out again — the guest assistant is here for you any time. Wishing you a wonderful stay.";

function autoMsg(esc: StoredEsc, staffId: string, kind: 'greet' | 'bye'): void {
  const zh = kind === 'bye' ? BYE_ZH : esc.urgent ? GREET_URGENT_ZH : GREET_ZH;
  const m: Msg = { id: msgId(), who: 'staff', text: zh, textZh: zh, at: new Date().toISOString(), staffId, auto: kind };
  if (esc.lang === 'en') m.textEn = kind === 'bye' ? BYE_EN : esc.urgent ? GREET_URGENT_EN : GREET_EN;
  store.addMessage(esc, m);
}

function hasStaffMsg(esc: StoredEsc): boolean {
  return esc.messages.some((m) => m.who === 'staff');
}

/** 前台点开这张单：还没有任何前台消息时给住客发接入语（每单只发一次，不改状态；已有前台回复的老单不再补） */
export function joinEscalation(esc: StoredEsc, staffId: string): StoredEsc {
  if (esc.status !== 'closed' && !hasStaffMsg(esc)) autoMsg(esc, staffId, 'greet');
  return esc;
}

export function closeEscalation(esc: StoredEsc, staffId: string): StoredEsc {
  if (esc.status !== 'closed') {
    autoMsg(esc, staffId, 'bye');
    store.addMessage(esc, { id: msgId(), who: 'system', text: `前台 ${staffId} 结束了服务`, textZh: `前台 ${staffId} 结束了服务`, at: new Date().toISOString() });
    store.setStatus(esc, 'closed');
  }
  return esc;
}

/** 住客页 inbox：最新一单的状态 + 这个会话所有单里前台的回复（按时间升序） */
export function inboxFor(sessionId: string): {
  escalation: null | { id: string; status: Esc['status']; urgent: boolean };
  replies: InboxReply[];
} {
  const latest = store.latestEscalation(sessionId);
  const replies = store
    .escalationsForSession(sessionId)
    .flatMap((e) =>
      e.messages
        .filter((m) => m.who === 'staff')
        .map((m): InboxReply => {
          const r: InboxReply = { id: m.id, textZh: m.textZh, text: e.lang === 'en' ? m.textEn || m.textZh : m.textZh, at: m.at };
          if (m.auto) r.auto = m.auto;
          return r;
        }),
    )
    .sort((a, b) => a.at.localeCompare(b.at));
  return { escalation: latest ? { id: latest.id, status: latest.status, urgent: latest.urgent } : null, replies };
}

/** SEED_DEMO：一单都没有时预置两单示例（BRIEF 第 5 节） */
export function seedDemo(): void {
  if (store.escalationCount > 0) return;
  const t0 = Date.now();
  const at = (minAgo: number) => new Date(t0 - minAgo * 60_000).toISOString();
  store.createEscalation({
    sessionId: 'demo-305-en',
    lang: 'en',
    room: '305',
    note: '',
    urgent: false,
    kind: null,
    summaryZh: '住客（英文）反映房间空调噪音大，希望有人上门检查。',
    createdAt: at(6),
    messages: [
      { id: msgId(), who: 'guest', text: 'The air conditioner in my room is really loud. Could someone take a look?', textZh: '我房间的空调声音很大，能派人来看看吗？', at: at(7) },
      { id: msgId(), who: 'bot', text: 'Sorry about that. This needs a member of staff — shall I pass it to the front desk?', textZh: '抱歉影响你休息了。这个需要工作人员处理，我帮你转给前台好吗？', at: at(7) },
    ],
  });
  store.createEscalation({
    sessionId: 'demo-208-zh',
    lang: 'zh',
    room: '208',
    note: '想把退房延到 14:00',
    urgent: false,
    kind: null,
    summaryZh: '住客想把退房时间延到 14:00。',
    createdAt: at(3),
    messages: [
      { id: msgId(), who: 'guest', text: '明天能晚一点退房吗？想延到下午两点。', textZh: '明天能晚一点退房吗？想延到下午两点。', at: at(4) },
      { id: msgId(), who: 'bot', text: '晚一点退房要看当天的房态，我帮你转前台问一下。', textZh: '晚一点退房要看当天的房态，我帮你转前台问一下。', at: at(4) },
      { id: msgId(), who: 'guest', text: '想把退房延到 14:00', textZh: '想把退房延到 14:00', at: at(3) },
    ],
  });
  log.info('SEED_DEMO：已预置两单示例（305 英文空调噪音、208 中文延迟退房）');
}
