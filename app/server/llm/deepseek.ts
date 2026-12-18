// DeepSeek 官方 API 的差异（2026-11-18 上一轮查阅官方文档，https://api-docs.deepseek.com/zh-cn/ ）：
// - thinking 默认开启，必须显式传 {"type":"disabled"}（被拒时退到 reasoning_effort=none），否则首字很慢；
// - max_tokens 未设置时非思考模式默认 8K；stream_options.include_usage 给用量；
// - finish_reason 另有 insufficient_system_resource / aborted（按上游忙处理）；content_filter = 输出被拒答（已发出的字收不回）；
// - 输入未通过审核返回 400 Content Exists Risk；402 余额不足（不重试）；429 / 5xx 退避重试；
// - 排队时持续发 `: keep-alive` 注释，最长 10 分钟——看门狗只认 data 事件；
// - 硬盘缓存按前缀逐字节命中：系统提示不变、历史只追加、每轮变化放在最新 user 消息里；
// - safety_check {"level":"high"}：「如您对外提供服务，请开启该参数」。
import { config } from '../config.js';
import { ChatProvider } from './openai-compat.js';

let shared: ChatProvider | undefined;

/** 进程里共用一个实例（参数兼容开关整个进程生效） */
export function sharedDeepseekProvider(): ChatProvider {
  if (!shared) {
    const cfg = config();
    shared = new ChatProvider({
      label: 'DeepSeek',
      chatUrl: `${cfg.deepseekBaseUrl}/chat/completions`,
      apiKey: cfg.deepseekApiKey ?? '',
      model: cfg.deepseekModel,
      thinking: cfg.llmThinking,
      safetyCheck: cfg.deepseekSafetyCheck === 'high' ? 'high' : undefined,
    });
  }
  return shared;
}
