/* 巴公房子住客助手 · 住客页（接真实问答 /api/chat 和前台接口，协议见 CONTRACT.md 第 3、4 节） */

/* ---------- 界面文字：中英文全部在这里 ---------- */
var TEXT = {
  zh: {
    title: '巴公房子住客助手',
    demo: '演示版',
    toDay: '切换到日间版',
    toNight: '切换到夜间版',
    langLabel: '切换语言（当前中文）',
    aiMark: 'AI 生成',
    subtitle: 'BAGONG HOUSE', house:'巴公房子', address:'武汉 · 汉口 · 洞庭街 73 号',
    hello:'您好，有什么可以帮您？',
    helloSub:'我是您的住客助手，欢迎下榻巴公房子。',
    back:'返回首页', resume:'继续上次对话', close:'关闭', quickLabel:'快捷问题', glanceTitle:'住店速览',
    hours:[['入住','15:00'],['退房','12:00'],['前台','24h']],
    menus:['入住退房','早餐服务','无线网络','周边漫步','交通指南','建筑故事'],
    follow:'您还可以问', official:'查看酒店官网 ↗',
    venues:[['地址','武汉市江岸区洞庭街 73 号'],['前台电话','027-5932 5588'],['万里茶道展览馆','1 楼，10:00–17:00，周一闭馆'],['地铁','大智路 B 口或江汉路 C 口，步行约 17 分钟']],
    deskActive:'已转前台', stayActive:'您正在与前台联系，可以直接在下方留言。',
    glance: [['入住', '15:00 以后'], ['退房', '12:00 以前'], ['前台', '24 小时有人'], ['早餐', '工作日 7:00–10:00，周末 7:00–10:30']],
    glanceSrc: '订房平台酒店页，2026-12-17 查',
    deskBtn: '转前台',
    send: '发送',
    placeholder: '请输入您的问题…',
    placeholderDesk: '给前台留言…',
    tagPublic: '公开信息',
    tagSample: '示例须知',
    tagSource: '出处',
    refLabel: '出处 {n}',
    pending: '待酒店确认',
    photoCredit: '实景照片 · Photo: Windmemories / CC BY-SA 4.0',
    photoAlt: '巴公房子街角实景照片',
    staffWho: '前台 · 人工',
    botWho: '住客助手',
    thinking: '正在回答…',
    translated: '由中文翻译 · ',
    showOriginal: '看原文',
    trToEn: '翻译成英文', trToZh: '翻译成中文', trHide: '收起译文', trLoading: '正在翻译…', trFail: '翻译没成功，请再点一次',
    hideOriginal: '收起原文',
    sheetTitle: '转给前台',
    sheetSub: '前台会看到这段对话的摘要。',
    roomLabel: '房号（选填）',
    noteLabel: '补充一句（选填）',
    sheetFine: '不需要填姓名和证件信息。',
    sheetCancel: '先不用',
    sheetSend: '转给前台',
    askDesk: '转前台',
    askDeskConfirm: '转前台确认',
    statusWaiting: '已通知前台，正在等待回复，一般几分钟内。',
    statusUrgent: '已加急通知前台，正在等待回复。',
    statusTaken: '前台已接入，正在为您服务。',
    statusHint: '着急的话，也可以直接打前台电话 {tel}。',
    statusTel: '027-5932 5588',
    statusUpgraded: '已改为加急处理。',
    statusClosed: '这次转接已结束。',
    closed: '前台已结束本次服务。',
    anythingElse: '还有别的需要随时问我。',
    redactNotice: '为保护隐私，证件号码已自动隐去，不会被保存。',
    hidden: '（已隐去）',
    urgentKinds: {
      medical: { n: '120', big: '请先拨打急救电话 120', call: '拨打 120', other: [['119', '火警 119'], ['110', '报警 110']] },
      fire: { n: '119', big: '请先拨打火警电话 119', call: '拨打 119', other: [['120', '急救 120'], ['110', '报警 110']] },
      danger: { n: '110', big: '请先拨打报警电话 110', call: '拨打 110', other: [['120', '急救 120'], ['119', '火警 119']] },
    },
    urgentDesk: '已加急通知前台，前台 24 小时有人。',
    urgentReply: '我已经把情况加急发给前台，前台会马上联系你。请保持电话畅通。',
    retry: '重试',
    err: {
      network: '网络好像不太稳定，这条没有发出去。',
      timeout: '等了很久还没有回应，请再试一次。',
      busy: '提问有点频繁，请稍等几秒再试。',
      conflict: '上一条还在处理，请稍等片刻再试。',
      tooLong: '这段话有点长，请精简后再发。',
      server: '抱歉，暂时没能回答，请稍后再试。',
      cut: '回答中途断开了，内容可能不完整。',
      handoff: '没能转给前台，请重试，或直接打前台电话 027-5932 5588。',
      message: '留言没有发出去，请重试。',
    },
    quick: [
      ['checkin', '几点入住和退房？'],
      ['breakfast', '早餐几点、在哪吃？'],
      ['wifi', 'Wi-Fi 怎么连？'],
      ['nearby', '附近有什么好逛的？'],
      ['metro', '去地铁站怎么走？'],
      ['history', '这栋楼有什么故事？'],
    ],
    q: {
      museum:'万里茶道展览馆什么时候开放？', gym:'酒店有游泳池或健身房吗？', location:'酒店的地址和电话是什么？', restaurant:'巴公小酒馆在哪里？',
      checkin: '几点可以入住？几点退房？',
      breakfast: '早餐几点、在哪吃？',
      wifi: 'Wi-Fi 怎么连？',
      nearby: '附近有什么好逛的？',
      metro: '去地铁站怎么走？',
      history: '这栋楼有什么故事？',
      disputed: '这栋楼是哪年开始建的？',
    },
  },

  en: {
    title: 'Bagong House Guest Assistant',
    demo: 'Demo',
    toDay: 'Switch to day theme',
    toNight: 'Switch to night theme',
    langLabel: 'Switch to Chinese',
    aiMark: 'AI-generated',
    subtitle: 'GUEST ASSISTANT', house:'Bagong House', address:'73 Dongting St, Hankou, Wuhan',
    hello:'How can I help you?',
    helloSub:'Welcome to Bagong House. I’m your guest assistant.',
    back:'Home', resume:'Resume chat', close:'Close', quickLabel:'Quick questions', glanceTitle:'Stay guide',
    hours:[['Check-in','3 pm'],['Check-out','Noon'],['Front desk','24h']],
    menus:['Check-in & out','Breakfast','Wi-Fi','Nearby','Transport','Our story'],
    follow:'You can also ask', official:'Hotel website ↗',
    venues:[['Address','73 Dongting St, Jiang’an District, Wuhan'],['Front desk','+86 27 5932 5588'],['Tea Road exhibition','Ground floor, 10 am–5 pm. Closed Mondays.'],['Metro','A 17-minute walk from Dazhi Road (Exit B) or Jianghan Road (Exit C).']],
    deskActive:'Connected',stayActive:'Your request is open. Send a message to the front desk below.',
    glance: [['Check-in', 'from 3:00 pm'], ['Check-out', 'by 12:00 noon'], ['Front desk', 'open 24 hours'], ['Breakfast', '7:00–10:00 am weekdays, 7:00–10:30 am weekends']],
    glanceSrc: 'Hotel listing on a booking site, checked 17 Dec 2026',
    deskBtn: 'Front desk',
    send: 'Send',
    placeholder: 'Ask a question…',
    placeholderDesk: 'Message the front desk…',
    tagPublic: 'Public info',
    tagSample: 'Sample guide',
    tagSource: 'Sources',
    refLabel: 'Source {n}',
    pending: 'To be confirmed by the hotel',
    photoCredit: 'Photo: Windmemories / CC BY-SA 4.0',
    photoAlt: 'Photo of the Bagong House street corner',
    staffWho: 'Front desk · Staff',
    botWho: 'Guest assistant',
    thinking: 'Writing a reply…',
    translated: 'Translated from Chinese · ',
    showOriginal: 'Show original',
    trToEn: 'Translate to English', trToZh: 'Translate to Chinese', trHide: 'Hide translation', trLoading: 'Translating…', trFail: 'Couldn’t translate. Please try again.',
    hideOriginal: 'Hide original',
    sheetTitle: 'Send to the front desk',
    sheetSub: 'They’ll see a short summary of this chat.',
    roomLabel: 'Room number (optional)',
    noteLabel: 'Anything to add? (optional)',
    sheetFine: 'No name or ID needed.',
    sheetCancel: 'Not now',
    sheetSend: 'Send',
    askDesk: 'Front desk',
    askDeskConfirm: 'Check with the front desk',
    statusWaiting: 'Front desk notified. Waiting for a reply, usually a few minutes.',
    statusUrgent: 'Flagged as urgent. Waiting for the front desk.',
    statusTaken: 'You’re now connected with the front desk.',
    statusHint: 'In a hurry? You can also call the front desk on {tel}.',
    statusTel: '+86 27 5932 5588',
    statusUpgraded: 'Upgraded to urgent.',
    statusClosed: 'This request is closed.',
    closed: 'The front desk has closed this request.',
    anythingElse: 'I’m here if you need anything else.',
    redactNotice: 'For your privacy, the ID number was hidden automatically and is not stored.',
    hidden: ' (hidden)',
    urgentKinds: {
      medical: { n: '120', big: 'Call 120 for an ambulance now', call: 'Call 120', other: [['119', 'Fire 119'], ['110', 'Police 110']] },
      fire: { n: '119', big: 'Call 119 for the fire service now', call: 'Call 119', other: [['120', 'Ambulance 120'], ['110', 'Police 110']] },
      danger: { n: '110', big: 'Call 110 for the police now', call: 'Call 110', other: [['120', 'Ambulance 120'], ['119', 'Fire 119']] },
    },
    urgentDesk: 'The front desk has been alerted as urgent. Staff are on duty 24 hours.',
    urgentReply: 'I’ve flagged this to the front desk as urgent and they’ll contact you right away. Please keep your phone free.',
    retry: 'Try again',
    err: {
      network: 'The connection seems unstable, so that didn’t go through.',
      timeout: 'No response for a while. Please try again.',
      busy: 'That’s a lot of questions at once. Please wait a few seconds and try again.',
      conflict: 'Still working on your last message. Please try again in a moment.',
      tooLong: 'That message is a bit long. Could you shorten it?',
      server: 'Sorry, I couldn’t answer just now. Please try again shortly.',
      cut: 'The reply was cut off and may be incomplete.',
      handoff: 'That didn’t reach the front desk. Try again, or call them on +86 27 5932 5588.',
      message: 'Your message didn’t go through. Please try again.',
    },
    quick: [
      ['checkin', 'Check-in and check-out times'],
      ['breakfast', 'Breakfast hours'],
      ['wifi', 'How do I get on Wi‑Fi?'], // 不断行的连字符
      ['nearby', 'What’s nearby?'],
      ['metro', 'Nearest metro'],
      ['history', 'The story of this building'],
    ],
    q: {
      museum:'When can I visit the Tea Road exhibition?', gym:'Do you have a pool or gym?', location:'What’s the hotel address and phone number?', restaurant:'Where is Le Marchand?',
      checkin: 'What time is check-in and check-out?',
      breakfast: 'When and where is breakfast?',
      wifi: 'How do I get on Wi-Fi?',
      nearby: 'What’s nearby?',
      metro: 'How do I get to the metro?',
      history: 'What’s the story of this building?',
      disputed: 'When did construction start?',
    },
  },
};

