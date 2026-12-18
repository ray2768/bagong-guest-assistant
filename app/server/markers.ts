// 回答里的引用标记 [[P03]] / [[HANDOFF]] → basis 事件和 offer-handoff 卡片（CONTRACT 第 3 节）。
import type { BasisItem } from '../src/shared/types.js';
import type { KbSnapshot } from './kb.js';
import { log } from './log.js';

// 宽松匹配：模型偶尔写出 [[34]]、[[ p03 ]] 这类坏标记，也要认出来并从正文里去掉
const MARK_RE = /\[\[\s*([^\[\]\n]{1,20}?)\s*\]\]/g;

/** 把标记里的内容规范成资料库 id；纯数字时按 P/S/H 试：唯一命中就用它，几种都有时跟同一回答里上一个标记的字母走 */
function normalizeId(raw: string, kb: KbSnapshot, prevPrefix: string): string {
  const id = raw.toUpperCase().replace(/\s+/g, '');
  if (id === 'HANDOFF' || kb.byId.has(id)) return id;
  if (/^\d{1,3}$/.test(id)) {
    const d = id.padStart(2, '0');
    const hits = ['P', 'S', 'H'].map((x) => x + d).filter((x) => kb.byId.has(x));
    if (hits.length === 1) return hits[0];
    if (prevPrefix && hits.includes(prevPrefix + d)) return prevPrefix + d;
  }
  return id;
}

export interface MarkerResult {
  basis: BasisItem[];
  handoff: boolean;
  /** 回答里写了、资料库里没有的 id */
  unknown: string[];
}

export function parseMarkers(text: string, kb: KbSnapshot): MarkerResult {
  const basis: BasisItem[] = [];
  const seen = new Set<string>();
  const unknown: string[] = [];
  let handoff = false;
  let n = 0;
  let prevPrefix = '';
  const srcNum = new Map<string, number>();
  const byId = new Map<string, BasisItem>();
  for (const m of text.matchAll(MARK_RE)) {
    const written = m[1].toUpperCase().replace(/\s+/g, '');
    const id = normalizeId(m[1], kb, prevPrefix);
    if (kb.byId.has(id)) prevPrefix = id[0];
    if (id === 'HANDOFF') {
      handoff = true;
      continue;
    }
    // 推断出来的编号（如 [[04]] → H04）：把原写法记进 aliases，页面靠它对上正文里的标记
    const addAlias = (it: BasisItem | undefined) => {
      if (!it || written === id) return;
      if (!it.aliases) it.aliases = [];
      if (!it.aliases.includes(written)) it.aliases.push(written);
    };
    if (seen.has(id)) {
      addAlias(byId.get(id));
      continue;
    }
    seen.add(id);
    const e = kb.byId.get(id);
    if (!e) {
      unknown.push(id);
      continue;
    }
    const item: BasisItem = { id: e.id, type: e.type };
    // 同一篇出处（同一网址）共用一个编号，出处列表里不重复
    if (e.type === 'history') {
      const key = e.source?.url || e.id;
      if (!srcNum.has(key)) srcNum.set(key, ++n);
      item.n = srcNum.get(key);
    }
    if (e.label) item.label = e.label;
    if (e.source) item.source = e.source;
    addAlias(item);
    byId.set(id, item);
    basis.push(item);
  }
  if (unknown.length) log.warn('回答里引用了资料库没有的 id，已从依据里丢掉', { ids: unknown });
  return { basis, handoff, unknown };
}

/** 去掉所有标记（给前台看的对话记录、转接摘要用） */
export function stripMarkers(text: string): string {
  return text
    .replace(MARK_RE, '')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}
