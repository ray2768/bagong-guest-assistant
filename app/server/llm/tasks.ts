// 小任务：前台中文 → 住客英文、住客英文 → 前台中文、转前台时的中文摘要。
// mock 模式：zh→en 返回「【MOCK EN】原文」，en→zh 返回「【MOCK 中】原文」，摘要返回最后一句住客原话。
import { config } from '../config.js';
import { errMessage, log } from '../log.js';
import { clip, oneLine } from '../util.js';
import { sharedDeepseekProvider } from './deepseek.js';
import { completeText } from './openai-compat.js';

const ZH2EN_SYSTEM = `You write messages from the front desk of Bagong House, a boutique heritage hotel in Hankou, Wuhan, to an English-speaking guest.
Rewrite the front-desk staff's Chinese message as natural, gracious, warm English the way staff at a five-star international hotel would write it (polite and attentive, never curt; still concise). Do not translate word for word; keep the meaning and every concrete detail (room numbers, times, prices, phone numbers, names of places).
Write times like 3:00 pm and 12:00 noon. Do not add greetings, promises or information that are not in the original. Output only the English message, nothing else.`;

const EN2ZH_SYSTEM = `你在酒店前台帮同事看住客消息。把住客发来的外文（多半是英文）准确翻成简体中文，口语、简洁，保留房号、时间、数字。
已经是中文的原样输出。只输出译文，不加解释、不加引号。`;

const SUMMARY_SYSTEM = `你在酒店前台。根据住客和住客助手的对话、住客转前台时填的补充，写一句中文摘要给前台同事看，说清住客要什么。
格式参考：「住客（英文）反映房间空调噪音大，希望有人上门检查。」「住客想把退房时间延到 14:00。」
住客用英文交流时开头写「住客（英文）」，否则写「住客」。不超过 60 个字，只输出这一句。不要写任何证件号码。`;

const MAX_CACHE = 500;
const cache = new Map<string, string>();

function cached(key: string): string | undefined {
  const v = cache.get(key);
  if (v !== undefined) {
    cache.delete(key);
    cache.set(key, v);
  }
  return v;
}
function remember(key: string, v: string): void {
  cache.set(key, v);
  if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value as string);
}

function mock(): boolean {
  return config().mode === 'mock';
}

/** 前台中文 → 给住客的英文。失败抛错 */
export async function translateZhToEn(textZh: string): Promise<string> {
  const text = textZh.trim();
  if (!text) return '';
  if (mock()) return `【MOCK EN】${text}`;
  const key = `en|${text}`;
  const hit = cached(key);
  if (hit) return hit;
  const out = await completeText(sharedDeepseekProvider(), ZH2EN_SYSTEM, text, 800);
  remember(key, out);
  return out;
}

/** 住客外文 → 前台中文。失败时返回 undefined（调用方保留原文） */
export async function translateToZh(text: string): Promise<string | undefined> {
  const s = text.trim();
  if (!s) return '';
  if (mock()) return `【MOCK 中】${s}`;
  const key = `zh|${s}`;
  const hit = cached(key);
  if (hit) return hit;
  try {
    const out = await completeText(sharedDeepseekProvider(), EN2ZH_SYSTEM, s, 800);
    remember(key, out);
    return out;
  } catch (err) {
    log.warn('翻成中文失败，前台先看原文', { error: errMessage(err) });
    return undefined;
  }
}

const ANSWER2EN_SYSTEM = `Translate this reply from the guest assistant of Bagong House, a heritage hotel in Hankou, Wuhan, into natural, gracious English the way the front desk of a five-star international hotel would write it (polite and warm, never curt; still concise).
Keep every fact exactly (times, prices, phone numbers, room numbers, place names, dates, years) and add nothing. Write times like 3:00 pm and 12:00 noon. Use standard English names for places (Lihuangpi Road, Hankou Riverside Park, Jianghan Road Pedestrian Street, Dazhi Road Station). Output only the translation.`;

const ANSWER2ZH_SYSTEM = `把巴公房子（武汉汉口的一家历史建筑酒店）住客助手的这段回答翻成自然、简洁的简体中文，口吻像五星级酒店前台：恭敬、亲切、有温度，称住客「您」，用「请」「为您」等敬语。
所有事实原样保留（时间、价格、电话、房号、地名、日期、年份），不增不减。只输出译文。`;

/** 住客页「翻译」按钮：把助手回答翻成另一种语言。失败抛错 */
export async function translateAnswer(text: string, to: 'zh' | 'en'): Promise<string> {
  const s = text.trim();
  if (!s) return '';
  if (mock()) return `${to === 'en' ? '【MOCK EN】' : '【MOCK 中】'}${s}`;
  const key = `ans-${to}|${s}`;
  const hit = cached(key);
  if (hit) return hit;
  const out = await completeText(sharedDeepseekProvider(), to === 'en' ? ANSWER2EN_SYSTEM : ANSWER2ZH_SYSTEM, s, 1600);
  remember(key, out);
  return out;
}

export interface SummaryInput {
  lang: 'zh' | 'en';
  room: string;
  note: string;
  lines: { who: 'guest' | 'bot'; text: string }[];
}

/** 非加急单的中文摘要。失败时退回「住客说：最后一句原话」 */
export async function summarizeHandoff(input: SummaryInput): Promise<string> {
  const lastGuest = input.note || [...input.lines].reverse().find((l) => l.who === 'guest')?.text || '';
  const prefix = input.lang === 'en' ? '住客（英文）' : '住客';
  const fallback = lastGuest ? `${prefix}说：「${clip(oneLine(lastGuest), 80)}」` : `${prefix}请求人工协助。`;
  if (mock()) return lastGuest ? clip(oneLine(lastGuest), 120) : fallback;
  if (!lastGuest && !input.lines.length) return fallback;
  const convo = input.lines.map((l) => `${l.who === 'guest' ? '住客' : '助手'}：${clip(oneLine(l.text), 300)}`).join('\n');
  const user = [
    `住客语言：${input.lang === 'en' ? '英文' : '中文'}`,
    `房号：${input.room || '未填'}`,
    `住客补充：${input.note || '（无）'}`,
    '最近对话：',
    convo || '（没有对话，住客直接点了转前台）',
  ].join('\n');
  try {
    const out = oneLine(await completeText(sharedDeepseekProvider(), SUMMARY_SYSTEM, user, 200));
    return clip(out.replace(/^[「"]|[」"]$/g, ''), 120);
  } catch (err) {
    log.warn('转前台摘要生成失败，用原话兜底', { error: errMessage(err) });
    return fallback;
  }
}