/* 答完之后「您还可以问」：按这一问的快捷键给三个相关问题；自由输入给默认三个 */
const RELATED = {
  checkin:['breakfast','wifi','gym'], breakfast:['restaurant','checkin','museum'], wifi:['checkin','breakfast','nearby'],
  nearby:['metro','museum','history'], metro:['location','nearby','museum'], history:['disputed','museum','nearby'],
  museum:['history','restaurant','metro'], disputed:['history','museum','nearby'], restaurant:['breakfast','museum','gym'],
  gym:['checkin','nearby','museum'], location:['metro','nearby','checkin'],
};
const URGENT_TAG = { medical: '急救', fire: '火警', danger: '报警' };
var API = window.BagongAPI;
var DOTS = API.DOTS;
var redact = API.redact;
var urgentKind = API.urgentKind;

/* ---------- 状态 ---------- */
var STORE_KEY = 'bagong-guest-v1';
var params = new URLSearchParams(location.search);
var state = {
  lang: 'zh',
  browsing: false,
  items: [], // 对话记录；切语言时整段重画，刷新本标签页时从 sessionStorage 恢复
  rendered: 0,
  handoffId: null, // 正在进行的转接（服务端的 escalationId）
  handoffUrgent: false,
  urgent: false,
  busy: false, // 一轮回答没 done 前不许再发
  sheetBusy: false,
  photoShown: false,
};
var poll = { timer: null, inflight: false };

