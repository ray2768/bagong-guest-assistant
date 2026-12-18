// Hono 应用：CONTRACT.md 第 4–5 节的全部接口 + 静态页面托管。
// 防滥用：同源校验（不发 CORS 头；非 production 时放行 localhost 和局域网 IP）、限流、单条输入 ≤ 2000 字、请求体 ≤ 64KB、SSE 心跳。
// 红线：住客文字在每个入口先 redact（证件号 → 8 个圆点），再落盘、再发模型。
import { getConnInfo } from '@hono/node-server/conninfo';
import { serveStatic } from '@hono/node-server/serve-static';
import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { streamSSE } from 'hono/streaming';
import type { HandoffResponse, HealthResponse, InboxResponse, Lang, OpsState, UrgentKind } from '../src/shared/types.js';
import { PUBLIC_DIR, config } from './config.js';
import { closeEscalation, guestMessage, handoff, inboxFor, joinEscalation, staffReply } from './desk.js';
import { t } from './i18n.js';
import { createChatProvider, describeTurnError, runChatTurn } from './llm/index.js';
import { runMockTurn } from './llm/mock.js';
import { translateAnswer, translateZhToEn } from './llm/tasks.js';
import { errMessage, log } from './log.js';
import { RateLimiter } from './ratelimit.js';
import { redact } from './redact.js';
import { ChatEmitter, sseErrorResponse } from './sse.js';
import { StaffAuth, STAFF_ID_RE } from './staff.js';
import { store, toPublicEsc } from './store.js';
import { SESSION_ID_RE, SHORT_ID_RE, charCount, clip, isRecord } from './util.js';

export const MAX_INPUT_CHARS = 2000;
const MAX_ROOM_CHARS = 20;
const URGENT_KINDS: UrgentKind[] = ['medical', 'fire', 'danger'];

function parseLang(x: unknown): Lang {
  return x === 'en' ? 'en' : 'zh';
}

async function readJson(c: Context): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    return undefined;
  }
}

function strField(body: unknown, key: string): string {
  return isRecord(body) && typeof body[key] === 'string' ? (body[key] as string).trim() : '';
}

/** 局域网 / 本机地址（非 production 时放行，评委手机用 http://<局域网 IP>:4132 打开） */
const LOCAL_HOST_RE =
  /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|169\.254\.\d+\.\d+|[A-Za-z0-9-]+\.local)(:\d+)?$/;

