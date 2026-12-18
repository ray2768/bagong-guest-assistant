// 按 config().mode 选对话 provider：deepseek（有 DEEPSEEK_API_KEY）| mock（没有 key 或 MOCK_LLM=1）。
import type { ServerConfig } from '../config.js';
import { sharedDeepseekProvider } from './deepseek.js';
import type { ChatProvider } from './openai-compat.js';

/** MOCK 模式返回 undefined（走 llm/mock.ts） */
export function createChatProvider(cfg: ServerConfig): ChatProvider | undefined {
  return cfg.mode === 'deepseek' ? sharedDeepseekProvider() : undefined;
}

export { ChatProvider, describeTurnError, runChatTurn } from './openai-compat.js';