var $ = function (id) {
  return document.getElementById(id);
};
function T() {
  return TEXT[state.lang];
}

/* ---------- 小工具 ---------- */
function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function toast(msg) {
  var t = $('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(function () {
    t.hidden = true;
  }, 2400);
}

function pick(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  return v[state.lang] || v.zh || v.en || '';
}

/* ---------- 本标签页保存 ---------- */
function save() {
  try {
    var items = state.items.map(function (it) {
      var o = {};
      for (var k in it) if (k !== 'node' && k !== 'textNode' && k !== 'retry' && k !== 'trPaint') o[k] = it[k];
      return o;
    });
    sessionStorage.setItem(STORE_KEY, JSON.stringify({
      lang: state.lang, items: items, handoffId: state.handoffId, handoffUrgent: state.handoffUrgent, urgent: state.urgent, photoShown: state.photoShown,
    }));
  } catch (e) {}
}

function restore() {
  var data = null;
  try { data = JSON.parse(sessionStorage.getItem(STORE_KEY) || 'null'); } catch (e) {}
  if (!data || !Array.isArray(data.items)) return null;
  state.items = data.items.filter(function (it) {
    // 刷新时还没答完的那一轮：有内容就当断开，空的丢掉
    if (it.kind === 'bot' && !it.done) {
      if (!it.raw) return false;
      it.done = true;
      it.cut = true;
    }
    // 翻译请求跨不了刷新：正在翻译、失败提示都不恢复，没有译文的也收起
    if (it.tr) {
      it.tr.loading = false;
      it.tr.err = false;
      if (!it.tr.text) it.tr.open = false;
    }
    return it.kind !== 'error'; // 重试按钮没法跨刷新，错误行不恢复
  });
  state.handoffId = data.handoffId || null;
  state.handoffUrgent = !!data.handoffUrgent;
  state.urgent = !!data.urgent;
  state.photoShown = !!data.photoShown;
  return data;
}

/* ---------- 对话记录 ---------- */
function add(item) {
  state.browsing = false;
  state.items.push(item);
  render();
  return item;
}

function guestText(item) {
  if (item.parts) return item.parts.join(DOTS + T().hidden);
  return item.text;
}

/* 模型输出里的标记：[[P03]] [[S05]] [[H02]] [[HANDOFF]]。
   流式时 basis 还没到，历史条目按首次出现顺序先编号；basis 到了以后按服务端给的 n，资料里没有的 id 不显示。 */
// 写错的标记（如 [[34]]、[[ p03 ]]）也一律收掉，不让住客看到方括号
var MARK = /\[\[\s*([^\[\]\n]{1,20}?)\s*\]\]/g;
function answerParts(item) {
  var raw = item.raw || '';
  // 未写完的标记先藏起来：最后一个 [[ 后面还没有 ]]，或者结尾是单个 [
  var open = raw.lastIndexOf('[[');
  if (open >= 0 && raw.indexOf(']]', open) < 0 && raw.length - open <= 16) raw = raw.slice(0, open);
  else if (!item.done && raw.slice(-1) === '[') raw = raw.slice(0, -1);
  raw = raw.replace(/\*\*([^*]+)\*\*/g, '$1');
  var nums = {};
  var alias = {};
  var known = null;
  if (item.basis) {
    known = {};
    item.basis.forEach(function (b) {
      known[b.id] = b;
      if (b.type === 'history' && b.n) nums[b.id] = b.n;
      // 服务端推断出来的写法（如 [[04]] → H04）
      (b.aliases || []).forEach(function (a) { alias[a] = b.id; });
    });
  }
  var seq = 0;
  var out = [];
  // 上一个显示出来的编号之后攒下的文字：不显示的标记（P、S、HANDOFF 等）直接拼过去，不切段，
  // 这样「为准。[[P45]] 大约」里标点和空格还在同一段，下面的去空格才管得到
  var buf = '';
  var lastRef = null;
  var punct = false; // 上一个编号前面的文字是不是以中文标点结尾
  var last = 0;
  var m;
  function flush() {
    // 「。[1] 之后」：编号前是中文标点，编号后面的空格也去掉
    if (punct) buf = buf.replace(/^[ \t]+/, '');
    out.push(buf);
    buf = '';
  }
  MARK.lastIndex = 0;
  while ((m = MARK.exec(raw))) {
    buf += raw.slice(last, m.index);
    last = m.index + m[0].length;
    var id = m[1].toUpperCase().replace(/\s+/g, '');
    if (alias[id]) id = alias[id];
    if (id === 'HANDOFF' || id[0] !== 'H') continue;
    if (known) {
      if (!nums[id]) continue;
    } else if (!nums[id]) nums[id] = ++seq;
    // 同一出处编号中间只隔着空白（或不显示的标记）就只显示一次（几条资料出自同一篇文章），中间的空白一起去掉
    if (lastRef && lastRef.ref === nums[id] && !/\S/.test(buf)) { buf = ''; continue; }
    var ended = /\S/.test(buf) ? /[。！？；，、：][ \t]*$/.test(buf) : punct;
    flush();
    punct = ended;
    lastRef = { ref: nums[id], id: id };
    out.push(lastRef);
  }
  buf += raw.slice(last);
  flush();
  // 去掉标记后留下的多余空格和行尾空白
  return out.map(function (p, i) {
    if (typeof p !== 'string') return p;
    p = p.replace(/[ \t]+\n/g, '\n');
    if (i === 0) p = p.replace(/^\s+/, '');
    if (i === out.length - 1) p = p.replace(/\s+$/, '');
    // 标记去掉后中文标点后面留下的空格
    p = p.replace(/([。！？；，、：])[ \t]+/g, '$1');
    return p;
  });
}

