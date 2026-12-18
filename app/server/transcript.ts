// 从会话历史里摘出住客和助手看得见的对话，给前台当上下文（去掉「本轮情况」和引用标记）。
import { stripMarkers } from './markers.js';
import { extractGuestText } from './prompt/index.js';
import type { ChatMessage } from './store.js';
import { clip } from './util.js';

export interface TranscriptLine {
  who: 'guest' | 'bot';
  text: string;
}

export function recentTranscript(messages: ChatMessage[], maxEntries = 12): TranscriptLine[] {
  const out: TranscriptLine[] = [];
  for (const m of messages) {
    const text = m.role === 'user' ? extractGuestText(m.content).trim() : stripMarkers(m.content);
    if (text) out.push({ who: m.role === 'user' ? 'guest' : 'bot', text: clip(text, 1000) });
  }
  return out.slice(-maxEntries);
}
