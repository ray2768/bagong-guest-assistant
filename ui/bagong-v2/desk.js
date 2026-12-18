/* 巴公房子住客助手 · 前台工作台（UI 原型，不接后端）
   员工界面全中文。界面文字、快捷回复、预置示例单都放在开头，开发时换成真数据。
   与住客页互通：BroadcastChannel('bagong-proto')。 */
(function () {
  'use strict';

  /* ---------- 界面文字 ---------- */
  var TEXT = {
    demo: '演示版', demoStaff: 'A001',
    themeToNight: '切换到夜间版', themeToDay: '切换到日间版',
    loginHint: '登录后查看住客转接的服务请求。',
    idLabel: '员工编号', idPlaceholder: '例如 A001', idEmpty: '请输入员工编号',
    pwdLabel: '密码', pwdEmpty: '请输入密码',
    loginProto: '任填两项即可体验，请勿输入真实密码。',
    tabOpen: '待处理', tabClosed: '已结束',
    emptyOpen: '暂时没有待处理的服务', emptyClosed: '还没有已结束的服务',
    closeBtn: '结束服务', closedBtn: '已结束', noRoom: '未填房号',
    room: function (r) { return r + ' 房'; },
    noSummary: '住客请求前台协助。', noteLabel: '住客补充：',
    alertText: '加急转接 · 住客端已显示紧急联系电话，请优先确认住客位置。',
    whoGuest: '住客', whoBot: '住客助手', whoStaff: function (no) { return '前台 ' + no; },
    transLabel: '译', guestSaw: 'EN',
    sysClosed: '本次服务已结束', sysOpened: '已转接至前台',
    quickLabel: '快捷回复', closedNote: '本次服务已结束，可在服务详情中查看记录。',
    toastSent: '回复已发送', toastClosed: '服务已移至「已结束」',
    newBanner: function (o) { return '新转接 · ' + (o.room ? o.room + ' 房' : '未填房号') + ' · ' + o.summaryZh; },
    newUrgentBanner: function (o) { return '加急 · ' + (o.room ? o.room + ' 房' : '未填房号') + ' · ' + o.summaryZh; },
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

  /* 预置三单示例。at 为距现在的分钟数 */
  var PRESETS = [
    {
      id: 'P1', short: '同行人晕倒', urgent: true, lang: 'zh', room: '', note: '', ago: 1,
      summaryZh: '住客说朋友晕倒了，住客页已显示急救电话，需要前台马上到场。',
      transcript: [
        { who: 'guest', text: '我朋友晕倒了！', textZh: '我朋友晕倒了！' },
        { who: 'bot', text: '本页仅模拟紧急转接。如有紧急情况，请使用电话直接求助。', textZh: '本页仅模拟紧急转接。如有紧急情况，请使用电话直接求助。' },
      ],
    },
    {
      id: 'P2', short: '房间噪音过大', urgent: false, lang: 'en', room: '305', note: '', ago: 4,
      summaryZh: '房间空调噪音较大，住客希望安排工作人员上门检查。',
      transcript: [
        { who: 'guest', text: 'The air conditioner in my room is really loud. Could someone take a look?', textZh: '我房间的空调声音很大，能派人来看看吗？' },
        { who: 'bot', text: 'I’m sorry about the noise. May I connect you with the front desk?', textZh: '抱歉打扰您休息了。需要我帮您转接前台吗？' },
      ],
    },
    {
      id: 'P3', short: '申请延至 14:00', urgent: false, lang: 'zh', room: '208', note: '想延到 14:00', ago: 9,
      summaryZh: '住客想把退房时间延到 14:00，需要看当天房态后答复。',
      transcript: [
        { who: 'guest', text: '明天能晚点退房吗？想延到下午两点。', textZh: '明天能晚点退房吗？想延到下午两点。' },
        { who: 'bot', text: '退房时间是 12:00 以前，能不能延后要看当天的房态，我帮你转前台问一下。', textZh: '退房时间是 12:00 以前，能不能延后要看当天的房态，我帮你转前台问一下。' },
      ],
    },
  ];

  var SCENES = ['desk-login', 'desk-queue', 'desk-chat'];
  var CHANNEL = 'bagong-proto';
  var MOBILE = window.matchMedia('(width < 760px)');

  /* ---------- 状态 ---------- */
  var state = {
    orders: [],      // { id, urgent, lang, room, note, summaryZh, at, status:'open'|'closed', closedAt, unread, log:[{who,text,textZh,textEn,at}] }
    priority: false,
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


  var COMPACT = window.matchMedia('(width < 1160px)');
  var chinaTime = new Intl.DateTimeFormat('en-GB', {hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'});
  var chinaDate = new Intl.DateTimeFormat('zh-CN', {month:'long',day:'numeric',weekday:'long',timeZone:'Asia/Shanghai'});

  function hhmm(ts) { return chinaTime.format(ts); }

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

  function service(o) {
    if (o.urgent) return ['aid', '紧急求助'];
    if (/空调/.test(o.summaryZh)) return ['air', '空调检修'];
    if (/退房/.test(o.summaryZh)) return ['clock', '延迟退房'];
    return ['bell', '住客咨询'];
  }

  function firstReply(o) { return o.log.find(m => m.who === 'staff'); }
  function awaiting(o) {
    const last = o.log.filter(m => m.who === 'guest' || m.who === 'staff').at(-1);
    return o.status === 'open' && (!last || last.who === 'guest');
  }
  function statusLabel(o) {
    return o.status === 'closed' ? '已结束' : awaiting(o) ? '待回复' : '跟进中';
  }
  function waitText(o) {
    if (o.status === 'closed') return hhmm(o.closedAt);
    if (!awaiting(o)) return '跟进中';
    const min = Math.floor((Date.now() - Math.max(o.at, o.log.at(-1)?.at || 0)) / 60000);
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

  function makeOrder(src, at) {
    return {
      id: src.id, short: src.short || '',
      urgent: !!src.urgent,
      lang: src.lang === 'en' ? 'en' : 'zh',
      room: src.room || '',
      note: src.note || '',
      summaryZh: src.summaryZh || '',
      at: at,
      status: 'open', draft: '', memo: '',
      closedAt: 0,
      unread: false,
      log: (src.transcript || []).map(function (m) {
        return { who: m.who === 'bot' ? 'bot' : 'guest', text: m.text || '', textZh: m.textZh || m.text || '', at: at };
      }),
    };
  }

  function quickEn(zh) {
    var t = zh.trim();
    for (var i = 0; i < QUICK.length; i++) if (QUICK[i].zh === t) return QUICK[i].en;
    return '';
  }

  function post(msg) {
    if (channel) channel.postMessage(msg);
    // 方便自查和画廊联调：同一页里也抛一个事件
    document.dispatchEvent(new CustomEvent('bagong:sent', { detail: msg }));
  }

  function visibleOrders() {
    const term = el.search.value.trim().toLowerCase();
    return sorted(state.tab).filter(o => {
      if (state.priority && !o.urgent) return false;
      return !term || [o.room || TEXT.noRoom, o.summaryZh, o.note, o.short, service(o)[1],
        ...o.log.map(m => [m.text, m.textZh].join(' '))].join(' ').toLowerCase().includes(term);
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
      if (o.flash) { b.classList.add('is-flash'); o.flash = false; }
      const sym = h('span', 'symbol');
      sym.append(icon(kind[0]));
      const row = h('span', 'item-row');
      row.append(h('span', 'item-room', o.room ? TEXT.room(o.room) : TEXT.noRoom),
        h('span', 'tag tag--lang', o.lang === 'en' ? 'EN' : '中'));
      if (o.unread) row.append(h('span','dot'));
      row.append(h('span','item-wait',waitText(o)));
      const sub = h('span','item-sum');
      if (o.draft && o.id !== state.selected) sub.append(h('span','draft','[草稿] '));
      sub.append(document.createTextNode(kind[1] + ' · ' + (o.short || o.note || o.summaryZh || TEXT.noSummary)));
      sub.title = sub.textContent;
      b.append(sym, row, sub);
      li.append(b);
      el.list.append(li);
    });
    el.listEmpty.hidden = items.length > 0;
    el.listEmpty.textContent = el.search.value.trim() || state.priority ? '没有符合条件的服务' :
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
      if (items[0] && !MOBILE.matches) items[0].unread = false;
      el.reply.value = items[0]?.draft || '';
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
    el.handler.textContent = reply?.staff || state.staff;
    el.ticket.textContent = 'BG-' + String(o.id).replace(/^P/,'').padStart(5,'0');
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
    if (el.memo.value !== o.memo) el.memo.value = o.memo;
    el.saveStatus.textContent = o.memo ? '本页已保存' : '仅前台可见';
  }

  function positionDetails() {
    if (el.drawer.open) el.drawer.close();
    (COMPACT.matches ? el.drawer : el.rail).prepend(el.details);
  }

  function shortcuts(o) {
    const indices = o.urgent ? [3,4] : service(o)[0] === 'clock' ? [5,1,2] : [0,1,2];
    el.quick.querySelectorAll('button').forEach(b => b.remove());
    indices.forEach(i => {
      const b = h('button','chip',QUICK[i].zh);
      b.type = 'button';
      b.addEventListener('click', () => {
        el.reply.value = QUICK[i].zh;
        updatePreview();
        el.reply.focus();
      });
      el.quick.append(b);
    });
  }

  function logItem(o, m) {
    var li = h('li', 'msg msg--' + m.who);
    if (m.who === 'sys') {
      li.textContent = m.text + ' · ' + hhmm(m.at);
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
    who.appendChild(h('span', null, m.who === 'guest' ? TEXT.whoGuest : m.who === 'bot' ? TEXT.whoBot : TEXT.whoStaff(m.staff || state.staff)));
    who.appendChild(h('span', 'when', hhmm(m.at)));
    li.appendChild(who);
    var bubble = h('div', 'bubble');
    if (m.who === 'staff') {
      bubble.appendChild(h('p', null, m.textZh));
      if (o.lang === 'en' && m.textEn !== m.textZh) {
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
    const key = o.id + ':' + o.log.length;
    const fresh = el.log.dataset.key !== key;
    if (fresh) {
      el.log.dataset.key = key;
      el.log.replaceChildren(...o.log.map(m => logItem(o,m)));
    }
    el.composer.hidden = closed;
    el.closedNote.hidden = !closed;
    el.closeBtn.disabled = closed;
    el.closeLabel.textContent = closed ? TEXT.closedBtn : TEXT.closeBtn;
    if (!closed) {
      shortcuts(o);
      updatePreview();
    }
    if (fresh) el.scroll.scrollTop = o.log.length <= 3 ? 0 : el.scroll.scrollHeight;
  }

  function fitDraft() {
    if (!el.reply.getClientRects().length) return;
    // CSS 限定最大高度，窗口宽度变化或缩放时重新测量换行。
    el.reply.style.height = 'auto';
    el.reply.style.height = el.reply.scrollHeight + 'px';
  }

  function updatePreview() {
    const o = find(state.selected);
    if (!o || o.status === 'closed') return;
    o.draft = el.reply.value;
    const v = o.draft.trim();
    const english = o.lang === 'en';
    const translation = english ? quickEn(v) : '';
    el.reply.placeholder = english ? '选择快捷回复或输入英文…' : '输入回复内容…';
    el.preview.hidden = !translation;
    el.previewText.textContent = translation;
    el.modeLabel.textContent = english ? (translation || !v ? '中文  →  英文' : '发送原文') : '中文回复';
    el.sendBtn.disabled = !v;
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
    state.selected = id;
    o.unread = false;
    if (el.banner.dataset.id === id) el.banner.hidden = true;
    state.tab = o.status;
    el.reply.value = o.draft;
    el.work.dataset.view = 'chat';
    render();
    if (opts?.focus && !MOBILE.matches && o.status === 'open') el.reply.focus();
  }

  function sendReply() {
    const o = find(state.selected);
    const zh = el.reply.value.trim();
    if (!o || !zh || o.status !== 'open') return;
    const msg = {type:'desk-reply', id:o.id, textZh:zh, textEn:quickEn(zh) || zh, at:Date.now()};
    post(msg);
    o.log.push({who:'staff',staff:state.staff,text:zh,textZh:zh,textEn:msg.textEn,at:msg.at});
    el.reply.value = o.draft = '';
    render();
    toast(TEXT.toastSent);
  }

  function resetFilters() {
    state.priority = false;
    el.search.value = '';
  }

  function closeOrder() {
    const o = find(state.selected);
    if (!o || o.status !== 'open') return;
    const at = Date.now();
    post({type:'desk-close', id:o.id, at:at});
    o.status = 'closed';
    o.closedAt = at;
    o.log.push({who:'sys',text:TEXT.sysClosed,at:at});
    state.tab = 'closed';
    el.reply.value = o.draft = '';
    resetFilters();
    render();
    toast(TEXT.toastClosed);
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

  /* ---------- 收消息 ---------- */
  function onMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'handoff' && msg.id && msg.urgent && find(msg.id)) {
      const order=find(msg.id);
      order.urgent=true;
      order.short='';
      order.summaryZh=msg.summaryZh;
      const latest = msg.transcript?.filter(m=>m.who==='guest').at(-1);
      if (latest) order.log.push({...latest,at:msg.at});
      order.unread=order.id!==state.selected;
      showBanner(order);
      render();
      return;
    }
    if (msg.type === 'handoff' && msg.id && !find(msg.id)) {
      var o = makeOrder(msg, typeof msg.at === 'number' ? msg.at : Date.now());
      o.flash = true;
      o.log.push({ who: 'sys', text: TEXT.sysOpened, at: o.at });
      state.orders.push(o);
      // 电脑版且回复框是空的：直接打开新单；否则只在列表里提示，不打断正在写的回复
      var draft = el.reply.value.trim();
      if (!MOBILE.matches && !draft && el.login.hidden && !el.drawer.open &&
          el.memo !== document.activeElement && !el.search.value && !state.priority) {
        select(o.id);
      } else {
        o.unread = true;
        renderList();
      }
      showBanner(o);
    } else if (msg.type === 'guest-msg' && msg.id) {
      var t = find(msg.id);
      if (!t) return;
      t.log.push({ who: 'guest', text: msg.text || '', textZh: msg.textZh || msg.text || '', at: typeof msg.at === 'number' ? msg.at : Date.now() });
      if (t.id === state.selected && (!MOBILE.matches || el.work.dataset.view==='chat')) renderConvo();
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
    var s = m ? m[1] : MOBILE.matches ? 'desk-queue' : 'desk-chat';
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
      const first=sorted('open')[0] || sorted('closed')[0];
      if (first) select(first.id); else render();
    }
  }

  function logout() {
    state.staff = '';
    state.orders.forEach(o => {o.draft = '';});
    state.selected = null;
    state.tab = 'open';
    resetFilters();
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
        o.memo = el.memo.value;
        el.saveStatus.textContent = o.memo ? '本页已保存' : '仅前台可见';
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

    var now = Date.now();
    PRESETS.forEach(p => {
      const o = makeOrder(p,now - p.ago * 60000);
      o.log.push({who:'sys',text:TEXT.sysOpened,at:o.at});
      state.orders.push(o);
    });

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
    setInterval(() => {
      el.list.querySelectorAll('.item').forEach(b => {
        const o = find(b.dataset.id);
        if (o) b.querySelector('.item-wait').textContent = waitText(o);
      });
    },15000);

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
      if (location.search.includes('scene=desk-chat') || location.protocol === 'file:') find('P2').draft = QUICK[0].zh;
      select('P2');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