function fillAnswer(host, item) {
  host.textContent = '';
  var L = T();
  answerParts(item).forEach(function (part) {
    if (typeof part === 'string') {
      if (part) host.appendChild(document.createTextNode(part));
      return;
    }
    var ref;
    if (item.basis) {
      ref = el('a', 'ref', '[' + part.ref + ']');
      ref.href = '#' + srcId(item, part.ref);
      ref.setAttribute('aria-label', L.refLabel.replace('{n}', part.ref));
      ref.addEventListener('click', function (ev) {
        ev.preventDefault();
        openSource(item, part.ref);
      });
    } else ref = el('span', 'ref', '[' + part.ref + ']');
    host.appendChild(ref);
  });
}

function srcId(item, n) {
  return 'src-' + item.mid + '-' + n;
}

function openSource(item, n) {
  var box = item.node && item.node.querySelector('details.sources');
  if (!box) return;
  box.open = true;
  var li = document.getElementById(srcId(item, n));
  if (!li) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  li.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  var link = li.querySelector('a');
  if (link) link.focus({ preventScroll: true });
}

function basisRow(kind, text) {
  var L = T();
  var row = el('div', 'basis');
  var tag = el('span', 'tag ' + (kind === 'public' ? 'tag--public' : 'tag--sample'), kind === 'public' ? L.tagPublic : L.tagSample);
  row.appendChild(tag);
  row.appendChild(el('span', 'basis-text', text));
  return row;
}

function sourceTitle(s) {
  var title = (state.lang === 'en' && s.titleEn) || s.title || s.url || '';
  var extra = [s.publisher, s.date].filter(function (x) { return x && title.indexOf(x) < 0; });
  if (!extra.length) return title;
  return state.lang === 'en' ? title + ' (' + extra.join(', ') + ')' : title + '（' + extra.join('，') + '）';
}

function appendBasis(b, item) {
  var L = T();
  var basis = item.basis || [];
  var seen = {};
  basis.forEach(function (x) {
    if (x.type !== 'public') return;
    var text = pick(x.label);
    if (seen[text]) return;
    seen[text] = 1;
    b.appendChild(basisRow('public', text));
  });
  if (basis.some(function (x) { return x.type === 'sample'; })) b.appendChild(basisRow('sample', L.pending));
  var seenN = {};
  var hist = basis.filter(function (x) { if (x.type !== 'history' || !x.source || seenN[x.n]) return false; seenN[x.n] = 1; return true; }).sort(function (a, c) { return a.n - c.n; });
  if (hist.length) {
    var box = el('details', 'sources');
    box.appendChild(el('summary', 'sources-tab', L.tagSource + ' (' + hist.length + ')'));
    var ol = el('ol');
    hist.forEach(function (x) {
      var li = el('li');
      li.id = srcId(item, x.n);
      li.appendChild(el('b', 'num', String(x.n)));
      var link = el('a', null, sourceTitle(x.source));
      if (x.source.url) link.href = x.source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      li.appendChild(link);
      ol.appendChild(li);
    });
    box.appendChild(ol);
    b.appendChild(box);
  }
}

function renderBot(item) {
  var L = T();
  var wrap = el('div', 'msg bot');
  var b = el('div', 'bubble');
  var answer = el('div', 'answer');
  b.appendChild(answer);
  if (!item.raw && !item.done) {
    // 还没出字：三个点
    var dots = el('span', 'typing');
    dots.setAttribute('role', 'status');
    dots.setAttribute('aria-label', L.thinking);
    dots.innerHTML = '<i></i><i></i><i></i>';
    answer.appendChild(dots);
  } else fillAnswer(answer, item);
  item.textNode = answer;
  if (item.done) {
    if (item.raw) appendTranslate(b, item);
    appendBasis(b, item);
    if (item.photo) {
      var fig = el('figure', 'photo');
      var img = el('img');
      img.src = 'assets/hero-photo.jpg';
      img.alt = L.photoAlt;
      img.loading = 'lazy';
      fig.appendChild(img);
      fig.appendChild(el('figcaption', null, L.photoCredit));
      b.appendChild(fig);
    }
    if (item.offer) {
      var act = el('div', 'bubble-actions');
      var btn = el('button', 'btn btn--primary', L.askDeskConfirm);
      btn.type = 'button';
      btn.addEventListener('click', openSheet);
      act.appendChild(btn);
      b.appendChild(act);
    }
  }
  wrap.appendChild(el('div', 'identity', L.botWho));
  wrap.appendChild(b);
  if (item.lang && item.lang !== state.lang) wrap.lang = item.lang === 'en' ? 'en' : 'zh-CN';
  return wrap;
}

/* 助手回答下面的「翻译」：把这条回答翻成另一种语言，原回答和出处不动 */
function appendTranslate(host, item) {
  var L = T();
  var plain = (item.raw || '').replace(/\[\[[^\]\n]*\]\]/g, '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/[ \t]+\n/g, '\n').trim();
  if (!plain) return;
  // 看回答主要是哪种文字：中文多就译成英文，英文多就译成中文（英文回答里夹一两个汉字不算）。
  // 网址、邮箱、全大写的英文名（HOTEL BANOV）不算英文；按英文单词数比，两边差不多时按提问时的界面语言
  var bare = plain.replace(/https?:\/\/\S+|www\.\S+/g, ' ').replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, ' ').replace(/\b[A-Z]{2,}\b/g, ' ');
  var cjk = (bare.match(/[\u3400-\u9fff]/g) || []).length;
  var words = (bare.match(/[A-Za-z]+/g) || []).length;
  var zh = cjk >= words * 2 ? true : cjk * 2 <= words ? false : item.lang ? item.lang === 'zh' : cjk >= words;
  var to = zh ? 'en' : 'zh';
  var tr = item.tr && item.tr.to === to ? item.tr : (item.tr = { to: to });
  // 按钮用「译文那种语言」写：中文回答显示英文按钮，英文回答显示中文按钮，看不懂原文的人也认得
  L = to === 'en' ? TEXT.en : TEXT.zh;
  var row = el('p', 'translated tr-row');
  var btn = el('button', 'link-btn');
  btn.type = 'button';
  btn.lang = to === 'en' ? 'en' : 'zh-CN';
  var out = el('p', 'original tr-out');
  if (to === 'zh') out.lang = 'zh-CN'; else out.lang = 'en';
  function paint() {
    btn.textContent = tr.loading ? L.trLoading : tr.open ? L.trHide : to === 'en' ? L.trToEn : L.trToZh;
    btn.disabled = !!tr.loading;
    btn.setAttribute('aria-expanded', tr.open ? 'true' : 'false');
    // 失败时按钮还是「翻译成…」，下面露出失败提示，再点一次就是重试
    out.hidden = !(tr.err || (tr.open && tr.text));
    out.textContent = tr.err ? L.trFail : tr.text || '';
  }
  // 翻译途中切了中/EN 会整条重画：结果回来时画到当前这次的按钮上，不画到已经换掉的旧节点
  item.trPaint = paint;
  btn.addEventListener('click', function () {
    if (tr.loading) return;
    if (tr.open) { tr.open = false; paint(); save(); return; }
    tr.err = false;
    if (tr.text) { tr.open = true; paint(); save(); return; }
    tr.loading = true; paint();
    function done() { if (item.trPaint) item.trPaint(); }
    API.fetchJSON('/api/translate', { body: { text: plain, to: to }, timeout: 20000 }).then(function (res) {
      tr.loading = false;
      if (res.ok && res.data && res.data.text) { tr.text = res.data.text; tr.open = true; save(); }
      else tr.err = true; // 失败不存，刷新后不再挂着失败提示
      done();
    }, function () {
      tr.loading = false; tr.err = true; done();
    });
  });
  paint();
  row.appendChild(btn);
  host.appendChild(row);
  host.appendChild(out);
}