export function createApp(): Hono {
  const cfg = config();
  const chat = createChatProvider(cfg);
  const auth = new StaffAuth();
  const chatLimiter = new RateLimiter(20, 60_000);
  const handoffLimiter = new RateLimiter(10, 60_000);
  const guestMsgLimiter = new RateLimiter(30, 60_000);
  const guestTranslateLimiter = new RateLimiter(30, 60_000);
  const loginIpLimiter = new RateLimiter(30, 10 * 60_000);
  const translateLimiter = new RateLimiter(60, 60_000);
  const busySessions = new Set<string>();

  function clientIp(c: Context): string {
    if (cfg.trustProxy) {
      const xff = c.req.header('x-forwarded-for');
      if (xff) return xff.split(',')[0].trim();
    }
    try {
      return getConnInfo(c).remote.address ?? 'unknown';
    } catch {
      return 'unknown';
    }
  }

  /** 只放同源：浏览器标了 same-origin 的直接放行；带 Origin 的要和本站 Host 一致（非 production 另放行本机和局域网地址） */
  function originAllowed(c: Context): boolean {
    const site = c.req.header('sec-fetch-site');
    if (site === 'same-origin' || site === 'none') return true;
    const origin = c.req.header('origin');
    if (!origin) return site !== 'cross-site' && site !== 'same-site';
    const o = origin.replace(/\/+$/, '');
    if (cfg.allowedOrigins.includes(o)) return true;
    let host: string;
    try {
      host = new URL(o).host;
    } catch {
      return false;
    }
    const fwdHost = cfg.trustProxy ? c.req.header('x-forwarded-host')?.split(',')[0].trim() : undefined;
    const reqHost = fwdHost || c.req.header('host');
    if (reqHost && host === reqHost) return true;
    if (!cfg.production && LOCAL_HOST_RE.test(host)) return true;
    return false;
  }

  function bearer(c: Context): string | undefined {
    return /^Bearer\s+(\S+)$/i.exec(c.req.header('authorization') ?? '')?.[1];
  }

  const app = new Hono<{ Variables: { staffId: string } }>();

  app.use('/api/*', async (c, next) => {
    if (!originAllowed(c)) {
      log.warn('拦下一个跨源请求', { origin: c.req.header('origin') ?? null, path: c.req.path });
      return c.json({ error: 'forbidden_origin' }, 403);
    }
    if (c.req.method === 'OPTIONS') return c.body(null, 204);
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store');
  });
  app.use('/api/*', bodyLimit({ maxSize: 64 * 1024, onError: (c) => c.json({ error: 'too_large' }, 413) }));

  // ---------- 住客 ----------

  app.get('/api/health', (c) => {
    const res: HealthResponse = { ok: true, llm: chat ? 'deepseek' : 'mock', model: chat ? chat.model : 'mock', time: new Date().toISOString() };
    return c.json(res);
  });

  app.post('/api/chat', async (c) => {
    const body = await readJson(c);
    const lang = parseLang(isRecord(body) ? body.lang : undefined);
    if (!isRecord(body)) return sseErrorResponse(400, t('err_bad_request', lang), false);
    const sessionId = strField(body, 'sessionId');
    if (!SESSION_ID_RE.test(sessionId)) return sseErrorResponse(400, t('err_bad_request', lang), false);
    const raw = strField(body, 'text');
    if (!raw) return sseErrorResponse(400, t('err_empty', lang), false);
    if (charCount(raw) > MAX_INPUT_CHARS) return sseErrorResponse(413, t('err_too_long', lang), false);
    const rl = chatLimiter.take(clientIp(c));
    if (!rl.ok) return sseErrorResponse(429, t('err_rate_limited', lang), true, { 'Retry-After': String(rl.retryAfterSec) });
    const { text, hit } = redact(raw);

    let session = store.getSession(sessionId);
    if (session && session.mode !== cfg.mode) {
      // mock 和真模型的历史不混用：同一个 id 换成新的空历史
      session.messages = [];
      session.turns = 0;
      session.mode = cfg.mode;
    }
    if (!session) session = store.createSession(lang, cfg.mode, sessionId);
    if (busySessions.has(session.id)) return sseErrorResponse(409, t('err_busy', lang), true);
    const sess = session;
    sess.lang = lang;
    busySessions.add(sess.id);

    c.header('X-Accel-Buffering', 'no');
    const res = streamSSE(c, async (stream) => {
      const emitter = new ChatEmitter(stream);
      const ac = new AbortController();
      const onAbort = () => ac.abort();
      stream.onAbort(onAbort);
      c.req.raw.signal.addEventListener('abort', onAbort, { once: true });
      emitter.startHeartbeat();
      const started = Date.now();
      try {
        await emitter.emit({ type: 'session', sessionId: sess.id });
        const input = { session: sess, text, lang, signal: ac.signal };
        if (chat) await runChatTurn(input, emitter, chat);
        else await runMockTurn(input, emitter);
      } catch (err) {
        if (!ac.signal.aborted) {
          const { message, retryable } = describeTurnError(err, lang);
          await emitter.emit({ type: 'error', message, retryable });
        }
      } finally {
        busySessions.delete(sess.id);
        store.saveSession(sess);
        log.info('chat 结束', {
          s: sess.id.slice(0, 8),
          ms: Date.now() - started,
          turns: sess.turns,
          len: charCount(text),
          lang,
          ...(hit ? { redacted: true } : {}),
          ...(ac.signal.aborted ? { aborted: true } : {}),
        });
        await emitter.done();
      }
    });
    res.headers.set('Cache-Control', 'no-cache, no-transform');
    return res;
  });

  app.post('/api/handoff', async (c) => {
    const body = await readJson(c);
    if (!isRecord(body)) return c.json({ error: 'bad_request' }, 400);
    const sessionId = strField(body, 'sessionId');
    if (!SESSION_ID_RE.test(sessionId)) return c.json({ error: 'bad_session' }, 400);
    const lang = parseLang(body.lang);
    const room = redact(clip(strField(body, 'room'), MAX_ROOM_CHARS)).text;
    const noteRaw = strField(body, 'note');
    if (charCount(noteRaw) > MAX_INPUT_CHARS) return c.json({ error: 'too_long' }, 413);
    const note = redact(noteRaw).text;
    const urgent = body.urgent === true;
    const kind = urgent && URGENT_KINDS.includes(body.kind as UrgentKind) ? (body.kind as UrgentKind) : null;
    // 加急不限流，普通转前台每 IP 每分钟 10 次
    if (!urgent) {
      const rl = handoffLimiter.take(clientIp(c));
      if (!rl.ok) return c.json({ error: 'rate_limited' }, 429, { 'Retry-After': String(rl.retryAfterSec) });
    }
    const session = store.getSession(sessionId) ?? store.createSession(lang, cfg.mode, sessionId);
    const { esc, reused } = handoff({ session, lang, room, note, urgent, kind });
    log.info(urgent ? '住客加急转前台' : '住客转前台', { escalation: esc.id, s: session.id.slice(0, 8), reused, kind });
    const res: HandoffResponse = { escalationId: esc.id, status: esc.status };
    return c.json(res);
  });

  app.post('/api/session/:id/message', async (c) => {
    const id = c.req.param('id');
    if (!SESSION_ID_RE.test(id)) return c.json({ error: 'bad_session' }, 400);
    const raw = strField(await readJson(c), 'text');
    if (!raw) return c.json({ error: 'empty' }, 400);
    if (charCount(raw) > MAX_INPUT_CHARS) return c.json({ error: 'too_long' }, 413);
    const rl = guestMsgLimiter.take(clientIp(c));
    if (!rl.ok) return c.json({ error: 'rate_limited' }, 429, { 'Retry-After': String(rl.retryAfterSec) });
    const esc = guestMessage(id, redact(raw).text);
    if (!esc) return c.json({ error: 'no_active_escalation' }, 409);
    return c.json({ ok: true });
  });

  // 住客页「翻译」按钮：把助手的一条回答翻成另一种语言（标记由页面先去掉）
  app.post('/api/translate', async (c) => {
    const body = await readJson(c);
    const raw = strField(body, 'text');
    const to = strField(body, 'to');
    if (!raw || (to !== 'zh' && to !== 'en')) return c.json({ error: 'bad_request' }, 400);
    if (charCount(raw) > 4000) return c.json({ error: 'too_long' }, 413);
    const rl = guestTranslateLimiter.take(clientIp(c));
    if (!rl.ok) return c.json({ error: 'rate_limited' }, 429, { 'Retry-After': String(rl.retryAfterSec) });
    try {
      return c.json({ text: await translateAnswer(redact(raw).text, to) });
    } catch (err) {
      log.warn('住客翻译失败', { error: errMessage(err) });
      return c.json({ error: 'translate_failed' }, 502);
    }
  });

  app.get('/api/session/:id/inbox', (c) => {
    const id = c.req.param('id');
    if (!SESSION_ID_RE.test(id)) return c.json({ error: 'bad_session' }, 400);
    const res: InboxResponse = inboxFor(id);
    return c.json(res);
  });

  // ---------- 前台 ----------

  app.post('/api/ops/login', async (c) => {
    const rl = loginIpLimiter.take(clientIp(c));
    if (!rl.ok) return c.json({ error: 'rate_limited', retryAfterSec: rl.retryAfterSec }, 429, { 'Retry-After': String(rl.retryAfterSec) });
    const body = await readJson(c);
    const staffId = strField(body, 'staffId');
    const password = isRecord(body) && typeof body.password === 'string' ? body.password : '';
    if (!STAFF_ID_RE.test(staffId) || !password) return c.json({ error: 'bad_credentials', left: null }, 401);
    const r = await auth.login(staffId, password);
    if (r.ok) {
      log.info('前台登录', { staffId: r.staffId });
      return c.json({ token: r.token, staffId: r.staffId });
    }
    if (r.error === 'locked') return c.json({ error: 'locked', retryAfterSec: r.retryAfterSec }, 423, { 'Retry-After': String(r.retryAfterSec) });
    log.warn('前台登录失败', { staffId: staffId.toUpperCase(), left: r.left });
    return c.json({ error: 'bad_credentials', left: r.left }, 401);
  });

  app.post('/api/ops/logout', (c) => {
    auth.logout(bearer(c));
    return c.json({ ok: true });
  });

  app.use('/api/ops/*', async (c, next) => {
    if (c.req.path === '/api/ops/login' || c.req.path === '/api/ops/logout') return next();
    const staffId = auth.check(bearer(c));
    if (!staffId) return c.json({ error: 'unauthorized' }, 401);
    c.set('staffId', staffId);
    await next();
  });

  app.get('/api/ops/state', (c) => {
    const res: OpsState = { staffId: c.get('staffId'), escalations: store.listEscalations().map(toPublicEsc) };
    return c.json(res);
  });

  app.post('/api/ops/translate', async (c) => {
    const textZh = strField(await readJson(c), 'textZh');
    if (!textZh) return c.json({ textEn: '' });
    if (charCount(textZh) > MAX_INPUT_CHARS) return c.json({ error: 'too_long' }, 413);
    const rl = translateLimiter.take(c.get('staffId'));
    if (!rl.ok) return c.json({ error: 'rate_limited' }, 429, { 'Retry-After': String(rl.retryAfterSec) });
    try {
      return c.json({ textEn: await translateZhToEn(redact(textZh).text) });
    } catch (err) {
      log.warn('预览翻译失败', { error: errMessage(err) });
      return c.json({ error: 'translate_failed' }, 502);
    }
  });

  app.post('/api/ops/escalations/:id/reply', async (c) => {
    const id = c.req.param('id');
    const esc = SHORT_ID_RE.test(id) ? store.getEscalation(id) : undefined;
    if (!esc) return c.json({ error: 'not_found' }, 404);
    // 已结束的单不再收回复（两个标签页 / 两位前台同时开着，一边刚结束）：住客页已停止轮询，收不到
    if (esc.status === 'closed') return c.json({ error: 'closed' }, 409);
    const body = await readJson(c);
    const textZh = strField(body, 'textZh');
    if (!textZh) return c.json({ error: 'empty' }, 400);
    if (charCount(textZh) > MAX_INPUT_CHARS) return c.json({ error: 'too_long' }, 413);
    const textEn = strField(body, 'textEn');
    if (charCount(textEn) > MAX_INPUT_CHARS * 2) return c.json({ error: 'too_long' }, 413);
    const done = await staffReply(esc, c.get('staffId'), redact(textZh).text, textEn ? redact(textEn).text : undefined);
    if (!done) return c.json({ error: 'closed' }, 409);
    log.info('前台回复', { escalation: esc.id, staffId: c.get('staffId') });
    return c.json(toPublicEsc(esc));
  });

  app.post('/api/ops/escalations/:id/join', (c) => {
    const id = c.req.param('id');
    const esc = SHORT_ID_RE.test(id) ? store.getEscalation(id) : undefined;
    if (!esc) return c.json({ error: 'not_found' }, 404);
    const before = esc.messages.length;
    joinEscalation(esc, c.get('staffId'));
    if (esc.messages.length > before) log.info('前台接入', { escalation: esc.id, staffId: c.get('staffId') });
    return c.json(toPublicEsc(esc));
  });

  app.post('/api/ops/escalations/:id/close', (c) => {
    const id = c.req.param('id');
    const esc = SHORT_ID_RE.test(id) ? store.getEscalation(id) : undefined;
    if (!esc) return c.json({ error: 'not_found' }, 404);
    closeEscalation(esc, c.get('staffId'));
    log.info('前台结束服务', { escalation: esc.id, staffId: c.get('staffId') });
    return c.json(toPublicEsc(esc));
  });

  app.all('/api/*', (c) => c.json({ error: 'not_found' }, 404));

  // ---------- 页面 ----------

  // 不托管旧画廊和说明文件
  app.use('*', async (c, next) => {
    const p = c.req.path;
    if (/^\/gallery\./i.test(p) || /\.md$/i.test(p) || /(^|\/)\./.test(p)) return c.text('Not Found', 404);
    await next();
    // 页面和脚本不缓存，现场改完刷新就生效
    if (c.res.ok && (/\.(html|js|css)$/.test(p) || p === '/' || p === '/desk')) c.res.headers.set('Cache-Control', 'no-cache');
  });
  app.get('/', serveStatic({ root: PUBLIC_DIR, path: 'guest.html' }));
  app.get('/desk', serveStatic({ root: PUBLIC_DIR, path: 'desk.html' }));
  app.use('*', serveStatic({ root: PUBLIC_DIR }));
  app.notFound((c) => c.text('Not Found', 404));

  app.onError((err, c) => {
    log.error('请求处理出错', { path: c.req.path, error: errMessage(err) });
    return c.json({ error: 'server_error' }, 500);
  });

  return app as unknown as Hono;
}
