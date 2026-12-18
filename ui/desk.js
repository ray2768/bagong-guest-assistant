/* 巴公房子住客助手 · 前台工作台（UI 原型，不接后端）
   员工界面全中文。界面文字、快捷回复、预置示例单都放在开头，开发时换成真数据。
   与住客页互通：BroadcastChannel('bagong-proto')，字段见 BRIEF 第 3.2 节。 */
(function () {
  'use strict';

  /* ---------- 界面文字 ---------- */
  var TEXT = {
    titleHouse: '巴公房子 · ',
    titleDesk: '前台工作台', // 手机宽度下只显示这一段
    demo: '演示版',
    themeToNight: '切换到夜间版',
    themeToDay: '切换到日间版',
    loginTitle: '前台工作台',
    loginHint: '住客转给前台的请求会在这里出现。',
    idLabel: '员工编号',
    idPlaceholder: '例如 A001',
    idEmpty: '请输入员工编号',
    pwdLabel: '密码',
    pwdEmpty: '请输入密码',
    loginBtn: '登录',
    loginNote: '账号由管理员开通，不能自行注册。',
    loginLock: '连续输错 5 次，锁定 10 分钟。', // 和上一句同一行小字，窄屏时按句换行
    loginProto: '原型：两项随便填都能进。',
    staffLabel: '工号',
    logout: '退出',
    demoStaff: 'A001', // 用 scene 直接打开工作台时，当作这个编号已登录
    queueTitle: '转接单',
    tabOpen: '待处理',
    tabClosed: '已结束',
    emptyOpen: '暂时没有待处理的转接。',
    emptyClosed: '还没有已结束的转接。',
    paneEmpty: '在左边选一单开始处理。',
    back: '返回',
    closeBtn: '结束服务',
    closedBtn: '已结束',
    urgent: '加急',
    noRoom: '未填房号',
    room: function (r) { return r + ' 房'; },
    langZh: '中',
    langEn: 'EN',
    langZhLong: '住客说中文',
    langEnLong: '住客说英文 · 自动翻译',
    waitNow: '刚刚',
    waitMin: function (m) { return '等了 ' + m + ' 分钟'; },
    waitHour: function (h, m) { return '等了 ' + h + ' 小时' + (m ? ' ' + m + ' 分钟' : ''); },
    closedAt: function (t) { return t + ' 已结束'; },
    newBanner: function (o) { return '新转接：' + (o.room ? o.room + ' 房' : '未填房号') + ' · ' + (o.lang === 'en' ? 'EN' : '中') + ' · ' + o.summaryZh; },
    newUrgentBanner: function (o) { return '加急转接：' + (o.room ? o.room + ' 房' : '未填房号') + ' · ' + o.summaryZh; },
    summaryTag: 'AI 摘要',
    summaryNote: '由助手根据对话生成',
    noSummary: '（住客页没有附摘要）',
    noteLabel: '住客补充：',
    alertText: '加急：住客页已显示急救 120、火警 119、报警 110。请马上派人到场。',
    whoGuest: '住客',
    whoBot: '助手',
    whoStaff: function (no) { return '前台 ' + no; },
    transLabel: '译',
    guestSaw: '住客看到：',
    sysClosed: '已结束本次服务，住客页回到助手',
    sysOpened: '转接已送达',
    replyLabel: '回复住客（写中文）',
    replyPlaceholder: '写中文回复…',
    send: '发送',
    quickLabel: '快捷回复',
    previewLabel: '住客将看到：',
    previewPending: '（原型：开发后这里会自动翻成英文）',
    closedNote: '本单已结束。住客再有需要会重新转接。',
    toastSent: '已发给住客',
    toastClosed: '已结束服务，这一单移到「已结束」',
  };

  /* 三个快捷回复：前台写中文，英文住客看到的译文已写好 */
  var QUICK = [
    { zh: '马上安排师傅上门', en: "We'll send someone up right away." },
    { zh: '请稍等几分钟', en: 'Please give us a few minutes.' },
    { zh: '已为您办理', en: "That's been taken care of for you." },
  ];

  /* 预置三单示例。at 为距现在的分钟数 */
  var PRESETS = [
    {
      id: 'P1', urgent: true, lang: 'zh', room: '', note: '', ago: 1,
      summaryZh: '住客说朋友晕倒了，住客页已显示急救电话，需要前台马上到场。',
      transcript: [
        { who: 'guest', text: '我朋友晕倒了！', textZh: '我朋友晕倒了！' },
        { who: 'bot', text: '我已经把情况加急发给前台。请留在他身边，保持电话畅通。', textZh: '我已经把情况加急发给前台。请留在他身边，保持电话畅通。' },
      ],
    },
    {
      id: 'P2', urgent: false, lang: 'en', room: '305', note: '', ago: 4,
      summaryZh: '住客（英文）反映房间空调噪音大，希望有人上门检查。',
      transcript: [
        { who: 'guest', text: 'The air conditioner in my room is really loud. Could someone take a look?', textZh: '我房间的空调声音很大，能派人来看看吗？' },
        { who: 'bot', text: 'Sorry about that. This needs a member of staff — shall I pass it to the front desk?', textZh: '抱歉影响你休息了。这个需要工作人员处理，我帮你转给前台好吗？' },
      ],
    },
    {
      id: 'P3', urgent: false, lang: 'zh', room: '208', note: '想延到 14:00', ago: 9,
      summaryZh: '住客想把退房时间延到 14:00，需要看当天房态后答复。',
      transcript: [
        { who: 'guest', text: '明天能晚点退房吗？想延到下午两点。', textZh: '明天能晚点退房吗？想延到下午两点。' },
        { who: 'bot', text: '退房时间是 12:00 以前，能不能延后要看当天的房态，我帮你转前台问一下。', textZh: '退房时间是 12:00 以前，能不能延后要看当天的房态，我帮你转前台问一下。' },
      ],
    },
  ];

  var SCENES = ['desk-login', 'desk-queue', 'desk-chat'];
  var CHANNEL = 'bagong-proto';
  var MOBILE = window.matchMedia('(max-width: 759px)');

  /* ---------- 状态 ---------- */
  var state = {
    orders: [],      // { id, urgent, lang, room, note, summaryZh, at, status:'open'|'closed', closedAt, unread, fresh, log:[{who,text,textZh,textEn,at}] }
    tab: 'open',
    selected: null,
    staff: '',       // 已登录的员工编号（大写）。只在工作台里显示，不发给住客页
  };

  var $ = function (id) { return document.getElementById(id); };
  var el = {};
  var channel = null;
  var bannerTimer = 0;
  var toastTimer = 0;

  /* ---------- 工具 ---------- */
  function h(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function hhmm(ts) {
    var d = new Date(ts);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function waitText(o) {
    if (o.status === 'closed') return TEXT.closedAt(hhmm(o.closedAt));
    var min = Math.floor((Date.now() - o.at) / 60000);
    if (min < 1) return TEXT.waitNow;
    if (min < 60) return TEXT.waitMin(min);
    return TEXT.waitHour(Math.floor(min / 60), min % 60);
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

  function makeOrder(src, at) {
    return {
      id: src.id,
      urgent: !!src.urgent,
      lang: src.lang === 'en' ? 'en' : 'zh',
      room: src.room || '',
      note: src.note || '',
      summaryZh: src.summaryZh || '',
      at: at,
      status: 'open',
      closedAt: 0,
      unread: false,
      fresh: false,
      log: (src.transcript || []).map(function (m) {
        return { who: m.who === 'bot' ? 'bot' : 'guest', text: m.text || '', textZh: m.textZh || m.text || '', at: at };
      }),
    };
  }

  function quickEn(zh) {
    var t = zh.trim();
    for (var i = 0; i < QUICK.length; i++) if (QUICK[i].zh === t) return QUICK[i].en;
    return TEXT.previewPending;
  }

  function post(msg) {
    if (channel) channel.postMessage(msg);
    // 方便自查和画廊联调：同一页里也抛一个事件
    document.dispatchEvent(new CustomEvent('bagong:sent', { detail: msg }));
  }

  /* ---------- 渲染：列表 ---------- */
  function renderList() {
    var list = el.list;
    list.textContent = '';
    var items = sorted(state.tab);
    items.forEach(function (o) {
      var li = h('li');
      var b = h('button', 'item');
      b.type = 'button';
      b.dataset.id = o.id;
      if (o.urgent && o.status === 'open') b.classList.add('is-urgent');
      if (o.id === state.selected) { b.classList.add('is-active'); b.setAttribute('aria-current', 'true'); }
      if (o.fresh) b.classList.add('is-new');
      if (o.flash) { b.classList.add('is-flash'); o.flash = false; } // 只闪一次

      var row = h('span', 'item-row');
      if (o.urgent && o.status === 'open') row.appendChild(h('span', 'tag tag--urgent', TEXT.urgent));
      row.appendChild(h('span', 'item-room' + (o.room ? '' : ' is-empty'), o.room ? TEXT.room(o.room) : TEXT.noRoom));
      row.appendChild(h('span', 'tag tag--lang', o.lang === 'en' ? TEXT.langEn : TEXT.langZh));
      if (o.unread) row.appendChild(h('span', 'dot', ''));
      row.appendChild(h('span', 'item-wait', waitText(o)));
      b.appendChild(row);
      b.appendChild(h('span', 'item-sum', o.summaryZh || TEXT.noSummary));
      li.appendChild(b);
      list.appendChild(li);
    });
    el.listEmpty.hidden = items.length > 0;
    el.listEmpty.textContent = state.tab === 'open' ? TEXT.emptyOpen : TEXT.emptyClosed;
    el.countOpen.textContent = sorted('open').length;
    el.countClosed.textContent = sorted('closed').length;
    document.querySelectorAll('.tab-btn').forEach(function (t) {
      var on = t.dataset.tab === state.tab;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  /* ---------- 渲染：会话 ---------- */
  function logItem(o, m) {
    var li = h('li', 'msg msg--' + m.who);
    if (m.who === 'sys') {
      li.textContent = m.text + ' · ' + hhmm(m.at);
      return li;
    }
    var who = h('div', 'who');
    who.appendChild(h('span', null, m.who === 'guest' ? TEXT.whoGuest : m.who === 'bot' ? TEXT.whoBot : TEXT.whoStaff(m.staff || state.staff)));
    who.appendChild(h('span', 'when', hhmm(m.at)));
    li.appendChild(who);
    var bubble = h('div', 'bubble');
    if (m.who === 'staff') {
      bubble.appendChild(h('p', null, m.textZh));
      if (o.lang === 'en') {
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

  function metaSub(o) {
    return (o.lang === 'en' ? TEXT.langEnLong : TEXT.langZhLong) + ' · ' + waitText(o);
  }

  function renderConvo() {
    var o = find(state.selected);
    el.paneEmpty.hidden = !!o;
    el.convo.hidden = !o;
    if (!o) return;

    var meta = el.convoMeta;
    meta.textContent = '';
    var line = h('div', 'meta-row');
    if (o.urgent) line.appendChild(h('span', 'tag tag--urgent', TEXT.urgent));
    line.appendChild(h('strong', 'meta-room', o.room ? TEXT.room(o.room) : TEXT.noRoom));
    line.appendChild(h('span', 'tag tag--lang', o.lang === 'en' ? TEXT.langEn : TEXT.langZh));
    meta.appendChild(line);
    meta.appendChild(h('div', 'meta-sub muted', metaSub(o)));

    el.alertBar.hidden = !(o.urgent && o.status === 'open');
    el.alertBar.textContent = TEXT.alertText;
    el.summaryText.textContent = o.summaryZh || TEXT.noSummary;
    el.noteText.hidden = !o.note;
    el.noteText.textContent = o.note ? TEXT.noteLabel + o.note : '';

    el.log.textContent = '';
    o.log.forEach(function (m) { el.log.appendChild(logItem(o, m)); });

    var closed = o.status === 'closed';
    el.composer.hidden = closed;
    el.closedNote.hidden = !closed;
    el.closeBtn.disabled = closed;
    el.closeBtn.textContent = closed ? TEXT.closedBtn : TEXT.closeBtn;
    updatePreview();
    el.scroll.scrollTop = el.scroll.scrollHeight;
  }

  function updatePreview() {
    var o = find(state.selected);
    var v = el.reply.value.trim();
    var show = !!o && o.lang === 'en' && v.length > 0;
    el.preview.hidden = !show;
    if (show) {
      var en = quickEn(v);
      el.previewText.textContent = en;
      el.previewText.classList.toggle('is-pending', en === TEXT.previewPending);
    }
    el.sendBtn.disabled = v.length === 0;
    el.reply.style.height = 'auto';
    el.reply.style.height = Math.min(el.reply.scrollHeight + 2, 120) + 'px';
  }

  function render() {
    renderList();
    renderConvo();
  }

  /* ---------- 操作 ---------- */
  function select(id, opts) {
    var o = find(id);
    if (!o) return;
    state.selected = id;
    o.unread = false;
    o.fresh = false;
    if (el.banner.dataset.id === id) el.banner.hidden = true;
    if (state.tab !== o.status) state.tab = o.status;
    if (!(opts && opts.keepDraft)) el.reply.value = '';
    el.work.dataset.view = 'chat';
    render();
    if (opts && opts.focus) el.backBtn.offsetParent ? el.backBtn.focus() : el.reply.focus();
  }

  function sendReply() {
    var o = find(state.selected);
    var zh = el.reply.value.trim();
    if (!o || !zh || o.status !== 'open') return;
    var msg = { type: 'desk-reply', id: o.id, textZh: zh, textEn: quickEn(zh), at: Date.now() };
    post(msg);
    o.log.push({ who: 'staff', staff: state.staff, text: zh, textZh: zh, textEn: msg.textEn, at: msg.at }); // 工号只记在工作台
    el.reply.value = '';
    render();
    toast(TEXT.toastSent);
  }

  function closeOrder() {
    var o = find(state.selected);
    if (!o || o.status !== 'open') return;
    var at = Date.now();
    post({ type: 'desk-close', id: o.id, at: at });
    o.status = 'closed';
    o.closedAt = at;
    o.log.push({ who: 'sys', text: TEXT.sysClosed, at: at });
    state.tab = 'closed';
    render();
    toast(TEXT.toastClosed);
  }

  function showBanner(o) {
    el.banner.textContent = o.urgent ? TEXT.newUrgentBanner(o) : TEXT.newBanner(o);
    el.banner.dataset.id = o.id;
    el.banner.classList.toggle('is-urgent', o.urgent);
    el.banner.hidden = false;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { el.banner.hidden = true; }, 8000);
  }

  function toast(text) {
    el.toast.textContent = text;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.hidden = true; }, 2200);
  }

  /* ---------- 收消息 ---------- */
  function onMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'handoff' && msg.id && !find(msg.id)) {
      var o = makeOrder(msg, typeof msg.at === 'number' ? msg.at : Date.now());
      o.fresh = true;
      o.flash = true;
      o.log.push({ who: 'sys', text: TEXT.sysOpened, at: o.at });
      state.orders.push(o);
      state.tab = 'open';
      showBanner(o);
      // 电脑版且回复框是空的：直接打开新单；否则只在列表里提示，不打断正在写的回复
      var draft = el.reply.value.trim();
      if (!MOBILE.matches && !draft && el.login.hidden) {
        state.selected = o.id;
        render();
      } else {
        o.unread = true;
        renderList();
      }
    } else if (msg.type === 'guest-msg' && msg.id) {
      var t = find(msg.id);
      if (!t) return;
      t.log.push({ who: 'guest', text: msg.text || '', textZh: msg.textZh || msg.text || '', at: typeof msg.at === 'number' ? msg.at : Date.now() });
      if (t.id === state.selected) renderConvo();
      else t.unread = true;
      renderList();
    }
  }

  /* ---------- 主题按钮 ---------- */
  function syncThemeBtn() {
    var night = window.BagongTheme && BagongTheme.get().theme === 'night';
    el.themeBtn.setAttribute('aria-label', night ? TEXT.themeToDay : TEXT.themeToNight);
    el.themeBtn.title = el.themeBtn.getAttribute('aria-label');
  }

  /* ---------- 场景 ---------- */
  function scene() {
    var m = /[?&]scene=([\w-]+)/.exec(location.search);
    var s = m ? m[1] : 'desk-queue';
    return SCENES.indexOf(s) >= 0 ? s : 'desk-queue';
  }

  function enterWork(no) {
    state.staff = no;
    el.staffNoText.textContent = no;
    el.staffBox.hidden = false;
    el.login.hidden = true;
    el.work.hidden = false;
  }

  /* 登录表单：哪一项没填就在那一项下面提示，焦点落到第一个没填的框 */
  function setErr(input, err, on) {
    err.hidden = !on;
    if (on) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function submitLogin() {
    var no = el.staffNo.value.trim().toUpperCase();
    var noEmpty = no.length === 0;
    var pwdEmpty = el.pwd.value.length === 0;
    setErr(el.staffNo, el.staffNoErr, noEmpty);
    setErr(el.pwd, el.pwdErr, pwdEmpty);
    if (noEmpty) { el.staffNo.focus(); return; }
    if (pwdEmpty) { el.pwd.focus(); return; }
    enterWork(no);
    if (MOBILE.matches) {
      el.work.dataset.view = 'list';
      render();
    } else {
      select(sorted('open')[0].id);
    }
  }

  function logout() {
    state.staff = '';
    el.staffBox.hidden = true;
    el.work.hidden = true;
    el.login.hidden = false;
    el.banner.hidden = true;
    el.reply.value = '';
    el.staffNo.value = '';
    el.pwd.value = '';
    setErr(el.staffNo, el.staffNoErr, false);
    setErr(el.pwd, el.pwdErr, false);
    el.staffNo.focus();
  }

  function init() {
    ['app', 'login', 'loginForm', 'staffNo', 'staffNoErr', 'pwd', 'pwdErr', 'staffBox', 'staffNoText', 'logoutBtn', 'work', 'banner', 'list', 'listEmpty', 'countOpen', 'countClosed', 'pane', 'paneEmpty', 'convo',
      'backBtn', 'convoMeta', 'closeBtn', 'scroll', 'alertBar', 'summaryText', 'noteText', 'log', 'composer', 'quick', 'replyForm',
      'reply', 'sendBtn', 'preview', 'previewText', 'closedNote', 'toast', 'themeBtn'].forEach(function (k) { el[k] = $(k); });

    document.querySelectorAll('[data-t]').forEach(function (n) {
      var v = TEXT[n.getAttribute('data-t')];
      if (typeof v === 'string') n.textContent = v;
    });
    el.reply.placeholder = TEXT.replyPlaceholder;
    el.staffNo.placeholder = TEXT.idPlaceholder;
    el.quick.setAttribute('aria-label', TEXT.quickLabel);
    QUICK.forEach(function (q) {
      var b = h('button', 'chip', q.zh);
      b.type = 'button';
      b.addEventListener('click', function () {
        el.reply.value = q.zh;
        updatePreview();
        el.reply.focus();
      });
      el.quick.appendChild(b);
    });

    var now = Date.now();
    PRESETS.forEach(function (p) { state.orders.push(makeOrder(p, now - p.ago * 60000)); });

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
      t.addEventListener('click', function () { state.tab = t.dataset.tab; renderList(); });
    });
    el.banner.addEventListener('click', function () {
      el.banner.hidden = true;
      select(el.banner.dataset.id, { focus: true });
    });
    el.backBtn.addEventListener('click', function () {
      el.work.dataset.view = 'list';
      var cur = el.list.querySelector('.is-active');
      if (cur) cur.focus();
    });
    el.closeBtn.addEventListener('click', closeOrder);
    el.replyForm.addEventListener('submit', function (e) { e.preventDefault(); sendReply(); });
    el.reply.addEventListener('input', updatePreview);
    el.reply.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendReply(); }
    });
    el.themeBtn.addEventListener('click', function () { BagongTheme.toggle(); });
    document.addEventListener('bagong:theme', syncThemeBtn);
    syncThemeBtn();

    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel(CHANNEL);
      channel.onmessage = function (e) { onMessage(e.data); };
    }
    // 每 30 秒刷新等待时间；只改文字，不重画对话，免得打断前台阅读
    setInterval(function () {
      renderList();
      var o = find(state.selected);
      var sub = el.convoMeta.querySelector('.meta-sub');
      if (o && sub) sub.textContent = metaSub(o);
    }, 30000);

    /* 按场景摆好 */
    var s = scene();
    if (s === 'desk-login') {
      el.login.hidden = false;
      el.work.hidden = true;
      render();
      return;
    }
    enterWork(TEXT.demoStaff);
    if (s === 'desk-queue') {
      // 电脑版右边显示最前面那一单；手机版只摆列表
      state.selected = MOBILE.matches ? null : sorted('open')[0].id;
      el.work.dataset.view = 'list';
      render();
    } else {
      select('P2');
      el.reply.value = QUICK[0].zh; // 摆出译文预览
      updatePreview();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