function renderStatus(item) {
  var L = T();
  var s = el('div', 'status' + (item.urgent ? ' status--urgent' : '') + (item.phase && item.phase !== 'wait' ? ' status--' + item.phase : ''));
  s.setAttribute('role', 'status');
  s.appendChild(el('span', 'lamp'));
  var st = item.phase === 'taken' ? L.statusTaken : item.phase === 'closed' ? L.statusClosed : item.phase === 'upgraded' ? L.statusUpgraded : item.urgent ? L.statusUrgent : L.statusWaiting;
  var body = el('div', 'status-body');
  body.appendChild(el('p', null, st));
  if (item.phase === 'wait' && !item.urgent) {
    // 号码是纯文字、不折行，不做拨号链接
    var hint = el('p', 'status-hint');
    var hp = L.statusHint.split('{tel}');
    hint.appendChild(document.createTextNode(hp[0]));
    hint.appendChild(el('span', 'tel', L.statusTel));
    hint.appendChild(document.createTextNode(hp[1]));
    body.appendChild(hint);
  }
  s.appendChild(body);
  return s;
}

function renderStaff(item) {
  var L = T();
  var h = el('div', 'msg staff');
  var who = el('div', 'who');
  who.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17h16"/><path d="M5.5 17a6.5 6.5 0 0 1 13 0"/><path d="M12 10.5V8.5"/><path d="M10.5 8.5h3"/><path d="M3 20h18"/></svg>';
  who.appendChild(document.createTextNode(L.staffWho));
  h.appendChild(who);
  var hb = el('div', 'bubble');
  var zh = item.textZh || item.text || '';
  var shown = state.lang === 'zh' ? zh : item.text || zh;
  var para = el('p', 'para', shown);
  if (state.lang === 'en' && shown === zh) para.lang = 'zh-CN';
  hb.appendChild(para);
  // 接入语、结束语是写好的中英两版，不算翻译，不显示「看原文」
  if (state.lang === 'en' && !item.auto && item.textZh && item.text && item.text !== item.textZh) {
    var tr = el('p', 'translated');
    tr.appendChild(document.createTextNode(L.translated));
    var orig = el('p', 'original', item.textZh);
    orig.lang = 'zh-CN';
    orig.hidden = !item.showOrig;
    var tg = el('button', 'link-btn', item.showOrig ? L.hideOriginal : L.showOriginal);
    tg.type = 'button';
    tg.setAttribute('aria-expanded', item.showOrig ? 'true' : 'false');
    tg.addEventListener('click', function () {
      item.showOrig = !item.showOrig;
      orig.hidden = !item.showOrig;
      tg.textContent = item.showOrig ? L.hideOriginal : L.showOriginal;
      tg.setAttribute('aria-expanded', item.showOrig ? 'true' : 'false');
      save();
    });
    tr.appendChild(tg);
    hb.appendChild(tr);
    hb.appendChild(orig);
  }
  h.appendChild(hb);
  return h;
}

function dial(n) {
  // 手机上打开拨号界面（系统会先让住客确认），不在页面里替住客拨出
  var a = document.createElement('a');
  a.href = 'tel:' + n;
  a.click();
}

function renderUrgent(item) {
  var L = T();
  var c = el('section', 'urgent-card');
  c.setAttribute('role', 'alert');
  var K = L.urgentKinds[item.type || 'medical'];
  c.appendChild(el('h3', null, K.big));
  var call = el('button', 'btn btn--alert urgent-call', K.call);
  call.type = 'button';
  call.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>');
  call.addEventListener('click', function () { dial(K.n); });
  c.appendChild(call);
  var other = el('div', 'urgent-other');
  K.other.forEach(function (pair) {
    var ob = el('button', 'btn urgent-small', pair[1]);
    ob.type = 'button';
    ob.addEventListener('click', function () { dial(pair[0]); });
    other.appendChild(ob);
  });
  c.appendChild(other);
  c.appendChild(el('p', 'urgent-desk', L.urgentDesk));
  return c;
}

function renderError(item) {
  var L = T();
  var p = el('p', 'notice notice--error', L.err[item.code] || L.err.server);
  if (item.retry && !item.retried) {
    var b = el('button', 'retry', L.retry);
    b.type = 'button';
    b.addEventListener('click', function () {
      if (state.busy && item.retry.type === 'chat') return;
      item.retried = true;
      b.remove();
      runRetry(item.retry);
    });
    p.appendChild(document.createTextNode(' '));
    p.appendChild(b);
  }
  return p;
}

