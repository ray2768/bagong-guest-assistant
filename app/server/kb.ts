// 资料库 data/kb/kb.json（KB 代理写）和人设 server/prompt/persona.md 的读取。
// 每次取用时最多每 2 秒看一次文件的修改时间和大小，变了就重读，不用重启服务。
// 资料坏了（JSON 解析失败）时继续用上一份好的，并在日志里记一笔。
import fs from 'node:fs';
import path from 'node:path';
import type { KbEntry, KbFile, KbTopic, KbType } from '../src/shared/types.js';
import { APP_ROOT, KB_FILE, PERSONA_FILE } from './config.js';
import { errMessage, log } from './log.js';
import { isRecord, sha256hex } from './util.js';

const TYPES: KbType[] = ['public', 'sample', 'history'];
const TOPICS: KbTopic[] = ['checkin', 'breakfast', 'wifi', 'facility', 'nearby', 'transport', 'history', 'policy', 'contact', 'other'];
const ID_RE = /^[PSH]\d{2}$/;
const PREFIX: Record<KbType, string> = { public: 'P', sample: 'S', history: 'H' };

export interface KbSnapshot {
  version: string;
  entries: KbEntry[];
  byId: Map<string, KbEntry>;
  /** 资料内容的指纹（系统提示缓存用） */
  signature: string;
  /** 资料文件不存在或读坏了 */
  missing: boolean;
}

export interface PersonaSnapshot {
  text: string;
  /** 'file'：用的是 persona.md；'builtin'：文件缺失或仍是旧项目的豚豚人设，用内置的最小人设 */
  source: 'file' | 'builtin';
}

function str(x: unknown): string {
  return typeof x === 'string' ? x.trim() : '';
}

/** 校验并整理一条资料；不合格返回原因 */
function normalizeEntry(raw: unknown): KbEntry | string {
  if (!isRecord(raw)) return '不是对象';
  const id = str(raw.id);
  if (!ID_RE.test(id)) return `id「${id}」不合规（P/S/H + 两位数字）`;
  const type = str(raw.type) as KbType;
  if (!TYPES.includes(type)) return `${id}：type「${type}」不认识`;
  if (id[0] !== PREFIX[type]) return `${id}：id 开头和 type「${type}」对不上`;
  const topic = (TOPICS.includes(str(raw.topic) as KbTopic) ? str(raw.topic) : 'other') as KbTopic;
  const zh = str(raw.zh);
  const en = str(raw.en);
  if (!zh || !en) return `${id}：zh / en 不能为空`;
  const e: KbEntry = { id, type, topic, zh, en };
  if (isRecord(raw.label)) {
    const lz = str(raw.label.zh);
    const le = str(raw.label.en);
    if (lz || le) e.label = { zh: lz || le, en: le || lz };
  }
  if (type === 'public' && !e.label) log.warn('资料库：公开信息缺 label', { id });
  if (isRecord(raw.source)) {
    const s = raw.source;
    const title = str(s.title);
    const url = str(s.url);
    if (title && url) {
      e.source = { title, url };
      if (str(s.date)) e.source.date = str(s.date);
      if (str(s.publisher)) e.source.publisher = str(s.publisher);
    }
  }
  if (type === 'history' && !e.source) return `${id}：史料缺 source.title / source.url`;
  return e;
}

function emptyKb(): KbSnapshot {
  return { version: '', entries: [], byId: new Map(), signature: 'empty', missing: true };
}

let kbCache: { checkedAt: number; stamp: string; snap: KbSnapshot } | undefined;
let personaCache: { checkedAt: number; stamp: string; snap: PersonaSnapshot } | undefined;

function fileStamp(file: string): string {
  try {
    const st = fs.statSync(file);
    return `${st.mtimeMs}:${st.size}`;
  } catch {
    return 'missing';
  }
}

