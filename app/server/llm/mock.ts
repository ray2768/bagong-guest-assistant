// MOCK 模式：没有 DEEPSEEK_API_KEY 或 MOCK_LLM=1 时启用，仅供联调，不调用任何模型。
// 回答一律带「【MOCK】」前缀，并且真的带上资料库里存在的 [[id]] 标记（有意把标记切成两半分块发出，测页面的半截标记处理）；
// 问到前台、人工、空调、SPA 等会在最后写 [[HANDOFF]]，触发 offer-handoff 卡片。
import type { KbEntry, Lang } from '../../src/shared/types.js';
import { getKb } from '../kb.js';
import type { ChatEmitter } from '../sse.js';
import { store } from '../store.js';
import { sleep } from '../util.js';
import { finishTurn } from './openai-compat.js';
import { buildTurnContext, composeUserContent } from '../prompt/index.js';
import { MAX_TURNS, TurnError, type TurnInput, collectDeskNotes, markDeskNotesSeen } from './turn.js';
import { t } from '../i18n.js';

const HANDOFF_RE = /前台|人工|真人|工作人员|空调|噪音|维修|坏了|SPA|spa|front desk|staff|human|someone|air ?con|noisy|loud|broken/i;
const HISTORY_RE = /历史|故事|哪年|建成|始建|history|story|built/i;

function firstOf(entries: KbEntry[], type: KbEntry['type'], n: number): KbEntry[] {
  return entries.filter((e) => e.type === type).slice(0, n);
}

function compose(text: string, lang: Lang): string {
  const kb = getKb().entries;
  const handoff = HANDOFF_RE.test(text);
  const zh = lang === 'zh';
  const parts: string[] = [zh ? '【MOCK】这是联调用的固定回答。' : '[MOCK] This is a fixed reply for testing.'];
  if (HISTORY_RE.test(text)) {
    for (const e of firstOf(kb, 'history', 2)) parts.push(`${zh ? e.zh : e.en}[[${e.id}]]`);
  } else {
    const pub = firstOf(kb, 'public', 1)[0];
    const sample = firstOf(kb, 'sample', 1)[0];
    if (pub) parts.push(`${zh ? pub.zh : pub.en}[[${pub.id}]]`);
    if (sample) parts.push(`${zh ? sample.zh : sample.en}[[${sample.id}]]`);
  }
  if (handoff) parts.push(zh ? '这件事需要工作人员处理，要我帮你转前台吗？\n[[HANDOFF]]' : 'This needs a member of staff — shall I pass it to the front desk?\n[[HANDOFF]]');
  return parts.join(zh ? '' : ' ');
}

/** 按 7 个字符一块切，标记会被切开 */
function chunks(s: string): string[] {
  const arr = Array.from(s);
  const out: string[] = [];
  for (let i = 0; i < arr.length; i += 7) out.push(arr.slice(i, i + 7).join(''));
  return out;
}

export async function runMockTurn(input: TurnInput, emitter: ChatEmitter): Promise<void> {
  const { session, lang, signal } = input;
  if (session.turns >= MAX_TURNS) throw new TurnError(t('err_turn_limit', lang), false);
  const desk = collectDeskNotes(session, store);
  const userContent = composeUserContent(buildTurnContext({ lang, deskNotes: desk.notes }), input.text);
  await emitter.emit({ type: 'status', state: 'thinking', label: t('thinking', lang) });
  await sleep(150, signal);
  const text = compose(input.text, lang);
  await emitter.emit({ type: 'status', state: 'writing', label: t('writing', lang) });
  for (const c of chunks(text)) {
    if (signal.aborted) return;
    await emitter.emit({ type: 'text', delta: c });
    await sleep(20, signal);
  }
  await finishTurn(emitter, text);
  session.turns += 1;
  markDeskNotesSeen(session, desk);
  store.appendMessages(session, [
    { role: 'user', content: userContent },
    { role: 'assistant', content: text },
  ]);
}