function renderItem(item) {
  var L = T();
  var node;
  if (item.kind === 'guest') {
    node = el('div', 'msg guest');
    node.appendChild(el('div', 'bubble', guestText(item)));
  } else if (item.kind === 'bot') node = renderBot(item);
  else if (item.kind === 'botText') {
    node = el('div', 'msg bot');
    node.appendChild(el('div', 'identity', L.botWho));
    node.appendChild(el('div', 'bubble', L[item.key]));
  } else if (item.kind === 'notice') node = el('p', 'notice', L[item.key]);
  else if (item.kind === 'error') node = renderError(item);
  else if (item.kind === 'status') node = renderStatus(item);
  else if (item.kind === 'staff') node = renderStaff(item);
  else if (item.kind === 'closed') node = el('p', 'notice notice--closed', L.closed);
  else if (item.kind === 'urgent') node = renderUrgent(item);
  else node = el('div');
  item.node = node;
  return node;
}

function replaceNode(item) {
  var old = item.node;
  var fresh = renderItem(item);
  if (old && old.parentNode) old.parentNode.replaceChild(fresh, old);
}

function render(full) {
  var thread = $('thread');
  if (full) {
    thread.textContent = '';
    state.rendered = 0;
  }
  for (var i = state.rendered; i < state.items.length; i++) {
    var node = renderItem(state.items[i]);
    if (!full) node.classList.add('enter');
    thread.appendChild(node);
  }
  state.rendered = state.items.length;
  var chatting = state.items.length > 0 && !state.browsing;
  $('home').hidden = chatting;
  if (chatting && !full) delete $('app').dataset.languageChange;
  $('resume').hidden = !state.items.length;
  $('dialogue').hidden = !chatting;
  document.body.classList.toggle('has-chat', chatting);
  updateRelated();
  save();
  if (full && !chatting) return;
  var sc = $('scroll');
  // 助手回答出现时把这一问的住客气泡顶到上面，从开头读；别的东西出现时滚到底
  var anchor = null;
  var lastIdx = state.items.length - 1;
  var last = state.items[lastIdx];
  if (state.urgent && last && last.kind !== 'staff' && last.kind !== 'guest') {
    for (var k = lastIdx; k >= 0; k--) {
      if (state.items[k].kind === 'urgent') { anchor = state.items[k].node; break; }
    }
  } else if (last && last.kind === 'bot') {
    for (var j = lastIdx - 1; j >= 0; j--) {
      if (state.items[j].kind === 'guest') {
        anchor = state.items[j].node;
        break;
      }
    }
  }
  requestAnimationFrame(function () {
    if (!chatting) { sc.scrollTop = 0; return; }
    if (anchor) {
      // 用 offsetTop 算，避开淡入动画的位移
      var top = 0;
      var n = anchor;
      while (n && n !== sc && n !== sc.offsetParent) {
        top += n.offsetTop;
        n = n.offsetParent;
      }
      if (n !== sc) top -= sc.offsetTop;
      sc.scrollTop = Math.max(0, top - document.querySelector('.chat-nav').offsetHeight - 16);
    } else sc.scrollTop = sc.scrollHeight;
  });
}

/* ---------- 问答：POST /api/chat（SSE） ---------- */
function setBusy(on) {
  state.busy = on;
  $('sendBtn').disabled = on;
  $('sendBtn').setAttribute('aria-disabled', on ? 'true' : 'false');
}

function ask(key) {
  if (state.busy) return;
  var text = T().q[key];
  add({ kind: 'guest', text: text });
  chat(text, key);
}

