/* 巴公房子住客助手 · 前台工作台
   员工界面全中文。数据来自前台接口（CONTRACT.md 第 5 节）：登录拿 token，每 3 秒拉一次 /api/ops/state。
   草稿和内部备注只存在本页内存里，不发给住客、不发给服务端。 */
(function () {
  'use strict';

  /* ---------- 界面文字 ---------- */
  var TEXT = {
    demo: '演示版',
    themeToNight: '切换到夜间版', themeToDay: '切换到日间版',
    loginHint: '登录后查看住客转接的服务请求。',
    idLabel: '员工编号', idPlaceholder: '例如 A001', idEmpty: '请输入员工编号',
    pwdLabel: '密码', pwdEmpty: '请输入密码',
    loginProto: '账号由管理员开通，不能自行注册。连续输错 5 次，锁定 10 分钟。',
    loginBtn: '登录工作台', loginBusy: '正在登录…',
    badCred: function (left) {
      return left > 0 ? '员工编号或密码不对，还可以再试 ' + left + ' 次' : '员工编号或密码不对';
    },
    locked: function (sec) { return '连续输错 5 次，这个工号已锁定，请 ' + Math.max(1, Math.ceil(sec / 60)) + ' 分钟后再试'; },
    loginNet: '连不上服务器，请检查网络后再试',
    loginFail: '登录没有成功，请稍后再试',
    loginBusyServer: '尝试太频繁，请过几分钟再试',
    expired: '登录已失效，请重新登录',
    tabOpen: '待处理', tabClosed: '已结束',
    emptyOpen: '暂时没有待处理的服务', emptyClosed: '还没有已结束的服务', loading: '正在载入服务队列…',
    closeBtn: '结束服务', closedBtn: '已结束', closing: '正在结束…', noRoom: '未填房号',
    room: function (r) { return r + ' 房'; },
    noSummary: '住客请求前台协助。', noteLabel: '住客补充：',
    alertText: '加急转接 · 住客端已显示紧急联系电话，请优先确认住客位置。',
    whoGuest: '住客', whoBot: '住客助手', whoStaff: function (no) { return no ? '前台 ' + no : '前台'; },
    transLabel: '译', guestSaw: 'EN',
    sysClosed: '本次服务已结束', sysOpened: '已转接至前台',
    quickLabel: '快捷回复', closedNote: '本次服务已结束，可在服务详情中查看记录。',
    toastSent: '回复已发送', toastClosed: '服务已移至「已结束」',
    translating: '正在翻译…', transFail: '译文暂时出不来，发送时会自动翻译',
    sendFail: '回复没有发出去，请再试一次', closeFail: '没能结束服务，请再试一次',
    netFail: '网络连接中断，正在重试…', back: '连接已恢复',
    newBanner: function (o) { return '新转接 · ' + (o.room ? o.room + ' 房' : '未填房号') + ' · ' + shortSummary(o); },
    newUrgentBanner: function (o) { return '加急 · ' + (o.room ? o.room + ' 房' : '未填房号') + ' · ' + shortSummary(o); },
  };

  var QUICK = [
    { zh: '马上安排师傅上门', en: "We'll send someone up right away." },
    { zh: '请稍等几分钟', en: 'Please give us a few minutes.' },
    { zh: '已为您办理', en: "That's been taken care of for you." },
    { zh: '请告知您的位置', en: 'Could you tell us your exact location?' },
    { zh: '已收到您的消息', en: 'We have received your message.' },
    { zh: '我来为您确认房态', en: "I'll check availability for you." },
    { zh: '请问还需要其他帮助吗？', en: 'Is there anything else we can help with?' },
    { zh: '好的', en: 'Of course.' }, { zh: '谢谢', en: 'Thank you.' },
  ];

  var KIND = { medical: '急救', fire: '火情', danger: '人身安全' };
  var TOKEN_KEY = 'bagong-desk-token', STAFF_KEY = 'bagong-desk-staff';
  var POLL_MS = 3000, TRANSLATE_MS = 600;
  var MOBILE = window.matchMedia('(width < 760px)');

  /* ---------- 状态 ---------- */
  var state = {
    orders: [],      // 由服务端单子换算来的本地单，见 toOrder()
    loaded: false,   // 第一次拉到 state 之前不提示「新转接」
    priority: false,
    tab: 'open',
    selected: null,
    staff: '',       // 已登录的员工编号
    token: '',
  };
  var local = {};    // id → { draft, memo, unread, flash, msgCount, urgent }：只在本页内存里
  var trans = { text: '', en: '', pending: '', busy: false, failed: false, timer: 0, seq: 0 };
  // 能用 plaintext-only 就用（粘贴时不带格式），旧浏览器退回 true
  var EDITABLE = (function () {
    try { var d = document.createElement('div'); d.contentEditable = 'plaintext-only'; return d.contentEditable === 'plaintext-only' ? 'plaintext-only' : 'true'; }
    catch (e) { return 'true'; } // 不认 plaintext-only 的浏览器赋值会报错
  })();

  var el = {};
  var bannerTimer = 0, toastTimer = 0, pollTimer = 0, polling = false, netDown = false;
  var sending = false, closing = false, loggingIn = false;

  /* ---------- 工具 ---------- */
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var COMPACT = window.matchMedia('(width < 1160px)');
  var chinaTime = new Intl.DateTimeFormat('en-GB', {hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'});
  var chinaDate = new Intl.DateTimeFormat('zh-CN', {month:'long',day:'numeric',weekday:'long',timeZone:'Asia/Shanghai'});

  function hhmm(ts) { return ts ? chinaTime.format(ts) : ''; }
  /* 时间既可能是毫秒数，也可能是 ISO 字符串 */
  function ms(v) {
    if (typeof v === 'number') return v;
    var t = Date.parse(v);
    return isNaN(t) ? 0 : t;
  }

  function clock() {
    el.localTime.textContent = hhmm(Date.now());
    el.date.textContent = chinaDate.format(Date.now()).replace('星期','  星期');
  }

  function icon(key) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#i-' + key);
    svg.setAttribute('aria-hidden', 'true');
    svg.append(use);
    return svg;
  }

  /* ---------- 接口 ---------- */
  function api(method, path, body) {
    var headers = { 'Content-Type': 'application/json' };
    if (state.token) headers.Authorization = 'Bearer ' + state.token;
    return fetch(path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (res.status === 401 && path !== '/api/ops/login') {
            expire();
            var err = new Error('unauthorized');
            err.status = 401;
            err.handled = true;
            throw err;
          }
          if (!res.ok) {
            var e = new Error(data && data.error || ('http ' + res.status));
            e.status = res.status;
            e.data = data;
            throw e;
          }
          return data;
        });
      });
  }

  /* 服务端单子 → 本地单。草稿、备注、未读等只在 local 里 */
  function toOrder(e) {
    var at = ms(e.createdAt) || Date.now();
    var log = (e.messages || []).map(function (m) {
      var who = m.who === 'system' ? 'sys' : (m.who === 'bot' || m.who === 'staff') ? m.who : 'guest';
      return {
        who: who, staff: m.staffId || '', auto: m.auto || '',
        text: m.text || '', textZh: m.textZh || m.text || '', textEn: m.textEn || '',
        at: ms(m.at) || at,
      };
    });
    var closed = e.status === 'closed';
    var closedAt = 0;
    if (closed) {
      var lastSys = log.filter(function (m) { return m.who === 'sys'; }).at(-1);
      closedAt = ms(e.updatedAt) || (lastSys && lastSys.at) || Date.now();
    }
    // 服务端没给对应的系统消息时，本页补「已转接至前台」「本次服务已结束」两条分隔线。
    // 开单时复制进来的对话 at 都等于开单时间，所以分隔线放在第一条晚于开单时间的消息前面。
    var sysHas = function (re) { return log.some(function (m) { return m.who === 'sys' && re.test(m.textZh || m.text); }); };
    if (!sysHas(/转接|转前台|转人工/)) {
      var i = log.findIndex(function (m) { return m.at > at; });
      log.splice(i < 0 ? log.length : i, 0, { who: 'sys', text: TEXT.sysOpened, at: at });
    }
    if (closed && !sysHas(/结束/)) log.push({ who: 'sys', text: TEXT.sysClosed, at: closedAt });
    var id = String(e.id);
    var mine = local[id] || (local[id] = { draft: '', memo: '', unread: false, flash: false, msgCount: -1, urgent: !!e.urgent });
    return {
      id: id, urgent: !!e.urgent, kind: e.kind || '',
      lang: e.lang === 'en' ? 'en' : 'zh',
      room: e.room || '', note: e.note || '', summaryZh: e.summaryZh || '',
      at: at, raw: e.status,
      status: closed ? 'closed' : 'open', closedAt: closedAt,
      log: log, local: mine,
    };
  }

  function service(o) {
    if (o.urgent) return ['aid', KIND[o.kind] ? '紧急求助（' + KIND[o.kind] + '）' : '紧急求助'];
    if (/空调|噪音|噪声|吵/.test(o.summaryZh)) return ['air', '空调检修'];
    if (/退房/.test(o.summaryZh)) return ['clock', '延迟退房'];
    return ['bell', '住客咨询'];
  }

  /* 列表和提示条里已经写了「加急 / 紧急求助」，摘要开头的「加急（急救）：」就不再重复 */
  function shortSummary(o) {
    var s = o.summaryZh || o.note || TEXT.noSummary;
    return o.urgent ? s.replace(/^加急（[^）]*）[：:]\s*/, '') || s : s;
  }

  function firstReply(o) { return o.log.find(m => m.who === 'staff' && !m.auto); }
  function awaiting(o) {
    const last = o.log.filter(m => m.who === 'guest' || m.who === 'staff' && !m.auto).at(-1);
    return o.status === 'open' && (!last || last.who === 'guest');
  }
  function statusLabel(o) {
    return o.status === 'closed' ? '已结束' : awaiting(o) ? '待回复' : '跟进中';
  }
  function waitText(o) {
    if (o.status === 'closed') return hhmm(o.closedAt);
    if (!awaiting(o)) return '跟进中';
    // 按住客最后一条消息算，系统自动发的接入语、分隔线不算（不然一接入就变「刚刚」）
    const lastGuest = o.log.filter(m => m.who === 'guest').at(-1);
    const min = Math.floor((Date.now() - Math.max(o.at, lastGuest?.at || 0)) / 60000);
    return min < 1 ? '刚刚' : min < 60 ? min + ' 分钟' : Math.floor(min/60) + ' 小时';
  }

  function find(id) {
    for (var i = 0; i < state.orders.length; i++) if (state.orders[i].id === id) return state.orders[i];
    return null;
  }

  function sorted(status) {
    return state.orders
      .filter(function (o) { return o.status === status; })
      .sort(function (a, b) {
        if (status === 'open' && a.urgent !== b.urgent) return a.urgent ? -1 : 1; // 加急排最前
        return status === 'open' ? b.at - a.at : b.closedAt - a.closedAt;
      });
  }

  function quickEn(zh) {
    var t = zh.trim();
    for (var i = 0; i < QUICK.length; i++) if (QUICK[i].zh === t) return QUICK[i].en;
    return '';
  }

  function visibleOrders() {
    const term = el.search.value.trim().toLowerCase();
    return sorted(state.tab).filter(o => {
      if (state.priority && !o.urgent) return false;
      return !term || [o.room || TEXT.noRoom, o.summaryZh, o.note, service(o)[1],
        ...o.log.map(m => [m.text, m.textZh, m.textEn].join(' '))].join(' ').toLowerCase().includes(term);
    });
  }

  function renderList() {
    const items = visibleOrders();
    el.list.replaceChildren();
    items.forEach(o => {
      const li = h('li');
      const b = h('button', 'item');
      const kind = service(o);
      b.type = 'button';
      b.dataset.id = o.id;
      if (o.urgent && o.status === 'open') b.classList.add('is-urgent');
      if (o.id === state.selected) { b.classList.add('is-active'); b.setAttribute('aria-current', 'true'); }
      if (o.local.flash) { b.classList.add('is-flash'); o.local.flash = false; }
      const sym = h('span', 'symbol');
      sym.append(icon(kind[0]));
      const row = h('span', 'item-row');
      row.append(h('span', 'item-room', o.room ? TEXT.room(o.room) : TEXT.noRoom),
        h('span', 'tag tag--lang', o.lang === 'en' ? 'EN' : '中'));
      if (o.local.unread) row.append(h('span','dot'));
      row.append(h('span','item-wait',waitText(o)));
      const sub = h('span','item-sum');
      if (o.local.draft && o.id !== state.selected) sub.append(h('span','draft','[草稿] '));
      sub.append(document.createTextNode(kind[1] + ' · ' + shortSummary(o)));
      sub.title = sub.textContent;
      b.append(sym, row, sub);
      li.append(b);
      el.list.append(li);
    });
    el.listEmpty.hidden = items.length > 0;
    el.listEmpty.textContent = !state.loaded ? TEXT.loading :
      el.search.value.trim() || state.priority ? '没有符合条件的服务' :
      state.tab === 'open' ? TEXT.emptyOpen : TEXT.emptyClosed;
    el.countOpen.textContent = sorted('open').length;
    el.countClosed.textContent = sorted('closed').length;
    el.urgentCount.textContent = sorted('open').filter(o => o.urgent).length;
    el.priority.setAttribute('aria-pressed',state.priority);
    el.priority.title = state.priority ? '显示全部' : '只看加急';
    document.querySelectorAll('.tab-btn').forEach(t => {
      const on = t.dataset.tab === state.tab;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on);
    });
  }

  function updateSelection() {
    const items = visibleOrders();
    if (!items.some(o => o.id === state.selected)) {
      state.selected = items[0]?.id || null;
      if (items[0] && !MOBILE.matches) items[0].local.unread = false;
      el.reply.value = items[0]?.local.draft || '';
      el.sendErr.hidden = true;
      // 电脑版自动选中的单也算点开，和 select() 一样发接入语
      if (items[0] && !MOBILE.matches) { render(); join(items[0]); return; }
    }
    render();
  }

  function showDetails(o) {
    el.railEmpty.hidden = !!o;
    el.details.hidden = !o;
    if (!o) return;
    el.type.textContent = service(o)[1];
    el.language.textContent = o.lang === 'en' ? '英语 · EN' : '中文 · ZH';
    const reply = firstReply(o);
    el.handler.textContent = reply?.staff || (o.status === 'open' ? state.staff : '—');
    el.ticket.textContent = 'BG-' + String(o.id).toUpperCase();
    el.timeline.replaceChildren();
    const steps = [
      [o.urgent ? '收到加急转接' : '收到住客转接', o.at],
      [reply ? '首次回复' : o.closedAt ? '未回复' : '待前台回复', reply?.at],
      ['结束服务',o.closedAt]
    ];
    steps.forEach(([label, time], i) => {
      const current = !o.closedAt && i === (reply ? 2 : 1);
      const row = h('li', time ? 'done' : current ? 'current' : 'pending');
      row.append(h('span',null,label),h('time',null,time ? hhmm(time) : ''));
      el.timeline.append(row);
    });
    if (el.memo.value !== o.local.memo && document.activeElement !== el.memo) el.memo.value = o.local.memo;
    el.saveStatus.textContent = o.local.memo ? '本页已保存' : '仅前台可见';
  }

  function positionDetails() {
    if (el.drawer.open) el.drawer.close();
    (COMPACT.matches ? el.drawer : el.rail).prepend(el.details);
  }

  function shortcuts(o) {
    const indices = o.urgent ? [3,4] : service(o)[0] === 'clock' ? [5,1,2] : [0,1,2];
    const key = indices.join();
    if (el.quick.dataset.key === key) return;
    el.quick.dataset.key = key;
    el.quick.querySelectorAll('button').forEach(b => b.remove());
    indices.forEach(i => {
      const b = h('button','chip',QUICK[i].zh);
      b.type = 'button';
      b.addEventListener('click', () => {
        el.reply.value = QUICK[i].zh;
        el.sendErr.hidden = true;
        updatePreview();
        el.reply.focus();
      });
      el.quick.append(b);
    });
  }

  function logItem(o, m) {
    var li = h('li', 'msg msg--' + m.who);
    if (m.who === 'sys') {
      li.textContent = (m.textZh || m.text) + ' · ' + hhmm(m.at);
      return li;
    }
    var avatar = h('div','avatar');
    if (m.who === 'bot') {
      const badge = h('img');
      badge.alt = '';
      badge.src = 'assets/mark.svg';
      avatar.append(badge);
    } else avatar.append(icon(m.who === 'staff' ? 'bell' : 'user'));
    li.append(avatar);
    var who = h('div', 'who');
    who.appendChild(h('span', null, m.who === 'guest' ? TEXT.whoGuest : m.who === 'bot' ? TEXT.whoBot : TEXT.whoStaff(m.staff)));
    if (m.auto) who.appendChild(h('span', 'auto-tag', '系统自动发送'));
    who.appendChild(h('span', 'when', hhmm(m.at)));
    li.appendChild(who);
    var bubble = h('div', 'bubble');
    if (m.who === 'staff') {
      bubble.appendChild(h('p', null, m.textZh));
      if (o.lang === 'en' && m.textEn && m.textEn !== m.textZh) {
        var saw = h('p', 'trans');
        saw.appendChild(h('span', 'trans-label', TEXT.guestSaw));
        var en = h('span', null, m.textEn);
        en.lang = 'en';
        saw.appendChild(en);
        bubble.appendChild(saw);
      }
    } else {
      var orig = h('p', null, m.text);
      if (o.lang === 'en') orig.lang = 'en';
      bubble.appendChild(orig);
      if (m.textZh && m.textZh !== m.text) {
        var tr = h('p', 'trans');
        tr.appendChild(h('span', 'trans-label', TEXT.transLabel));
        tr.appendChild(h('span', null, m.textZh));
        bubble.appendChild(tr);
      }
    }
    li.appendChild(bubble);
    return li;
  }

  function renderConvo() {
    const o = find(state.selected);
    el.paneEmpty.hidden = !!o;
    el.convo.hidden = !o;
    showDetails(o);
    if (!o) {
      el.emptyLabel.textContent = el.listEmpty.textContent;
      return;
    }
    const closed = o.status === 'closed';
    const line = h('div','meta-row');
    const label = h('span','state ' + (closed ? 'ended' : awaiting(o) ? 'waiting' : 'working'),statusLabel(o));
    line.append(h('strong','meta-room',o.room ? TEXT.room(o.room) : TEXT.noRoom),
      h('span','tag tag--lang',o.lang === 'en' ? 'EN' : '中'), label);
    el.convoMeta.replaceChildren(line, h('div','meta-sub', service(o)[1] + ' · ' + (o.lang === 'en' ? '英语会话' : '中文会话')));
    el.alertBar.hidden = !(o.urgent && !closed);
    el.alertBar.textContent = TEXT.alertText;
    el.summaryText.textContent = o.summaryZh || TEXT.noSummary;
    el.noteText.hidden = !o.note;
    el.noteText.textContent = o.note ? TEXT.noteLabel + o.note : '';
    const switched = el.convo.dataset.id !== o.id;
    el.convo.dataset.id = o.id;
    if (switched && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      [el.scroll, el.details].forEach(node => node.animate?.(
        [{opacity:.25, transform:'translateY(6px)'}, {opacity:1,transform:'translateY(0)'}],
        {duration:280, easing:'cubic-bezier(.21,.72,.2,1)'}));
    }
    // 译文、摘要会在开单后几秒补上，所以按内容比对，不只比条数
    const key = o.id + ':' + o.lang + ':' + JSON.stringify(o.log);
    const fresh = el.log.dataset.key !== key;
    if (fresh) {
      // 切单时回到开头或底部；同一单只追加了新消息时，看的人停在底部就跟到底
      const atBottom = el.scroll.scrollHeight - el.scroll.scrollTop - el.scroll.clientHeight < 40;
      el.log.dataset.key = key;
      el.log.replaceChildren(...o.log.map(m => logItem(o,m)));
      if (switched) el.scroll.scrollTop = o.log.length <= 4 ? 0 : el.scroll.scrollHeight;
      else if (atBottom) el.scroll.scrollTop = el.scroll.scrollHeight;
    }
    el.composer.hidden = closed;
    el.closedNote.hidden = !closed;
    el.closeBtn.disabled = closed || closing;
    el.closeLabel.textContent = closed ? TEXT.closedBtn : closing ? TEXT.closing : TEXT.closeBtn;
    if (!closed) {
      shortcuts(o);
      updatePreview();
    }
  }

  function fitDraft() {
    if (!el.reply.getClientRects().length) return;
    // CSS 限定最大高度，窗口宽度变化或缩放时重新测量换行。
    el.reply.style.height = 'auto';
    el.reply.style.height = el.reply.scrollHeight + 'px';
  }

  /* 自由输入的中文：停 600 ms 后请服务端翻一版，给前台预览住客会看到什么 */
  function requestTranslate(text, delay) {
    clearTimeout(trans.timer);
    var mySeq = ++trans.seq;
    trans.timer = setTimeout(function () {
      // 请求真正发出去以后，「译成英文」才变灰
      trans.inflight = text;
      if (el.reply.value.trim() === text) el.trNow.disabled = true;
      api('POST', '/api/ops/translate', { textZh: text }).then(function (d) {
        if (trans.inflight === text) trans.inflight = '';
        if (mySeq !== trans.seq) return;
        trans.text = text;
        trans.en = d && typeof d.textEn === 'string' ? d.textEn.trim() : '';
        trans.failed = !trans.en;
        trans.pending = '';
        updatePreview();
      }).catch(function (err) {
        if (trans.inflight === text) trans.inflight = '';
        if (mySeq !== trans.seq || err.handled) return;
        trans.text = text;
        trans.en = '';
        trans.failed = true;
        trans.pending = '';
        updatePreview();
      });
    }, delay == null ? TRANSLATE_MS : delay);
  }

  function updatePreview() {
    const o = find(state.selected);
    if (!o || o.status === 'closed') return;
    o.local.draft = el.reply.value;
    const v = o.local.draft.trim();
    const english = o.lang === 'en';
    let shown = '', muted = false;
    const edit = o.local.enEdit && o.local.enEdit.zh === v ? o.local.enEdit.en : '';
    if (english && v && edit) {
      shown = edit;
    } else if (english && v) {
      const quick = quickEn(v);
      if (quick) {
        shown = quick;
        clearTimeout(trans.timer);
        trans.seq++;
        trans.pending = '';
      } else if (trans.text === v && (trans.en || trans.failed)) {
        shown = trans.en || TEXT.transFail;
        muted = !trans.en;
      } else {
        shown = TEXT.translating;
        muted = true;
        if (trans.pending !== v) { trans.pending = v; requestTranslate(v); }
      }
    } else {
      clearTimeout(trans.timer);
      trans.seq++;
      trans.pending = '';
    }
    el.reply.placeholder = english ? '选择快捷回复或输入中文，系统自动翻成英文…' : '输入回复内容…';
    el.preview.hidden = !shown;
    // 译文可以直接改：正在改的时候不覆盖，免得光标跳
    if (document.activeElement !== el.previewText) el.previewText.textContent = shown;
    el.previewText.contentEditable = english && shown && !muted ? EDITABLE : 'false';
    el.previewText.title = english && shown && !muted ? '可以直接修改英文，发出去的就是这句' : '';
    el.trNow.hidden = !(english && v && !edit && !quickEn(v) && !(trans.text === v && trans.en));
    el.trNow.disabled = trans.inflight === v;
    el.previewText.lang = muted ? 'zh-CN' : 'en';
    el.preview.classList.toggle('is-pending', muted);
    el.modeLabel.textContent = english ? '中文  →  英文' : '中文回复';
    el.sendBtn.disabled = !v || sending;
    el.quick.querySelectorAll('.chip').forEach(b => b.classList.toggle('filled', b.textContent === v));
    fitDraft();
  }

  function render() {
    renderList();
    renderConvo();
  }

  function select(id, opts) {
    const o = find(id);
    if (!o) return;
    if (state.selected !== id) el.sendErr.hidden = true;
    state.selected = id;
    o.local.unread = false;
    if (el.banner.dataset.id === id) el.banner.hidden = true;
    state.tab = o.status;
    el.reply.value = o.local.draft;
    el.work.dataset.view = 'chat';
    render();
    join(o);
    if (opts?.focus && !MOBILE.matches && o.status === 'open') el.reply.focus();
  }

  /* 点开一张进行中的单：让服务端给住客发接入语（每单只发一次，服务端也会去重）。
     前台已经回过话（含自动消息）就不发，免得接入语排在前台回复后面 */
  function join(o) {
    if (o.status !== 'open' || o.local.joined || o.log.some(m => m.who === 'staff')) return;
    o.local.joined = true;
    api('POST', '/api/ops/escalations/' + encodeURIComponent(o.id) + '/join').then(function (e) {
      applyOne(e);
      if (state.selected === o.id) render();
    }).catch(function () { o.local.joined = false; });
  }

  /* 用服务端返回的一张单替换本地这一张 */
  function applyOne(e) {
    if (!e || e.id == null) return;
    var o = toOrder(e);
    o.local.msgCount = (e.messages || []).length;
    o.local.urgent = o.urgent;
    var i = state.orders.findIndex(x => x.id === o.id);
    if (i < 0) state.orders.push(o); else state.orders[i] = o;
  }

  function sendReply() {
    const o = find(state.selected);
    const zh = el.reply.value.trim();
    if (!o || !zh || o.status !== 'open' || sending) return;
    const body = { textZh: zh };
    if (o.lang === 'en') {
      const edit = o.local.enEdit && o.local.enEdit.zh === zh ? o.local.enEdit.en.trim() : '';
      const en = edit || quickEn(zh) || (trans.text === zh ? trans.en : '');
      if (en) body.textEn = en;           // 没有现成译文就让服务端翻
    }
    sending = true;
    el.sendErr.hidden = true;
    el.sendBtn.disabled = true;
    api('POST', '/api/ops/escalations/' + encodeURIComponent(o.id) + '/reply', body).then(function (e) {
      sending = false;
      applyOne(e);
      var cur = find(o.id);
      if (cur) { cur.local.draft = ''; cur.local.enEdit = null; }
      if (state.selected === o.id) el.reply.value = '';
      render();
      toast(TEXT.toastSent);
    }).catch(function (err) {
      sending = false;
      if (err.handled) return;
      el.sendErr.textContent = TEXT.sendFail;
      el.sendErr.hidden = false;
      updatePreview();
    });
  }

  function resetFilters() {
    state.priority = false;
    el.search.value = '';
  }

  function closeOrder() {
    const o = find(state.selected);
    if (!o || o.status !== 'open' || closing) return;
    closing = true;
    el.sendErr.hidden = true;
    renderConvo();
    api('POST', '/api/ops/escalations/' + encodeURIComponent(o.id) + '/close').then(function (e) {
      closing = false;
      applyOne(e);
      var cur = find(o.id);
      if (cur) cur.local.draft = '';
      if (state.selected === o.id) {
        el.reply.value = '';
        state.tab = 'closed';
      }
      resetFilters();
      render();
      toast(TEXT.toastClosed);
    }).catch(function (err) {
      closing = false;
      if (err.handled) return;
      renderConvo();
      el.sendErr.textContent = TEXT.closeFail;
      el.sendErr.hidden = false;
    });
  }

  function showBanner(o) {
    el.banner.textContent = o.urgent ? TEXT.newUrgentBanner(o) : TEXT.newBanner(o);
    el.banner.dataset.id = o.id;
    el.banner.classList.toggle('is-urgent', o.urgent);
    el.banner.hidden = false;
    if (MOBILE.matches && el.work.dataset.view === 'chat' && o.id !== state.selected) toast(el.banner.textContent);
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { el.banner.hidden = true; }, 8000);
  }

  function toast(text) {
    el.toast.textContent = text;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.hidden = true; }, 2200);
  }

  /* ---------- 拉队列 ---------- */
  var lastSig = '';
  function applyState(data) {
    var list = Array.isArray(data && data.escalations) ? data.escalations : [];
    var sig = JSON.stringify(list);
    var first = !state.loaded;
    state.loaded = true;
    if (sig === lastSig && !first) return;
    lastSig = sig;
    var fresh = [], upgraded = [];
    state.orders = list.map(function (e) {
      var known = local[String(e.id)] && local[String(e.id)].msgCount >= 0;
      var o = toOrder(e);
      var count = (e.messages || []).length;
      if (!first && !known) { fresh.push(o); o.local.flash = true; }
      else if (!first) {
        if (o.urgent && !o.local.urgent) { upgraded.push(o); o.local.flash = true; }
        if (count > o.local.msgCount && (o.id !== state.selected || MOBILE.matches && el.work.dataset.view !== 'chat')) {
          if ((e.messages || []).slice(o.local.msgCount).some(m => m.who === 'guest')) o.local.unread = true;
        }
      }
      o.local.msgCount = count;
      o.local.urgent = o.urgent;
      return o;
    });
    if (first) {
      if (!MOBILE.matches) {
        var top = sorted('open')[0] || sorted('closed')[0];
        if (top) { select(top.id); return; }
      }
      render();
      return;
    }
    // 选中的单不见了（服务端清掉）就交给 updateSelection 换一张
    if (state.selected && !find(state.selected)) state.selected = null;
    var notify = fresh.concat(upgraded).sort((a, b) => (b.urgent - a.urgent) || (b.at - a.at))[0];
    if (notify) {
      // 电脑版且回复框是空的：直接打开新单；否则只在列表里提示，不打断正在写的回复
      var draft = el.reply.value.trim();
      if (fresh.indexOf(notify) >= 0 && !MOBILE.matches && !draft && !el.drawer.open &&
          el.memo !== document.activeElement && !el.search.value && !state.priority) {
        select(notify.id);
      } else {
        if (notify.id !== state.selected || MOBILE.matches && el.work.dataset.view !== 'chat') notify.local.unread = true;
        if (state.selected || MOBILE.matches) render(); else updateSelection();
      }
      showBanner(notify);
      return;
    }
    if (state.selected || MOBILE.matches) render(); else updateSelection();
  }

  function poll() {
    clearTimeout(pollTimer);
    if (!state.token) return;
    if (document.hidden || polling) { pollTimer = setTimeout(poll, POLL_MS); return; }
    polling = true;
    var token = state.token;
    api('GET', '/api/ops/state').then(function (d) {
      polling = false;
      if (state.token !== token) return;
      if (netDown) { netDown = false; toast(TEXT.back); }
      if (d && d.staffId && d.staffId !== state.staff) setStaff(d.staffId);
      applyState(d);
      pollTimer = setTimeout(poll, POLL_MS);
    }).catch(function (err) {
      polling = false;
      if (err.handled || state.token !== token) return;
      if (!netDown) { netDown = true; toast(TEXT.netFail); }
      pollTimer = setTimeout(poll, POLL_MS);
    });
  }

  /* ---------- 主题按钮 ---------- */
  function syncThemeBtn() {
    var night = window.BagongTheme && BagongTheme.get().theme === 'night';
    el.themeBtn.setAttribute('aria-label', night ? TEXT.themeToDay : TEXT.themeToNight);
    el.themeBtn.title = el.themeBtn.getAttribute('aria-label');
  }

  /* ---------- 登录 ---------- */
  function setStaff(no) {
    state.staff = no;
    el.staffNoText.textContent = no;
    try { sessionStorage.setItem(STAFF_KEY, no); } catch (e) {}
  }

  function enterWork(token, no) {
    state.token = token;
    try { sessionStorage.setItem(TOKEN_KEY, token); } catch (e) {}
    setStaff(no);
    state.loaded = false;
    lastSig = '';
    state.orders = [];
    state.selected = null;
    state.tab = 'open';
    el.staffBox.hidden = false;
    el.login.hidden = true;
    el.work.hidden = false;
    el.work.dataset.view = 'list';
    render();
    poll();
  }

  /* 哪一项没填就在那一项下面提示，焦点落到第一个没填的框 */
  function setErr(input, err, on, text) {
    if (text) err.textContent = text;
    err.hidden = !on;
    if (on) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function loginBusy(on) {
    loggingIn = on;
    el.loginBtn.disabled = on;
    el.loginBtn.textContent = on ? TEXT.loginBusy : TEXT.loginBtn;
  }

  function submitLogin() {
    if (loggingIn) return;
    var no = el.staffNo.value.trim().toUpperCase();
    var pwd = el.pwd.value;
    var noEmpty = no.length === 0;
    var pwdEmpty = pwd.length === 0;
    setErr(el.staffNo, el.staffNoErr, noEmpty, TEXT.idEmpty);
    setErr(el.pwd, el.pwdErr, pwdEmpty, TEXT.pwdEmpty);
    if (noEmpty) { el.staffNo.focus(); return; }
    if (pwdEmpty) { el.pwd.focus(); return; }
    loginBusy(true);
    api('POST', '/api/ops/login', { staffId: no, password: pwd }).then(function (d) {
      loginBusy(false);
      if (!d || !d.token) { setErr(el.pwd, el.pwdErr, true, TEXT.loginFail); return; }
      el.pwd.value = '';
      enterWork(d.token, d.staffId || no);
    }).catch(function (err) {
      loginBusy(false);
      var d = err.data || {};
      var msg = err.status === 423 || d.error === 'locked' ? TEXT.locked(Number(d.retryAfterSec) || 600) :
        err.status === 401 ? (d.left === 0 ? TEXT.locked(600) : TEXT.badCred(Number(d.left))) :
        err.status === 429 ? TEXT.loginBusyServer : err.status ? TEXT.loginFail : TEXT.loginNet;
      setErr(el.pwd, el.pwdErr, true, msg);
      el.pwd.select();
      el.pwd.focus();
    });
  }

  /* 回到登录页。reason 有值时在密码下面说明原因 */
  function toLogin(reason) {
    clearTimeout(pollTimer);
    clearTimeout(trans.timer);
    trans.seq++;
    trans.pending = trans.text = trans.en = '';
    state.token = '';
    state.staff = '';
    try { sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(STAFF_KEY); } catch (e) {}
    Object.keys(local).forEach(id => { local[id].draft = ''; local[id].msgCount = -1; local[id].unread = false; });
    state.orders = [];
    state.loaded = false;
    state.selected = null;
    state.tab = 'open';
    lastSig = '';
    netDown = false;
    sending = closing = false;
    resetFilters();
    if (el.drawer.open) el.drawer.close();
    el.staffBox.hidden = true;
    el.work.hidden = true;
    el.login.hidden = false;
    el.banner.hidden = true;
    el.toast.hidden = true;
    el.sendErr.hidden = true;
    el.reply.value = '';
    el.pwd.value = '';
    setErr(el.staffNo, el.staffNoErr, false, TEXT.idEmpty);
    setErr(el.pwd, el.pwdErr, !!reason, reason || TEXT.pwdEmpty);
  }

  function expire() {
    if (!state.token) return;
    toLogin(TEXT.expired);
    el.pwd.focus();
  }

  function logout() {
    var token = state.token;
    if (token) {
      fetch('/api/ops/logout', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: '{}' })
        .catch(function () {});
    }
    toLogin('');
    el.staffNo.value = '';
    el.staffNo.focus();
  }

  function init() {
    document.querySelectorAll('[id]').forEach(n => { el[n.id] = n; });

    document.querySelectorAll('[data-t]').forEach(function (n) {
      var v = TEXT[n.getAttribute('data-t')];
      if (typeof v === 'string') n.textContent = v;
    });
    el.staffNo.placeholder = TEXT.idPlaceholder;
    el.quick.setAttribute('aria-label', TEXT.quickLabel);

    positionDetails();
    COMPACT.addEventListener('change',positionDetails);
    let frame = 0;
    window.addEventListener('resize', () => {
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        fitDraft();
      });
    });
    MOBILE.addEventListener('change', () => {
      if (!MOBILE.matches) {
        if (state.selected) render();
        else updateSelection();
      } else if (!state.selected) el.work.dataset.view = 'list';
    });
    el.more.addEventListener('click', () => el.drawer.showModal());
    el.dismiss.addEventListener('click', () => el.drawer.close());
    el.drawer.addEventListener('click', e => {
      if (e.target === el.drawer && e.clientX < el.drawer.getBoundingClientRect().left) el.drawer.close();
    });
    el.memo.addEventListener('input', () => {
      const o = find(state.selected);
      if (o) {
        o.local.memo = el.memo.value;
        el.saveStatus.textContent = o.local.memo ? '本页已保存' : '仅前台可见';
      }
    });
    el.priority.addEventListener('click', () => {
      state.tab = 'open';
      state.priority = !state.priority;
      updateSelection();
    });
    el.search.addEventListener('input',updateSelection);
    clock();
    setInterval(clock,10000);

    /* 事件 */
    el.loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      submitLogin();
    });
    el.staffNo.addEventListener('input', function () { if (el.staffNo.value.trim()) setErr(el.staffNo, el.staffNoErr, false); });
    el.pwd.addEventListener('input', function () { if (el.pwd.value) setErr(el.pwd, el.pwdErr, false); });
    el.logoutBtn.addEventListener('click', logout);
    el.list.addEventListener('click', function (e) {
      var b = e.target.closest('.item');
      if (b) select(b.dataset.id, { focus: true });
    });
    document.querySelectorAll('.tab-btn').forEach(function (t) {
      t.addEventListener('click', function () { state.tab = t.dataset.tab; resetFilters(); updateSelection(); });
    });
    el.banner.addEventListener('click', function () {
      el.banner.hidden = true;
      resetFilters();
      select(el.banner.dataset.id, { focus: true });
    });
    el.backBtn.addEventListener('click', function () {
      el.work.dataset.view = 'list';
      renderList();
      var cur = el.list.querySelector('.is-active');
      if (cur) cur.focus();
    });
    el.closeBtn.addEventListener('click', closeOrder);
    el.replyForm.addEventListener('submit', function (e) { e.preventDefault(); sendReply(); });
    el.reply.addEventListener('input', function () { el.sendErr.hidden = true; updatePreview(); });
    // 「译成英文」：不等停顿，马上翻
    el.trNow.addEventListener('click', function () {
      const v = el.reply.value.trim();
      if (!v) return;
      clearTimeout(trans.timer);
      trans.pending = v;
      updatePreview();
      requestTranslate(v, 0);
    });
    // 前台手动改英文译文
    el.previewText.addEventListener('input', function () {
      const o = find(state.selected);
      if (!o) return;
      o.local.enEdit = { zh: el.reply.value.trim(), en: el.previewText.textContent };
    });
    // 英文删空了就作废手改，退回机器译文 / 快捷回复英文并显示出来，发出去的和看到的一致
    el.previewText.addEventListener('blur', function () {
      const o = find(state.selected);
      if (!o || el.previewText.textContent.trim()) return;
      o.local.enEdit = null;
      el.previewText.textContent = '';
      updatePreview();
    });
    el.previewText.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); el.previewText.blur(); }
    });
    el.reply.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendReply(); }
    });
    el.themeBtn.addEventListener('click', function () { BagongTheme.toggle(); });
    document.addEventListener('bagong:theme', syncThemeBtn);
    syncThemeBtn();
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && state.token && !polling) poll();
    });
    setInterval(() => {
      el.list.querySelectorAll('.item').forEach(b => {
        const o = find(b.dataset.id);
        if (o) b.querySelector('.item-wait').textContent = waitText(o);
      });
    },15000);

    /* 同一个标签页刷新后沿用 token；token 失效时第一次拉队列就会回登录页 */
    var token = '', staffNo = '';
    try { token = sessionStorage.getItem(TOKEN_KEY) || ''; staffNo = sessionStorage.getItem(STAFF_KEY) || ''; } catch (e) {}
    if (token) {
      enterWork(token, staffNo);
    } else {
      el.login.hidden = false;
      el.work.hidden = true;
      render();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
