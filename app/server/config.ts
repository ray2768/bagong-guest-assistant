// 路径与运行配置。node.ts 先用 process.loadEnvFile 读完 app/.env.local，再动态加载本模块。
// 对话模型只有 DeepSeek 官方 API；没有 key 或 MOCK_LLM=1 → mock 模式。
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const APP_ROOT = path.resolve(SERVER_DIR, '..');
export const DATA_DIR = path.join(APP_ROOT, 'data');
export const PUBLIC_DIR = path.join(APP_ROOT, 'public');
export const PROMPT_DIR = path.join(SERVER_DIR, 'prompt');
/** 运行时数据（会话、转接单）。测试时可以用 RUNTIME_DIR 指到别处 */
export const RUNTIME_DIR = process.env.RUNTIME_DIR?.trim() ? path.resolve(process.env.RUNTIME_DIR.trim()) : path.join(APP_ROOT, '.runtime');
/** 资料库；KB_FILE 可指到别的文件（测试用 scripts/fixtures/kb.sample.json） */
export const KB_FILE = process.env.KB_FILE?.trim() ? path.resolve(process.env.KB_FILE.trim()) : path.join(DATA_DIR, 'kb', 'kb.json');
export const PERSONA_FILE = path.join(PROMPT_DIR, 'persona.md');
/** 前台账号（scrypt 加盐）；ACCOUNTS_FILE 只给测试用 */
export const ACCOUNTS_FILE = process.env.ACCOUNTS_FILE?.trim()
  ? path.resolve(process.env.ACCOUNTS_FILE.trim())
  : path.join(DATA_DIR, 'accounts.json');

/**
 * 默认模型 deepseek-flash（非思考模式）。上一轮（2026-11-18 查官方文档）记录：可选 model 只有 deepseek-flash 和
 * deepseek-v4-pro，早年的 deepseek-chat 已不在可选值里，所以这里不用 CONTRACT 写的 deepseek-chat 当默认；
 * 想换就设 DEEPSEEK_MODEL。思考模式默认打开，必须显式关（见 llm/deepseek.ts）。
 */
export const DEFAULT_DEEPSEEK_MODEL = 'deepseek-flash';
export const DEFAULT_DEEPSEEK_BASE_URL = 'https://api.deepseek.com';

export type LlmMode = 'deepseek' | 'mock';

export interface ServerConfig {
  port: number;
  host?: string;
  mode: LlmMode;
  llmModel: string;
  llmThinking: boolean;
  deepseekApiKey?: string;
  deepseekBaseUrl: string;
  deepseekModel: string;
  deepseekSafetyCheck: 'high' | 'low';
  seedDemo: boolean;
  trustProxy: boolean;
  production: boolean;
  allowedOrigins: string[];
}

let cached: ServerConfig | undefined;

function parsePort(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 && n < 65536 ? n : fallback;
}

function flag(raw: string | undefined): boolean | undefined {
  if (raw === undefined || raw.trim() === '') return undefined;
  return ['1', 'true', 'yes', 'on'].includes(raw.trim().toLowerCase());
}

function str(raw: string | undefined): string | undefined {
  const v = raw?.trim();
  return v ? v : undefined;
}

/** DEEPSEEK_BASE_URL：允许带 /v1、结尾斜杠或误写成完整的 /chat/completions */
export function normalizeDeepseekBaseUrl(raw: string | undefined): string {
  const v = raw?.trim();
  if (!v) return DEFAULT_DEEPSEEK_BASE_URL;
  try {
    const u = new URL(v);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return DEFAULT_DEEPSEEK_BASE_URL;
    const p = u.pathname.replace(/\/+$/, '').replace(/\/chat\/completions$/, '');
    return `${u.protocol}//${u.host}${p}`;
  } catch {
    return DEFAULT_DEEPSEEK_BASE_URL;
  }
}

export function config(): ServerConfig {
  if (cached) return cached;
  const env = process.env;
  const deepseekApiKey = str(env.DEEPSEEK_API_KEY);
  const mode: LlmMode = flag(env.MOCK_LLM) === true || !deepseekApiKey ? 'mock' : 'deepseek';
  const deepseekModel = str(env.DEEPSEEK_MODEL) ?? DEFAULT_DEEPSEEK_MODEL;
  const safety = env.DEEPSEEK_SAFETY_CHECK?.trim().toLowerCase();
  cached = {
    port: parsePort(env.PORT, 4132),
    host: str(env.HOST),
    mode,
    llmModel: mode === 'deepseek' ? deepseekModel : 'mock',
    llmThinking: flag(env.LLM_ENABLE_THINKING) === true,
    deepseekApiKey,
    deepseekBaseUrl: normalizeDeepseekBaseUrl(env.DEEPSEEK_BASE_URL),
    deepseekModel,
    deepseekSafetyCheck: safety && ['low', 'off', '0', 'false', 'none'].includes(safety) ? 'low' : 'high',
    seedDemo: flag(env.SEED_DEMO) ?? true,
    trustProxy: flag(env.TRUST_PROXY) === true,
    // 只认 NODE_ENV=production（比赛现场 npm start + 局域网，不算 production）
    production: env.NODE_ENV === 'production',
    allowedOrigins: (env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean),
  };
  return cached;
}