function chat(text, key) {
  setBusy(true);
  var bot = add({ kind: 'bot', raw: '', done: false, key: key || null, lang: state.lang, mid: 'm' + Date.now().toString(36) });
  var frame = 0;
  var failed = null;
  function paint() {
    frame = 0;
    if (!bot.textNode || !bot.node) return;
    if (bot.textNode.querySelector('.typing') && !bot.raw) return;
    fillAnswer(bot.textNode, bot);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  API.chatStream({ sessionId: API.sessionId(), lang: state.lang, text: text }, function (evt) {
    if (!evt || !evt.type) return;
    if (evt.type === 'text' && typeof evt.delta === 'string') {
      bot.raw += evt.delta;
      schedule();
    } else if (evt.type === 'basis' && Array.isArray(evt.items)) {
      bot.basis = evt.items;
    } else if (evt.type === 'card' && evt.card && evt.card.kind === 'offer-handoff') {
      bot.offer = true;
    } else if (evt.type === 'error') {
      failed = { message: evt.message, retryable: evt.retryable !== false };
    }
  }).then(function (res) {
    var code = null;
    if (res.status === 429) code = 'busy';
    else if (res.status === 409) code = 'conflict';
    else if (res.status === 413) code = 'tooLong';
    else if (res.status >= 400 || failed) code = 'server';
    else if (!res.done) code = 'cut';
    finish(code, code === 'tooLong' ? false : failed ? failed.retryable : true);
  }, function (err) {
    finish(err.kind === 'timeout' ? 'timeout' : 'network', true);
  });

  function finish(code, retryable) {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    bot.done = true;
    setBusy(false);
    var idx = state.items.indexOf(bot);
    if (code && !bot.raw.replace(MARK, '').trim()) {
      // 一个字都没出：把这条回答换成错误行
      if (code === 'cut') code = 'network';
      var errItem = { kind: 'error', code: code, retry: retryable ? { type: 'chat', text: text, key: key } : null };
      if (idx >= 0) {
        state.items[idx] = errItem;
        var old = bot.node;
        var fresh = renderItem(errItem);
        if (old && old.parentNode) old.parentNode.replaceChild(fresh, old);
      }
      render();
      return;
    }
    if (bot.basis && bot.basis.some(function (x) { return x.type === 'history'; }) && !state.photoShown && key === 'history') {
      bot.photo = true;
      state.photoShown = true;
    }
    if (idx >= 0) replaceNode(bot);
    if (code) add({ kind: 'error', code: code === 'cut' ? 'cut' : code, retry: retryable && code !== 'cut' ? { type: 'chat', text: text, key: key } : null });
    else {
      updateRelated();
      save();
    }
  }
}

function runRetry(r) {
  if (r.type === 'chat') chat(r.text, r.key);
  else if (r.type === 'handoff') sendHandoff(r.payload, r.after);
  else if (r.type === 'message') sendGuestMessage(r.text);
}

function updateRelated() {
  const host = $('follow');
  host.replaceChildren();
  const last = state.items[state.items.length - 1];
  if (!last || state.busy || state.handoffId || state.urgent || last.kind !== 'bot' || !last.done) return;
  host.append(el('p', null, T().follow));
  for (const key of RELATED[last.key] || ['checkin', 'museum', 'nearby']) {
    const btn = el('button', 'suggest', T().q[key]);
    btn.type = 'button';
    btn.onclick = () => ask(key);
    host.append(btn);
  }
}

function onSubmit(ev) {
  ev.preventDefault();
  var input = $('ask');
  var raw = input.value.trim();
  if (!raw) { input.focus(); return; }
  var kind = urgentKind(raw);
  // 转接期间的留言、紧急求助不等回答结束
  if (state.busy && !state.handoffId && !kind) return;
  input.value = '';
  $('sendBtn').classList.add('sending');
  setTimeout(() => $('sendBtn').classList.remove('sending'), 360);
  var r = redact(raw);
  var clean = r.parts.join(DOTS);
  add(r.hit ? { kind: 'guest', parts: r.parts } : { kind: 'guest', text: raw });
  if (r.hit) add({ kind: 'notice', key: 'redactNotice' });

  if (kind) {
    // 紧急：不问模型，直接给电话并加急通知前台（转接中就把那一单升级）
    startUrgent(kind, clean);
    return;
  }
  if (state.handoffId) {
    sendGuestMessage(clean);
    return;
  }
  chat(clean, null);
}

/* ---------- 转前台 ---------- */
function sendGuestMessage(text) {
  var sid = API.sessionId();
  API.fetchJSON('/api/session/' + encodeURIComponent(sid) + '/message', { body: { text: text } }).then(function (res) {
    if (res.ok) return;
    if (res.status === 409) {
      // 前台刚结束了这一单（CONTRACT 8.6）：拉一次收件箱让页面显示结束，再把这句交给助手回答
      pollInbox(true).then(function () {
        if (!state.handoffId && !state.busy) chat(text, null);
        else add({ kind: 'error', code: 'message', retry: { type: 'message', text: text } });
      });
      return;
    }
    add({ kind: 'error', code: res.status === 429 ? 'busy' : res.status === 413 ? 'tooLong' : 'message', retry: res.status === 413 ? null : { type: 'message', text: text } });
  }, function () {
    add({ kind: 'error', code: 'message', retry: { type: 'message', text: text } });
  });
}

/* after：'normal' | 'urgent'，决定成功后状态卡怎么画 */
function sendHandoff(payload, after) {
  if (after === 'normal') state.sheetBusy = true;
  return API.fetchJSON('/api/handoff', { body: payload }).then(function (res) {
    state.sheetBusy = false;
    if (!res.ok || !res.data || !res.data.escalationId) {
      add({ kind: 'error', code: res.status === 429 ? 'busy' : 'handoff', retry: { type: 'handoff', payload: payload, after: after } });
      return;
    }
    var id = res.data.escalationId;
    var same = state.handoffId === id;
    var urgent = after === 'urgent';
    // 普通单升级为加急：旧卡改成「已改为加急处理」，再出一张加急卡；已经是加急单就只追加内容
    if (urgent && state.handoffId && !state.handoffUrgent) setStatus(state.handoffId, 'upgraded');
    var needCard = !same || (urgent && !state.handoffUrgent);
    state.handoffId = id;
    if (urgent) state.handoffUrgent = true;
    if (needCard) add({ kind: 'status', urgent: urgent, hid: id, phase: 'wait' });
    updatePlaceholder();
    save();
    startPolling(true);
  }, function () {
    state.sheetBusy = false;
    add({ kind: 'error', code: 'handoff', retry: { type: 'handoff', payload: payload, after: after } });
  });
}

function startUrgent(kind, words, room) {
  kind = kind || 'medical';
  state.urgent = true;
  add({ kind: 'urgent', type: kind });
  add({ kind: 'botText', key: 'urgentReply' });
  sendHandoff({ sessionId: API.sessionId(), lang: state.lang, room: room || '', note: words || '', urgent: true, kind: kind }, 'urgent');
}

/* 状态卡：wait → taken（第一条回复）→ closed；被加急升级的旧卡改成 upgraded */
function setStatus(id, phase) {
  var changed = false;
  state.items.forEach(function (it) {
    if (it.kind !== 'status' || it.hid !== id) return;
    if (it.phase === 'upgraded' || it.phase === 'closed' || it.phase === phase) return;
    if (phase === 'taken' && it.phase !== 'wait') return;
    it.phase = phase;
    changed = true;
    replaceNode(it);
  });
  if (changed) save();
}

/* ---------- 轮询前台回复：每 3 秒，页面隐藏时暂停，结束后停 ---------- */
function startPolling(now) {
  stopPolling();
  if (!state.handoffId || document.hidden) return;
  poll.timer = setInterval(function () { pollInbox(); }, 3000);
  if (now) pollInbox();
}
function stopPolling() {
  clearInterval(poll.timer);
  poll.timer = null;
}

function pollInbox(force) {
  if ((poll.inflight && !force) || !state.handoffId) return Promise.resolve();
  poll.inflight = true;
  var sid = API.sessionId();
  return API.fetchJSON('/api/session/' + encodeURIComponent(sid) + '/inbox', { timeout: 8000 }).then(function (res) {
    poll.inflight = false;
    if (res.ok && res.data) onInbox(res.data);
  }, function () {
    poll.inflight = false; // 断网就等下一轮
  });
}

function onInbox(data) {
  var esc = data.escalation;
  var id = state.handoffId;
  if (!esc || !id || esc.id !== id) return;
  // replies 是这个会话所有单的前台回复（CONTRACT 8.5），按 id 全局去重
  var seen = {};
  state.items.forEach(function (it) { if (it.kind === 'staff') seen[it.id] = 1; });
  (data.replies || []).forEach(function (r) {
    if (!r || seen[r.id]) return;
    seen[r.id] = 1;
    setStatus(id, 'taken');
    add({ kind: 'staff', hid: id, id: r.id, text: r.text, textZh: r.textZh, at: r.at, auto: r.auto || '' });
  });
  if (esc.status === 'answered') setStatus(id, 'taken');
  if (esc.status === 'closed') {
    setStatus(id, 'closed');
    stopPolling();
    state.handoffId = null;
    state.handoffUrgent = false;
    state.urgent = false;
    add({ kind: 'closed' });
    // 前台的结束语里已经说了「住客助手一直在线」，就不再补这一句
    var bye = (data.replies || []).some(function (r) { return r && r.auto === 'bye'; });
    if (!bye) add({ kind: 'botText', key: 'anythingElse' });
    updatePlaceholder();
  }
}

function openSheet() {
  if (state.handoffId) {
    state.browsing = false;
    render();
    $('ask').focus();
    toast(T().stayActive);
    return;
  }
  $('sheetWrap').showModal();
  $('sheetTitle').focus({ preventScroll: true });
}
function dismissDialog(dialog) {
  if (dialog.classList.contains('closing')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dialog.close();
    return;
  }
  dialog.classList.add('closing');
  setTimeout(() => {
    dialog.classList.remove('closing');
    dialog.close();
  }, 180);
}
function closeSheet() {
  dismissDialog($('sheetWrap'));
}
function onSheetSubmit(ev) {
  ev.preventDefault();
  if (state.sheetBusy) return;
  var room = redact($('room').value.trim());
  var note = redact($('note').value.trim());
  $('sheetWrap').close();
  $('sheet').reset();
  if (room.hit || note.hit) add({ kind: 'notice', key: 'redactNotice' });
  var message = note.parts.join(DOTS);
  var roomText = room.parts.join(DOTS);
  var kind = urgentKind(message);
  if (kind) {
    add({ kind: 'guest', text: message });
    startUrgent(kind, message, roomText);
    return;
  }
  state.browsing = false;
  render();
  sendHandoff({ sessionId: API.sessionId(), lang: state.lang, room: roomText, note: message, urgent: false }, 'normal');
}

/* ---------- 语言、主题 ---------- */
function applyText() {
  var L = T();
  document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-CN';
  document.title = L.title + ' · ' + L.demo;
  document.querySelectorAll('[data-t]').forEach(function (n) {
    n.textContent = L[n.getAttribute('data-t')];
  });
  $('langBtn').setAttribute('aria-label', L.langLabel);
  $('langBtn').setAttribute('data-lang', state.lang);
  $('sendBtn').setAttribute('aria-label', L.send);

  $('quick').setAttribute('aria-label', L.quickLabel);
  updatePlaceholder();
  updateThemeBtn();

  var quick = $('quick');
  quick.textContent = '';
  L.quick.forEach(function (q, i) {
    var b = el('button', 'chip');
    b.setAttribute('aria-label', L.menus[i] + ' · ' + q[1]);
    b.style.setProperty('--i', i);
    b.append(sketch(q[0]), el('span', null, L.menus[i]));
    b.type = 'button';
    b.addEventListener('click', function () {
      if (state.handoffId) { state.browsing = false; render(); toast(T().stayActive); }
      else if (state.busy) { state.browsing = false; render(); }
      else ask(q[0]);
    });
    quick.appendChild(b);
  });
  $('dismiss').setAttribute('aria-label', L.close);
  $('stay').setAttribute('aria-label', L.glanceTitle);
  for (const key of ['glance', 'venues', 'hours']) {
    const host = $(key);
    host.replaceChildren();
    for (const row of L[key]) {
      const d = el(key === 'hours' ? 'span' : 'div', 'glance-row');
      d.append(el(key === 'hours' ? 'span' : 'dt', null, row[0]), el(key === 'hours' ? 'b' : 'dd', null, row[1]));
      host.appendChild(d);
    }
  }
}

function updatePlaceholder() {
  $('ask').placeholder = state.handoffId ? T().placeholderDesk : T().placeholder;
  $('ask').setAttribute('aria-label', $('ask').placeholder);
  $('deskBtn').querySelector('span').textContent = state.handoffId ? T().deskActive : T().deskBtn;
  $('deskBtn').classList.toggle('active', !!state.handoffId);
}

function updateThemeBtn() {
  var theme = window.BagongTheme ? BagongTheme.get().theme : 'day';
  $('themeBtn').setAttribute('aria-label', theme === 'day' ? T().toNight : T().toDay);
}

function setLang(lang) {
  $('app').dataset.languageChange = '';
  state.lang = lang;
  try {
    var u = new URL(location.href);
    u.searchParams.set('lang', lang);
    history.replaceState(null, '', u);
  } catch (e) {}
  applyText();
  render(true);
}

/* ---------- 启动 ---------- */
function init() {
  var saved = restore();
  var urlLang = params.get('lang');
  state.lang = urlLang === 'en' || urlLang === 'zh' ? urlLang : saved && saved.lang === 'en' ? 'en' : 'zh';
  // 刷新后：转接还开着就直接回到对话，否则先回首页，可点「继续上次对话」
  state.browsing = state.items.length > 0 && !state.handoffId;
  applyText();
  $('form').addEventListener('submit', onSubmit);
  $('deskBtn').addEventListener('click', openSheet);
  $('langBtn').addEventListener('click', function () {
    setLang(state.lang === 'zh' ? 'en' : 'zh');
  });
  $('themeBtn').addEventListener('click', function () {
    BagongTheme.toggle();
  });
  document.addEventListener('bagong:theme', updateThemeBtn);
  $('sheet').addEventListener('submit', onSheetSubmit);
  $('sheetCancel').addEventListener('click', closeSheet);
  $('return').onclick = () => {
    state.browsing = true;
    delete $('app').dataset.languageChange;
    render();
  };
  $('resume').onclick = () => { state.browsing = false; render(); };
  $('details').onclick = $('stay').onclick = () => { $('guide').showModal(); };
  $('dismiss').onclick = () => dismissDialog($('guide'));
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('cancel', e => { e.preventDefault(); dismissDialog(dialog); });
    dialog.addEventListener('click', e => {
      if (e.target === dialog) dismissDialog(dialog);
    });
  }
  $('sheetWrap').addEventListener('close', () => {
    if (!$('sheetWrap').open) $('sheet').reset();
  });
  if (window.visualViewport) {
    const view = window.visualViewport;
    function adaptHeight() {
      if (view.scale === 1) $('app').style.height = view.height + 'px';
    }
    view.addEventListener('resize', adaptHeight);
    adaptHeight();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopPolling();
    else startPolling(true);
  });
  render(true);
  if (state.handoffId) startPolling(true);
}

init();