export function getKb(now = Date.now()): KbSnapshot {
  if (kbCache && now - kbCache.checkedAt < 2000) return kbCache.snap;
  const stamp = fileStamp(KB_FILE);
  if (kbCache && kbCache.stamp === stamp) {
    kbCache.checkedAt = now;
    return kbCache.snap;
  }
  let snap: KbSnapshot;
  const rel = path.relative(APP_ROOT, KB_FILE) || KB_FILE;
  if (stamp === 'missing') {
    log.warn('资料库文件不存在，系统提示里没有资料（模型会多转前台）', { file: rel });
    snap = emptyKb();
  } else {
    try {
      const raw: unknown = JSON.parse(fs.readFileSync(KB_FILE, 'utf8'));
      const list = isRecord(raw) && Array.isArray(raw.entries) ? raw.entries : [];
      const entries: KbEntry[] = [];
      const seen = new Set<string>();
      for (const item of list) {
        const e = normalizeEntry(item);
        if (typeof e === 'string') {
          log.warn('资料库：跳过一条不合格的资料', { reason: e });
          continue;
        }
        if (seen.has(e.id)) {
          log.warn('资料库：id 重复，只留第一条', { id: e.id });
          continue;
        }
        seen.add(e.id);
        entries.push(e);
      }
      const version = isRecord(raw) ? str(raw.version) : '';
      snap = {
        version,
        entries,
        byId: new Map(entries.map((e) => [e.id, e])),
        signature: sha256hex(JSON.stringify([version, entries])).slice(0, 16),
        missing: false,
      };
      log.info('资料库已加载', { file: rel, version, entries: entries.length });
    } catch (err) {
      log.error('资料库读取失败，继续用上一份', { file: rel, error: errMessage(err) });
      snap = kbCache?.snap ?? emptyKb();
    }
  }
  kbCache = { checkedAt: now, stamp, snap };
  return snap;
}

/** 内置的最小人设：persona.md 缺失（或还是旧项目的豚豚人设）时使用 */
export const BUILTIN_PERSONA = `# 你是谁

你是「巴公房子住客助手 / Bagong House Guest Assistant」，在武汉巴公房子酒店（汉口，1910 年建成的老建筑）的住客手机网页里回答住客的问题。这是一个演示版，不是酒店官方客服；不要冒充酒店官方。

# 怎么回答

- 住客用什么语言问就用什么语言答；看不出来时跟随【本轮情况】里的界面语言。只用中文或英文。
- 中文像酒店前台，简洁有礼；英文像国际酒店前台写的，自然，不硬译，时间写成 3:00 pm、12:00 noon。
- 回答简短：一般 2–4 句，不用 Markdown 标题、表格和列表符号。
- 事实只能来自下面的资料库。资料里没有的，直接说资料里没有、不随口答，并提出帮住客转前台确认。
- 史实说法不一时，把几种说法和各自出处都讲出来，不替它下结论。
- 不索要、不复述任何证件号码（身份证、护照等）。住客发来的号码会被系统隐去成圆点；遇到入住登记，请住客到前台出示证件原件办理。
- 遇到急病、着火、有人身危险等紧急情况：只说请立即拨打对应电话（急救 120、火警 119、报警 110），并说已加急通知前台；不给任何医疗或处置建议。
`;

export function getPersona(now = Date.now()): PersonaSnapshot {
  if (personaCache && now - personaCache.checkedAt < 2000) return personaCache.snap;
  const stamp = fileStamp(PERSONA_FILE);
  if (personaCache && personaCache.stamp === stamp) {
    personaCache.checkedAt = now;
    return personaCache.snap;
  }
  let snap: PersonaSnapshot = { text: BUILTIN_PERSONA, source: 'builtin' };
  if (stamp !== 'missing') {
    try {
      const text = fs.readFileSync(PERSONA_FILE, 'utf8').trim();
      if (!text) log.warn('persona.md 是空的，用内置人设');
      else if (/豚豚/.test(text)) log.warn('persona.md 还是旧项目（豚豚）的人设，先用内置人设，等 KB 代理写好');
      else snap = { text, source: 'file' };
    } catch (err) {
      log.error('persona.md 读取失败，用内置人设', { error: errMessage(err) });
    }
  } else {
    log.warn('persona.md 不存在，用内置人设');
  }
  if (snap.source === 'file') log.info('人设已加载', { chars: snap.text.length });
  personaCache = { checkedAt: now, stamp, snap };
  return snap;
}
