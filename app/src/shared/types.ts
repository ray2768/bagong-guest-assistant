// 巴公房子住客助手（订单 #32）—— 前后端共享契约，对应 CONTRACT.md 第 2–5 节。
// 页面是无构建的纯 JS，这里的类型只给服务端用，也是接口形状的唯一文字版。

export type Lang = 'zh' | 'en';
export const LANGS: Lang[] = ['zh', 'en'];

// ---------- 资料库 data/kb/kb.json ----------

export type KbType = 'public' | 'sample' | 'history';
export type KbTopic = 'checkin' | 'breakfast' | 'wifi' | 'facility' | 'nearby' | 'transport' | 'history' | 'policy' | 'contact' | 'other';

export interface KbLabel {
  zh: string;
  en: string;
}
export interface KbSource {
  title: string;
  url: string;
  date?: string;
  publisher?: string;
}
export interface KbEntry {
  id: string; // P03 / S05 / H02
  type: KbType;
  topic: KbTopic;
  zh: string;
  en: string;
  label?: KbLabel; // public 必有
  source?: KbSource; // history 必有
}
export interface KbFile {
  version: string;
  entries: KbEntry[];
}

// ---------- 对话 ----------

/** basis 事件里的一条依据：按标记首次出现顺序；n 只给 history（1,2,3…） */
export interface BasisItem {
  id: string;
  type: KbType;
  n?: number;
  label?: KbLabel;
  source?: KbSource;
  /** 正文里这一条的其他写法（服务端推断出来的，如 [[04]] → H04 时为 ['04']；已转大写、去空格）。没有就不给 */
  aliases?: string[];
}

export type Card = { kind: 'offer-handoff' };

/** POST /api/chat 请求体 */
export interface ChatRequest {
  sessionId: string;
  lang: Lang;
  text: string;
}

/** SSE：每条 `data: <json>\n\n`；空闲时 `: ping`。每个流 session 开头、done 结尾；出错先 error 再 done。 */
export type ChatEvent =
  | { type: 'session'; sessionId: string }
  | { type: 'status'; state: 'thinking' | 'writing'; label?: string }
  | { type: 'text'; delta: string }
  | { type: 'basis'; items: BasisItem[] }
  | { type: 'card'; card: Card }
  | { type: 'error'; message: string; retryable?: boolean }
  | { type: 'done'; messageId: string };

// ---------- 转前台 ----------

export type UrgentKind = 'medical' | 'fire' | 'danger';
export type EscStatus = 'open' | 'answered' | 'closed';

export interface HandoffRequest {
  sessionId: string;
  lang: Lang;
  room: string;
  note: string;
  urgent: boolean;
  kind?: UrgentKind;
}
export interface HandoffResponse {
  escalationId: string;
  status: EscStatus;
}

export interface GuestMessageRequest {
  text: string;
}

export interface InboxReply {
  id: string;
  textZh: string;
  /** 按该单住客语言给的文字：英文单 = 英文译文，中文单 = 中文原文 */
  text: string;
  at: string;
  /** 系统替前台自动发的接入语 / 结束语 */
  auto?: 'greet' | 'bye';
}
export interface InboxResponse {
  escalation: null | { id: string; status: EscStatus; urgent: boolean };
  replies: InboxReply[];
}

// ---------- 前台 ----------

export interface Msg {
  /** 服务端补的唯一编号（契约之外的附加字段，页面可用来去重；staff 消息的 id 就是 inbox 里 reply 的 id） */
  id: string;
  who: 'guest' | 'bot' | 'staff' | 'system';
  text: string; // 原文
  textZh: string; // 给前台看的中文（原文是中文时与 text 相同）
  textEn?: string; // 只有 staff 消息有（英文单时是发给住客的译文；中文单时省略）
  at: string;
  staffId?: string;
  /** 系统替前台自动发的固定话术：greet = 接入语，bye = 结束语 */
  auto?: 'greet' | 'bye';
}

export interface Esc {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: EscStatus;
  urgent: boolean;
  kind: UrgentKind | null;
  lang: Lang;
  room: string;
  note: string;
  summaryZh: string;
  messages: Msg[];
}

export interface OpsLoginRequest {
  staffId: string;
  password: string;
}
export interface OpsLoginResponse {
  token: string;
  staffId: string;
}
export interface OpsState {
  staffId: string;
  escalations: Esc[];
}
export interface OpsReplyRequest {
  textZh: string;
  textEn?: string;
}

export interface HealthResponse {
  ok: true;
  llm: 'deepseek' | 'mock';
  model: string;
  time: string;
}
