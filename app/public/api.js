/* 住客页和前台页共用的小工具（不依赖框架）。挂在 window.BagongAPI 上。
   - fetchJSON：带超时的 JSON 请求
   - chatStream：读 POST /api/chat 的 SSE（只认 data: 行，忽略 `: ping` 注释行）
   - sessionId：住客会话号，存 sessionStorage
   - redact / redactText / urgentKind：证件号隐去、紧急词判断（规则见 BRIEF 4.4，服务端入口会再隐去一次） */
(function () {
  'use strict';

  /* ---------- 证件号隐去 ---------- */
  var ID_PATTERNS = [
    /(?<![\dA-Za-z])\d(?:[ -]?\d){16}[ -]?[\dXx](?![\dA-Za-z])/g, // 18 位身份证号，数字间可夹空格或横杠
    /\b[A-Za-z]{1,2} ?\d{7,8}\b/g, // 护照号样式，字母和数字间可夹一个空格
    /(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]{6,}/g, // 6 位以上字母数字混合
  ];
  var DOTS = '••••••••';

  /** 返回 { hit, parts }：parts 是被证件号切开的几段，页面用 DOTS 拼回去 */
  // 和服务端一致（CONTRACT 8.18）：紧跟在「护照、身份证、证件、passport、ID」后面的 6 位以上字母数字串，纯数字也算
  var ID_AFTER_WORD = /((?:护照|身份证|证件)(?:号码|号)?|(?:passport|\bID)(?:\s*(?:number|no\.?|#))?)([\s:：#]*(?:是|为|is)?[\s:：#]*)([A-Za-z0-9]{6,})/gi;

  function redact(text) {
    var hit = false;
    text = String(text == null ? '' : text);
    ID_PATTERNS.forEach(function (re) {
      text = text.replace(re, function () {
        hit = true;
        return '\u0000';
      });
    });
    // 放在最后：先让 18 位身份证（含空格）整串隐去，再补认纯数字证件号
    text = text.replace(ID_AFTER_WORD, function (m, word, gap) {
      hit = true;
      return word + gap + '\u0000';
    });
    return { hit: hit, parts: text.split('\u0000') };
  }
  function redactText(text) {
    return redact(text).parts.join(DOTS);
  }

  /* ---------- 紧急词：优先级 着火 > 有危险 > 急病 ---------- */
  var URGENT_KINDS = [
    ['fire', /着火|失火|起火|火灾|冒烟|烟雾|报警器|smoke alarm|fire alarm|on fire|there['’]?s a fire|a fire in|fire!|smoke/i],
    ['danger', /抢劫|打人|有人闯|闯进|被跟踪|威胁|报警|robbed|robbery|attacked|assault|break-in|broke in|threatened|call the police/i],
    ['medical', /晕倒|昏倒|昏迷|救命|急救|救护车|呼吸困难|喘不上气|胸口痛|心脏病|collapsed|unconscious|emergency!|ambulance|can['’]?t breathe|chest pain|heart attack|^help me!+$/i],
  ];
  function urgentKind(text) {
    for (var i = 0; i < URGENT_KINDS.length; i++) if (URGENT_KINDS[i][1].test(text)) return URGENT_KINDS[i][0];
    return null;
  }

  /* ---------- 会话号 ---------- */
  var SESSION_KEY = 'bagong-session';
  var ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
  function randomId(n) {
    var abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    var out = '';
    var buf = new Uint8Array(n);
    (window.crypto || window.msCrypto).getRandomValues(buf);
    for (var i = 0; i < n; i++) out += abc[buf[i] % abc.length];
    return out;
  }
  var memorySession = null;
  function sessionId() {
    var id = null;
    try { id = sessionStorage.getItem(SESSION_KEY); } catch (e) { id = memorySession; }
    if (!id || !ID_RE.test(id)) {
      id = 'g' + randomId(16);
      try { sessionStorage.setItem(SESSION_KEY, id); } catch (e) { memorySession = id; }
    }
    return id;
  }

  /* ---------- 带超时的 JSON 请求 ----------
     成功和 HTTP 错误都 resolve：{ ok, status, data }；网络断开或超时 reject，err.kind = 'network' | 'timeout'。 */
  function fetchJSON(url, opts) {
    opts = opts || {};
    var ctrl = new AbortController();
    var timedOut = false;
    var timer = setTimeout(function () { timedOut = true; ctrl.abort(); }, opts.timeout || 12000);
    var headers = Object.assign({ Accept: 'application/json' }, opts.headers || {});
    var init = { method: opts.method || (opts.body !== undefined ? 'POST' : 'GET'), headers: headers, signal: ctrl.signal, cache: 'no-store' };
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.body);
    }
    return fetch(url, init).then(function (res) {
      return res.text().then(function (txt) {
        clearTimeout(timer);
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
        return { ok: res.ok, status: res.status, data: data };
      });
    }, function (err) {
      clearTimeout(timer);
      var e = new Error(timedOut ? 'timeout' : 'network');
      e.kind = timedOut ? 'timeout' : 'network';
      e.cause = err;
      throw e;
    });
  }

  /* ---------- POST /api/chat 的 SSE ----------
     onEvent(evt) 收到每个 data: JSON。返回 Promise<{ status, done }>；
     网络断开、连不上或长时间没任何字节（连心跳都没有）时 reject，err.kind = 'network' | 'timeout'。 */
  function chatStream(body, onEvent, opts) {
    opts = opts || {};
    var ctrl = new AbortController();
    var timedOut = false;
    var idleMs = opts.idleTimeout || 45000;
    var timer;
    function arm(ms) {
      clearTimeout(timer);
      timer = setTimeout(function () { timedOut = true; ctrl.abort(); }, ms);
    }
    arm(opts.connectTimeout || 20000);
    var status = 0;
    var gotDone = false;

    function fail(err) {
      clearTimeout(timer);
      var e = new Error(timedOut ? 'timeout' : 'network');
      e.kind = timedOut ? 'timeout' : 'network';
      e.cause = err;
      e.status = status;
      e.done = gotDone;
      throw e;
    }

    function handleBlock(block) {
      var data = [];
      block.split(/\r?\n/).forEach(function (line) {
        if (line.indexOf('data:') !== 0) return; // `: ping` 之类的注释行、event:/id: 行都跳过
        data.push(line.slice(5).replace(/^ /, ''));
      });
      if (!data.length) return;
      var evt;
      try { evt = JSON.parse(data.join('\n')); } catch (e) { return; }
      if (evt && evt.type === 'done') gotDone = true;
      try { onEvent(evt); } catch (e) { setTimeout(function () { throw e; }); }
    }

    return fetch(opts.url || '/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
      cache: 'no-store',
    }).then(function (res) {
      status = res.status;
      arm(idleMs);
      var ctype = res.headers.get('content-type') || '';
      if (!res.body || ctype.indexOf('text/event-stream') < 0) {
        // 不是 SSE（比如代理返回的错误页）：读完丢掉，交给调用方按状态码处理
        return res.text().then(function () {
          clearTimeout(timer);
          return { status: status, done: false };
        });
      }
      var reader = res.body.getReader();
      var decoder = new TextDecoder();
      var buf = '';
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) {
            buf += decoder.decode();
            if (buf.trim()) handleBlock(buf);
            clearTimeout(timer);
            return { status: status, done: gotDone };
          }
          arm(idleMs);
          buf += decoder.decode(r.value, { stream: true });
          var parts = buf.split(/\r?\n\r?\n/);
          buf = parts.pop();
          parts.forEach(handleBlock);
          return pump();
        });
      }
      return pump();
    }).catch(fail);
  }

  window.BagongAPI = {
    DOTS: DOTS,
    redact: redact,
    redactText: redactText,
    urgentKind: urgentKind,
    sessionId: sessionId,
    fetchJSON: fetchJSON,
    chatStream: chatStream,
  };
})();
