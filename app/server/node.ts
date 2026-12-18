// Node 入口：
// 1. 读取 app/.env.local（不存在就跳过；已有的环境变量不会被覆盖）；
// 2. 端口取 PORT，默认 4132，监听全部网卡（同一 Wi-Fi 下手机用 http://<电脑局域网 IP>:4132 打开）；
// 3. 同一个服务托管接口和页面：/ → public/guest.html，/desk → public/desk.html。
// 其余模块在读完环境变量之后再动态加载，保证它们看到的是完整配置。
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(appRoot, '.env.local');
try {
  process.loadEnvFile(envFile);
  console.log('已读取环境变量文件：.env.local');
} catch (err) {
  if ((err as NodeJS.ErrnoException).code !== 'ENOENT') console.warn(`读取 .env.local 失败（已跳过）：${err instanceof Error ? err.message : String(err)}`);
}

const { serve } = await import('@hono/node-server');
const { RUNTIME_DIR, KB_FILE, config } = await import('./config.js');
const { log } = await import('./log.js');
const { store } = await import('./store.js');
const { getKb, getPersona } = await import('./kb.js');
const { getSystemPrompt } = await import('./prompt/index.js');
const { readAccounts } = await import('./staff.js');
const { seedDemo } = await import('./desk.js');
const { createApp } = await import('./app.js');

const cfg = config();
store.init();
getKb();
getPersona();
getSystemPrompt();
if (cfg.seedDemo) seedDemo();

if (cfg.mode === 'mock') {
  log.banner([
    'MOCK 模式：没有 DEEPSEEK_API_KEY，或设置了 MOCK_LLM=1。',
    '回答都是固定句（带【MOCK】前缀），翻译是【MOCK EN】原文，只用于联调，不能给评委演示！',
    '要接真模型：在 app/.env.local 里填 DEEPSEEK_API_KEY 后重启。',
  ]);
} else {
  log.info('对话模型（DeepSeek 官方 API）', { model: cfg.llmModel, thinking: cfg.llmThinking, safetyCheck: cfg.deepseekSafetyCheck });
}
if (!readAccounts().length) {
  log.banner(['还没有前台账号：前台页无法登录。', '运行 npm run add-staff -- A001 生成账号，密码写在 data/staff-passwords.local.txt。']);
}

function lanUrls(port: number): string[] {
  const out: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list ?? []) if (a.family === 'IPv4' && !a.internal) out.push(`http://${a.address}:${port}`);
  }
  return out;
}

const server = serve({ fetch: createApp().fetch, port: cfg.port, hostname: cfg.host }, (info) => {
  log.info(`巴公房子住客助手已启动：http://localhost:${info.port}（前台 /desk）`, {
    llm: cfg.mode,
    lan: lanUrls(info.port),
    kb: path.relative(appRoot, KB_FILE) || KB_FILE,
    runtime: path.relative(appRoot, RUNTIME_DIR) || RUNTIME_DIR,
  });
});

let closing = false;
async function shutdown(signal: string) {
  if (closing) return;
  closing = true;
  log.info('正在关闭服务端', { signal });
  setTimeout(() => process.exit(0), 3000).unref();
  server.close();
  await store.close();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
