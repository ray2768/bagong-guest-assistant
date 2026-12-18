/* 巴公房子住客助手 · 住客页原型（不接后端，对话是写死的示例） */

/* ---------- 界面文字：中英文全部在这里 ---------- */
var SRC = {
  banov: { title: '武汉风貌巴公邸酒店官网首页（2026-12-18 查）', titleEn: 'Hotel Banov Townscape Wuhan — official website (checked 18 Dec 2026)', url: 'http://www.hotelbanov.com/' },
  xinhua: { title: '武汉启动“汉口历史风貌区”改造（新华网，2020-11-30）', url: 'https://www.xinhuanet.com/politics/2020-11/30/c_1126803986.htm' },
  cjrb2022: { title: '巴公房子复活记（武汉市人民政府门户网站转载长江日报，2022-05-25）', url: 'https://www.wuhan.gov.cn/sy/whyw/202205/t20220525_1976737.shtml' },
  cctv2024: { title: '百年巴公房子变身酒店对外开放（央视网转长江日报，2024-12-07）', url: 'https://local.cctv.com/2024/12/07/ARTISz6yB2Q4mo5FYusFKbsx241207.shtml' },
  cri2021: { title: '巴公房子改造进入收尾阶段（国际在线湖北，2021-10-12）', url: 'https://hb.cri.cn/2021-10-12/397fb7a5-4995-6487-decc-ccc11e936773.html' },
  writer2026: { title: '三岔口的巴公房子（中国作家网，2026-02-05，原载长江日报）', url: 'https://www.chinawriter.com.cn/n1/2026/0205/c404019-40660192.html' },
  fangzhi: { title: '百姓摄影·巴公房子（武汉地方志数字方志馆，作者董玉梅）', url: 'https://szfzg.wuhan.gov.cn/book/dfz/bookall/id/727/category_id/210309.html' },
};

var TEXT = {
  zh: {
    title: '巴公房子住客助手',
    demo: '演示版',
    toDay: '切换到日间版',
    toNight: '切换到夜间版',
    langLabel: '切换语言（当前中文）',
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
    pending: '待酒店确认',
    photoCredit: '实景照片 · Photo: Windmemories / CC BY-SA 4.0',
    photoAlt: '巴公房子街角实景照片',
    staffWho: '前台 · 人工',
    botWho: '住客助手',
    translated: '由中文翻译 · ',
    showOriginal: '看原文',
    hideOriginal: '收起原文',
    sheetTitle: '转给前台',
    sheetSub: '前台会看到本次对话和摘要。本页仅模拟转接。',
    roomLabel: '房号（选填）',
    noteLabel: '补充一句（选填）',
    sheetFine: '不需要填姓名和证件信息。',
    sheetCancel: '先不用',
    sheetSend: '转给前台',
    askDesk: '转前台',
    askDeskConfirm: '转前台确认',
    statusWaiting: '模拟转接中，等待前台回复。',
    statusUrgent: '模拟加急转接中。',
    statusTaken: '前台已接手，正在处理。',
    statusHint: '着急的话，也可以直接打前台电话 {tel}。',
    statusTel: '027-5932 5588',
    statusUpgraded: '已改为加急处理。',
    statusClosed: '这次转接已结束。',
    closed: '前台已结束本次服务。',
    anythingElse: '还有别的需要随时问我。',
    fallback: '演示版还不能回答这个问题。您可以选择下方的问题，或转前台咨询。',
    redactNotice: '为保护隐私，证件号码已自动隐去，不会被保存。',
    hidden: '（已隐去）',
    urgentKinds: {
      medical: { n: '120', big: '请先拨打急救电话 120', call: '拨打 120', other: [['119', '火警 119'], ['110', '报警 110']] },
      fire: { n: '119', big: '请先拨打火警电话 119', call: '拨打 119', other: [['120', '急救 120'], ['110', '报警 110']] },
      danger: { n: '110', big: '请先拨打报警电话 110', call: '拨打 110', other: [['120', '急救 120'], ['119', '火警 119']] },
    },
    urgentStaffReply: '模拟回复 · 前台已收到这条加急请求。',
    urgentDesk: '演示模式，未实际拨号或通知前台。',
    dialToast: '原型：这里会拨打 {n}',
    quick: [
      ['checkin', '几点入住和退房？'],
      ['breakfast', '早餐几点、在哪吃？'],
      ['wifi', 'Wi-Fi 怎么连？'],
      ['nearby', '附近有什么好逛的？'],
      ['metro', '去地铁站怎么走？'],
      ['history', '这栋楼有什么故事？'],
    ],
    genericReply:'您好，您的留言已收到，我们会尽快为您处理。',
    q: {
      museum:'万里茶道展览馆什么时候开放？', gym:'酒店有游泳池或健身房吗？', location:'酒店的地址和电话是什么？', restaurant:'巴公小酒馆在哪里？',
      checkin: '几点可以入住？几点退房？',
      breakfast: '早餐几点、在哪吃？',
      wifi: 'Wi-Fi 怎么连？',
      nearby: '附近有什么好逛的？',
      metro: '去地铁站怎么走？',
      history: '这栋楼有什么故事？',
      disputed: '这栋楼是哪年开始建的？',
      unknown: '酒店有 SPA 吗？',
      idcard: '我护照号 E12345678，帮我先登记入住',
      handoff: '我房间空调声音很大，能派人来看看吗？',
      urgent: '我朋友晕倒了！',
    },
    a: {
      museum:'万里茶道展览馆在大巴公 1 楼，周二至周日 10:00–17:00 开放，周一休馆。您可以通过酒店微信公众号预约参观。',
      gym:'酒店暂未配备游泳池。4 楼的健身房全天开放，住客可以免费使用。',
      location:'武汉风貌巴公邸酒店位于武汉市江岸区洞庭街 73 号，联系电话是 027-5932 5588。',
      restaurant:'巴公小酒馆（Le Marchand）在 1 楼，主打西式融合料理。您也可以在小巴公中庭的户外用餐区就座。',
      checkin: '入住时间是 15:00 以后，退房是 12:00 以前。前台 24 小时有人，办理入住时需要交押金。想提前入住或晚一点退房，要看当天的房态，我可以帮你转前台问。',
      breakfast: '早餐是单点的，中式西式都有。工作日 7:00–10:00，周末 7:00–10:30。房价不含早餐的话，按点的菜收费。',
      breakfastPlace: '用餐地点在巴公小酒馆。',
      wifi: '客房和公共区域都有免费 Wi-Fi。网络名是 Bagong-Guest，密码印在房卡套内侧。连不上的话，我帮你转前台。',
      nearby: '出门就是黎黄陂路历史街区，可以慢慢看老建筑。往江边走是汉口江滩。江汉路步行街约 1.2 公里，步行 17 分钟左右，吃饭逛街的地方最多。',
      metro: '最近的两个地铁站差不多远：大智路站（1 号线、6 号线）B 出口，江汉路站（2 号线、6 号线）C 出口，走过来都是约 1 公里、17 分钟左右。门口还有鄱阳街兰陵路公交站，步行 1 分钟。',
      history: [
        '巴公房子 1910 年建成，据新华社等报道，由俄国茶商巴诺夫兄弟出资建造（两人的身份和关系，研究者有不同看法）。', 1,
        ' 它是一栋红砖的三角形公寓楼，分「大巴公」和「小巴公」两座，中间围出一个三角形天井。', 2,
        ' 这里原是汉口最大的高等公寓，', 2,
        ' 后来住过 200 多户人家，2016 年腾退。', 3,
        ' 2020 年 11 月开始修缮，', 4,
        ' 原有的 10 座木楼梯都保留了下来，缺损的部件照原样补配；2024 年 12 月作为酒店重新开门。', 3,
      ],
      disputed: [
        '哪年建成是清楚的：1910 年。哪年开工有两种说法：酒店官网和长江日报 2022 年的报道都写 1901 年始建，', 1, 2,
        ' 2026 年的一篇文章写 1909 年。', 3,
        ' 还有资料提到 1901 年前后是买地的时间。', 4,
        ' 目前没有更确切的资料，我就不替它下结论了。',
      ],
      unknown: '我手头的资料里没有 SPA 这一项，不想随口答错。官网列出的设施有 4 楼的 24 小时健身房、屋顶花园和 1910 Bar，1 楼的巴公小酒馆、咖啡厅和万里茶道展览馆。要不要我帮你转前台确认？',
      idcard: '证件信息我这里不接收，也不会保存，刚才那串号码已经隐去了。入住登记请到前台，出示证件原件就行，前台 24 小时有人。入住时间是 15:00 以后。',
      handoff: '抱歉影响你休息了。这个需要工作人员处理，我帮你转给前台好吗？',
      urgent: '本页仅模拟紧急转接。如有紧急情况，请使用电话直接求助。',
      handoffPlain: '好的，点下面的按钮就能把这段对话转给前台。',
    },
    basis: {
      checkin: ['public', '订房平台酒店页，2026-12-17 查'],
      breakfast: ['public', '订房平台酒店页，2026-12-17 查'],
      breakfastPlace: ['sample', '用餐地点 · 待酒店确认'],
      wifi: ['sample', '待酒店确认'],
      nearby: ['public', '酒店官网和公开地图，2026-12-18 查'],
      metro: ['public', '酒店官网，2026-12-18 查'],
      unknown: ['public', '设施清单：酒店官网，2026-12-18 查'],
    },
    staffReply: '您好，工程师傅 10 分钟内到您房间，请稍等。',
  },

  en: {
    title: 'Bagong House Guest Assistant',
    demo: 'Demo',
    toDay: 'Switch to day theme',
    toNight: 'Switch to night theme',
    langLabel: 'Switch to Chinese',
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
    pending: 'To be confirmed by the hotel',
    photoCredit: 'Photo: Windmemories / CC BY-SA 4.0',
    photoAlt: 'Photo of the Bagong House street corner',
    staffWho: 'Front desk · Staff',
    botWho: 'Guest assistant',
    translated: 'Translated from Chinese · ',
    showOriginal: 'Show original',
    hideOriginal: 'Hide original',
    sheetTitle: 'Send to the front desk',
    sheetSub: 'The desk can see this chat and its summary. This is a simulated request.',
    roomLabel: 'Room number (optional)',
    noteLabel: 'Anything to add? (optional)',
    sheetFine: 'No name or ID needed.',
    sheetCancel: 'Not now',
    sheetSend: 'Send',
    askDesk: 'Front desk',
    askDeskConfirm: 'Check with the front desk',
    statusWaiting: 'Demo request sent. Waiting for the front desk.',
    statusUrgent: 'Simulating an urgent request.',
    statusTaken: 'The front desk has picked this up.',
    statusHint: 'In a hurry? You can also call the front desk on {tel}.',
    statusTel: '+86 27 5932 5588',
    statusUpgraded: 'Upgraded to urgent.',
    statusClosed: 'This request is closed.',
    closed: 'The front desk has closed this request.',
    anythingElse: 'I’m here if you need anything else.',
    fallback: 'This demo covers a few common questions. Try one below or contact the front desk.',
    redactNotice: 'For your privacy, the ID number was hidden automatically and is not stored.',
    hidden: ' (hidden)',
    urgentKinds: {
      medical: { n: '120', big: 'Call 120 for an ambulance now', call: 'Call 120', other: [['119', 'Fire 119'], ['110', 'Police 110']] },
      fire: { n: '119', big: 'Call 119 for the fire service now', call: 'Call 119', other: [['120', 'Ambulance 120'], ['110', 'Police 110']] },
      danger: { n: '110', big: 'Call 110 for the police now', call: 'Call 110', other: [['120', 'Ambulance 120'], ['119', 'Fire 119']] },
    },
    urgentStaffReply: 'Simulated reply · Your urgent request has arrived at the desk.',
    urgentDesk: 'Demo only. No calls or real alerts have been made.',
    dialToast: 'Prototype: this would call {n}',
    quick: [
      ['checkin', 'Check-in and check-out times'],
      ['breakfast', 'Breakfast hours'],
      ['wifi', 'How do I get on Wi\u2011Fi?'], // 不断行的连字符
      ['nearby', 'What’s nearby?'],
      ['metro', 'Nearest metro'],
      ['history', 'The story of this building'],
    ],
    genericReply:'Thank you for your message. We’ll look into it shortly.',
    q: {
      museum:'When can I visit the Tea Road exhibition?', gym:'Do you have a pool or gym?', location:'What’s the hotel address and phone number?', restaurant:'Where is Le Marchand?',
      checkin: 'What time is check-in and check-out?',
      breakfast: 'When and where is breakfast?',
      wifi: 'How do I get on Wi-Fi?',
      nearby: 'What’s nearby?',
      metro: 'How do I get to the metro?',
      history: 'What’s the story of this building?',
      disputed: 'When did construction start?',
      unknown: 'Does the hotel have a spa?',
      idcard: 'My passport number is E12345678, can you check me in?',
      handoff: 'The air conditioner in my room is really loud. Could someone take a look?',
      urgent: 'My friend just collapsed!',
    },
    a: {
      museum:'The Tea Road exhibition is on the ground floor of Big Bagong. It’s open Tuesday to Sunday from 10 am to 5 pm. You can book a visit through the hotel’s WeChat account.',
      gym:'There’s no pool at the hotel. Guests have free access to the 24-hour gym on the fourth floor.',
      location:'Hotel Banov Townscape Wuhan is at 73 Dongting Street, Jiang’an District, Wuhan. You can reach the front desk on +86 27 5932 5588.',
      restaurant:'Le Marchand is the bistro on the ground floor. It serves modern Western fusion cuisine, with outdoor seating in the Little Bagong courtyard.',
      checkin: 'Check-in is from 3:00 pm and check-out is by 12:00 noon. The front desk is staffed around the clock, and a deposit is taken when you check in. Early check-in or late check-out depends on availability that day — I can ask the front desk for you.',
      breakfast: 'Breakfast is à la carte, with both Chinese and Western dishes. It’s served 7:00–10:00 am on weekdays and 7:00–10:30 am at weekends. If your rate doesn’t include breakfast, you pay for what you order.',
      breakfastPlace: 'It’s served in the bistro, Le Marchand.',
      wifi: 'Wi-Fi is free in the rooms and public areas. The network is “Bagong-Guest” and the password is printed inside your key-card sleeve. If it won’t connect, I can get the front desk to help.',
      nearby: 'Lihuangpi Road, a historic street of old Western-style buildings, is right outside the door — take your time and wander. Head toward the river for Hankou Riverside Park. Jianghan Road Pedestrian Street, with the most places to eat and shop, is about 1.2 km away, roughly a 17-minute walk.',
      metro: 'Two metro stations are about the same distance away: Dazhi Road Station (Lines 1 and 6), Exit B, and Jianghan Road Station (Lines 2 and 6), Exit C. Each is roughly 1 km, about a 17-minute walk. There’s also a bus stop, Poyang Street–Lanling Road, a minute from the door.',
      history: [
        'Bagong House was completed in 1910. According to Xinhua and other reports, it was built by the Banov (Panoff) brothers, Russian tea merchants — though researchers disagree about who exactly they were.', 1,
        ' It is a triangular red-brick apartment block in two parts, “Big Bagong” and “Little Bagong”, wrapped around a triangular courtyard.', 2,
        ' It was once the largest upscale apartment building in Hankou;', 2,
        ' later more than 200 households lived here, until they moved out in 2016.', 3,
        ' Restoration began in November 2020,', 4,
        ' keeping all ten of the original wooden staircases and replacing missing parts to match, and the building reopened as a hotel in December 2024.', 3,
      ],
      disputed: [
        'The completion date is clear: 1910. The start date is not. The hotel’s own website and a 2022 Changjiang Daily report both say construction began in 1901,', 1, 2,
        ' while a 2026 article gives 1909.', 3,
        ' One local-records entry suggests 1901 was roughly when the land was bought.', 4,
        ' I don’t know of a firmer source, so I’d rather not pick one.',
      ],
      unknown: 'A spa isn’t listed in the information I have, and I’d rather not guess. What the hotel does list: a 24-hour gym, a rooftop garden and the 1910 Bar on the 4th floor, plus the bistro Le Marchand, a café and the Tea Road exhibition on the ground floor. Would you like me to check with the front desk?',
      idcard: 'I can’t take ID details here, and nothing you typed was kept — that number has been hidden. To check in, just show your passport at the front desk; someone is there 24 hours a day. Check-in opens at 3:00 pm.',
      handoff: 'Sorry about that. This needs a member of staff — shall I pass it to the front desk?',
      urgent: 'This is a simulation. In an emergency, use your phone to call for help directly.',
      handoffPlain: 'Sure — tap the button below to pass this chat to the front desk.',
    },
    basis: {
      checkin: ['public', 'Hotel listing on a booking site, checked 17 Dec 2026'],
      breakfast: ['public', 'Hotel listing on a booking site, checked 17 Dec 2026'],
      breakfastPlace: ['sample', 'Where it’s served · to be confirmed by the hotel'],
      wifi: ['sample', 'To be confirmed by the hotel'],
      nearby: ['public', 'Hotel website and public maps, checked 18 Dec 2026'],
      metro: ['public', 'Hotel website, checked 18 Dec 2026'],
      unknown: ['public', 'Facilities list: hotel website, checked 18 Dec 2026'],
    },
    staffReply: 'Hello, our engineer will be at your room within 10 minutes. Thank you for your patience.',
  },
};

['zh','en'].forEach(function(lang) {
  const L = TEXT[lang];
  for (const key of ['museum','gym','location','restaurant']) L.basis[key] = L.basis.metro;
});
const RELATED = {
  checkin:['breakfast','wifi','gym'], breakfast:['restaurant','checkin','museum'], wifi:['checkin','breakfast','nearby'],
  nearby:['metro','museum','history'], metro:['location','nearby','museum'], history:['disputed','museum','nearby'],
  museum:['history','restaurant','metro'], disputed:['history','museum','nearby'], restaurant:['breakfast','museum','gym']
};
/* 出处编号 → 资料（两种语言共用，标题保留原文） */
var REFS = {
  history: [SRC.xinhua, SRC.cjrb2022, SRC.cctv2024, SRC.cri2021],
  disputed: [SRC.banov, SRC.cjrb2022, SRC.writer2026, SRC.fangzhi],
};

/* 转前台时给前台看的中文摘要 */
var SUMMARY = {
  handoff: { zh: '住客反映房间空调噪音大，希望有人上门检查。', en: '住客（英文）反映房间空调噪音大，希望有人上门检查。' },
  other: { zh: '住客请求人工协助。', en: '住客（英文）请求人工协助。' },
};

/* 自由输入要真的识别的两类 */
/* 紧急：优先级 着火 > 有危险 > 急病 */
var URGENT_KINDS = [
  ['fire', /着火|失火|起火|火灾|冒烟|烟雾|报警器|smoke alarm|fire alarm|on fire|there['’]?s a fire|a fire in|fire!|smoke/i],
  ['danger', /抢劫|打人|有人闯|闯进|被跟踪|威胁|报警|robbed|robbery|attacked|assault|break-in|broke in|threatened|call the police/i],
  ['medical', /晕倒|昏倒|昏迷|救命|急救|救护车|呼吸困难|喘不上气|胸口痛|心脏病|collapsed|unconscious|emergency!|ambulance|can['’]?t breathe|chest pain|heart attack|^help me!+$/i],
];
var URGENT_TAG = { medical: '急救', fire: '火警', danger: '报警' };
function urgentKind(text) {
  for (var i = 0; i < URGENT_KINDS.length; i++) if (URGENT_KINDS[i][1].test(text)) return URGENT_KINDS[i][0];
  return null;
}
var ID_PATTERNS = [
  /(?<![\dA-Za-z])\d(?:[ -]?\d){16}[ -]?[\dXx](?![\dA-Za-z])/g, // 18 位身份证号，数字间可夹空格或横杠
  /\b[A-Za-z]{1,2} ?\d{7,8}\b/g, // 护照号样式，字母和数字间可夹一个空格
  /(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]{6,}/g, // 6 位以上字母数字混合
];
var DOTS = '••••••••';

/* ---------- 状态 ---------- */
var params = new URLSearchParams(location.search);
var SCENES = ['home', ...Object.keys(TEXT.zh.q)];
var state = {
  lang: params.get('lang') === 'en' ? 'en' : 'zh',
  solo: params.get('solo') !== '0',
  browsing: false,
  items: [], // 对话记录，切语言时整段重画
  rendered: 0,
  handoffId: null, // 正在进行的转接
  urgent: false,
};
var channel = null;
try {
  channel = new BroadcastChannel('bagong-proto');
} catch (e) {}
var timers = [];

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

function redact(text) {
  var hit = false;
  ID_PATTERNS.forEach(function (re) {
    text = text.replace(re, function () {
      hit = true;
      return '\u0000';
    });
  });
  return { hit: hit, parts: text.split('\u0000') };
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

/* ---------- 对话记录 ---------- */
function add(item) {
  state.browsing = false;
  state.items.push(item);
  render();
}

function itemText(item, lang) {
  var L = TEXT[lang || state.lang];
  if (item.kind === 'guest') {
    if (item.key && item.redacted) return redact(L.q[item.key]).parts.join(DOTS + L.hidden);
    if (item.key) return L.q[item.key];
    if (item.redacted) return item.redacted.parts.join(DOTS + L.hidden);
    return item.text;
  }
  if (item.kind === 'bot') {
    var a = L.a[item.key];
    if (Array.isArray(a)) return a.filter(function (x) { return typeof x === 'string'; }).join('');
    return a + (item.key === 'breakfast' ? L.a.breakfastPlace : '');
  }
  return '';
}

function basisRow(kind, text) {
  var L = T();
  var row = el('div', 'basis');
  var tag = el('span', 'tag ' + (kind === 'public' ? 'tag--public' : 'tag--sample'), kind === 'public' ? L.tagPublic : L.tagSample);
  row.appendChild(tag);
  row.appendChild(el('span', 'basis-text', text));
  return row;
}

function renderBot(item) {
  var L = T();
  var wrap = el('div', 'msg bot');
  var b = el('div', 'bubble');
  var a = L.a[item.key];
  if (Array.isArray(a)) {
    a.forEach(function (part) {
      if (typeof part === 'string') b.appendChild(document.createTextNode(part));
      else {
        const ref = el('a','ref','[' + part + ']');
        ref.href = REFS[item.key][part-1].url;
        ref.target = '_blank';
        ref.rel = 'noopener noreferrer';
        b.appendChild(ref);
      }
    });
  } else if (item.key === 'breakfast') {
    var p = el('p', 'para');
    p.textContent = a;
    b.appendChild(p);
    b.appendChild(basisRow(L.basis.breakfast[0], L.basis.breakfast[1]));
    var p2 = el('p', 'para para--gap', L.a.breakfastPlace);
    b.appendChild(p2);
    b.appendChild(basisRow(L.basis.breakfastPlace[0], L.basis.breakfastPlace[1]));
  } else {
    b.appendChild(document.createTextNode(a));
  }
  if (item.key !== 'breakfast' && L.basis[item.key]) {
    b.appendChild(basisRow(L.basis[item.key][0], L.basis[item.key][1]));
  }
  if (REFS[item.key]) {
    var box = el('details', 'sources');
    box.appendChild(el('summary', 'sources-tab', L.tagSource + ' (' + REFS[item.key].length + ')'));
    var ol = el('ol');
    REFS[item.key].forEach(function (s, i) {
      var li = el('li');
      li.appendChild(el('b', 'num', String(i + 1)));
      var link = el('a', null, state.lang === 'en' && s.titleEn ? s.titleEn : s.title);
      link.href = s.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      li.appendChild(link);
      ol.appendChild(li);
    });
    box.appendChild(ol);
    b.appendChild(box);
  }
  if (item.key === 'history') {
    var fig = el('figure', 'photo');
    var img = el('img');
    img.src = 'assets/hero-photo.jpg';
    img.alt = L.photoAlt;
    img.loading = 'lazy';
    fig.appendChild(img);
    fig.appendChild(el('figcaption', null, L.photoCredit));
    b.appendChild(fig);
  }
  if (item.action) {
    var act = el('div', 'bubble-actions');
    var btn = el('button', 'btn btn--primary', item.action === 'confirm' ? L.askDeskConfirm : L.askDesk);
    btn.type = 'button';
    btn.addEventListener('click', openSheet);
    act.appendChild(btn);
    b.appendChild(act);
  }
  wrap.appendChild(el('div','identity',L.botWho));
  wrap.appendChild(b);
  return wrap;
}

function renderItem(item) {
  var L = T();
  if (item.kind === 'guest') {
    var g = el('div', 'msg guest');
    g.appendChild(el('div', 'bubble', itemText(item)));
    return g;
  }
  if (item.kind === 'bot') return renderBot(item);
  if (item.kind === 'botText') {
    var w = el('div', 'msg bot');
    w.appendChild(el('div','identity',L.botWho));
    w.appendChild(el('div', 'bubble', L[item.key] || L.a[item.key]));
    return w;
  }
  if (item.kind === 'notice') return el('p', 'notice', L[item.key]);
  if (item.kind === 'status') {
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
    item.node = s;
    return s;
  }
  if (item.kind === 'staff') {
    var h = el('div', 'msg staff');
    var who = el('div', 'who');
    who.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17h16"/><path d="M5.5 17a6.5 6.5 0 0 1 13 0"/><path d="M12 10.5V8.5"/><path d="M10.5 8.5h3"/><path d="M3 20h18"/></svg>';
    who.appendChild(document.createTextNode(L.staffWho));
    h.appendChild(who);
    var hb = el('div', 'bubble');
    hb.appendChild(el('p', 'para', state.lang === 'en' ? item.en : item.zh));
    if (state.lang === 'en') {
      var tr = el('p', 'translated');
      tr.appendChild(document.createTextNode(L.translated));
      var orig = el('p', 'original', item.zh);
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
      });
      tr.appendChild(tg);
      hb.appendChild(tr);
      hb.appendChild(orig);
    }
    h.appendChild(hb);
    return h;
  }
  if (item.kind === 'closed') return el('p', 'notice notice--closed', L.closed);
  if (item.kind === 'urgent') {
    var c = el('section', 'urgent-card');
    c.setAttribute('role', 'alert');
    var K = L.urgentKinds[item.type || 'medical'];
    c.appendChild(el('h3', null, K.big));
    var call = el('button', 'btn btn--alert urgent-call', K.call);
    call.type = 'button';
    call.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>');
    call.addEventListener('click', function () {
      toast(T().dialToast.replace('{n}', K.n));
    });
    c.appendChild(call);
    var other = el('div', 'urgent-other');
    K.other.forEach(function (pair) {
      var ob = el('button', 'btn urgent-small', pair[1]);
      ob.type = 'button';
      ob.addEventListener('click', function () {
        toast(T().dialToast.replace('{n}', pair[0]));
      });
      other.appendChild(ob);
    });
    c.appendChild(other);
    c.appendChild(el('p', 'urgent-desk', L.urgentDesk));
    return c;
  }
  return el('div');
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
  var sc = $('scroll');
  // 助手回答出现时把这一问的住客气泡顶到上面，从开头读；别的东西出现时滚到底
  var anchor = null;
  var lastIdx = state.items.length - 1;
  var last = state.items[lastIdx];
  if (state.urgent && last && last.kind!=='staff' && last.kind!=='guest') {
    for (var k=lastIdx;k>=0;k--) {
      if(state.items[k].kind==='urgent') {anchor=thread.children[k];break;}
    }
  } else if (last && last.kind === 'bot' && last.key !== 'urgent') {
    for (var j = lastIdx - 1; j >= 0; j--) {
      if (state.items[j].kind === 'guest') {
        anchor = thread.children[j];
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

/* ---------- 问答 ---------- */
function ask(key) {
  add({ kind: 'guest', key: key, redacted: key === 'idcard' });
  if (key === 'handoff') add({ kind: 'bot', key: 'handoff', action: 'handoff' });
  else if (key === 'unknown') add({ kind: 'bot', key: 'unknown', action: 'confirm' });
  else if (key === 'idcard') {
    add({ kind: 'notice', key: 'redactNotice' });
    add({ kind: 'bot', key: 'idcard' });
  } else if (key === 'urgent') startUrgent('medical', TEXT[state.lang].q.urgent);
  else add({ kind: 'bot', key: key });
}

// 只匹配本地已编写的问答，不把住客输入发送到网络。
function detectTopic(words) {
  const topics = [
    ['disputed',/开工|始建|开始建|start.*construct|construct.*start/i],
    ['museum',/展览|茶道|exhibition|museum|tea road/i],
    ['gym',/游泳|泳池|健身|gym|pool|fitness/i], ['unknown',/spa|水疗/i],
    ['wifi',/wi[\s‑-]?fi|无线|上网|网络/i],
    ['breakfast',/早餐|早饭|breakfast/i], ['restaurant',/小酒馆|餐厅|bistro|marchand|restaurant/i],
    ['metro',/地铁|公交|交通|metro|subway/i], ['location',/地址|电话|address|phone number/i],
    ['history',/建筑|故事|历史|建成|history|story|built/i],
    ['nearby',/周边|附近|逛|nearby|neighbou?rhood/i],
    ['checkin',/入住|退房|check[ -]?(in|out)/i],
    ['handoff',/空调.*(响|噪|吵|声音)|air cond.*(loud|nois)/i]
  ];
  return topics.find(([, pattern]) => pattern.test(words))?.[0];
}
function updateRelated() {
  const host = $('follow');
  host.replaceChildren();
  const last = state.items[state.items.length-1];
  if (!last || state.handoffId || state.urgent || !['bot','botText'].includes(last.kind)) return;
  host.append(el('p',null,T().follow));
  for (const key of RELATED[last.key] || ['checkin','museum','nearby']) {
    const btn = el('button', 'suggest', T().q[key]);
    btn.type='button';
    btn.onclick = () => ask(key);
    host.append(btn);
  }
}
function onSubmit(ev) {
  ev.preventDefault();
  var input = $('ask');
  var raw = input.value.trim();
  if (!raw) { input.focus(); return; }
  input.value = '';
  $('sendBtn').classList.add('sending');
  setTimeout(() => $('sendBtn').classList.remove('sending'),360);
  var r = redact(raw);
  var guest = { kind: 'guest', text: raw };
  if (r.hit) guest = { kind: 'guest', redacted: r };
  add(guest);

  var kind = urgentKind(raw);
  var isUrgent = !!kind;
  if (state.handoffId) {
    sendMsg({ type: 'guest-msg', id: state.handoffId, text: itemText(guest), textZh: state.lang === 'zh' ? itemText(guest) : itemText(guest, 'zh'), at: Date.now() });
    if (r.hit) add({ kind: 'notice', key: 'redactNotice' });
    // 普通转接期间说出紧急情况：照样先给急救电话，并将当前单加急
    if (isUrgent && !state.urgent) startUrgent(kind, itemText(guest, state.lang));
    else if (isUrgent) add({kind:'urgent',type:kind});
    return;
  }
  if (isUrgent) {
    if(r.hit) add({kind:'notice',key:'redactNotice'});
    startUrgent(kind, itemText(guest, state.lang));
    return;
  }
  if (r.hit) {
    add({ kind: 'notice', key: 'redactNotice' });
    add({ kind: 'bot', key: 'idcard' });
    return;
  }
  var hit = detectTopic(raw);
  if (hit) add({ kind: 'bot', key:hit, action:hit === 'unknown' ? 'confirm' : hit === 'handoff' ? 'handoff' : null });
  else add({ kind:'botText', key:'fallback' });
}

/* ---------- 转前台 ---------- */
function sendMsg(msg) {
  if (channel && !state.solo) channel.postMessage(msg);
}

function transcript() {
  return state.items
    .filter(function (it) {
      return it.kind === 'guest' || it.kind === 'bot' || it.kind === 'botText';
    })
    .map(function (it) {
      var who = it.kind === 'guest' ? 'guest' : 'bot';
      var text = it.kind === 'botText' ? T()[it.key] || T().a[it.key] : itemText(it);
      var zh = it.kind === 'botText' ? TEXT.zh[it.key] || TEXT.zh.a[it.key] : itemText(it, 'zh');
      if (it.kind === 'guest' && !it.key && !it.redacted) zh = it.text; // 自由输入，原型不翻译
      return { who: who, text: text, textZh: zh };
    });
}

function summaryKey() {
  for (let i=state.items.length-1;i>=0;i--) {
    const last = state.items[i];
    if (last.kind==='closed' || last.kind==='botText') break;
    if (last.kind==='bot') return last.key==='handoff' ? 'handoff' : 'other';
  }
  return 'other';
}

function startHandoff(room, note, urgent, summary) {
  clearTimers();
  if (urgent && state.handoffId) setStatus(state.handoffId, 'upgraded');
  var id = urgent && state.handoffId || 'H' + Date.now();
  state.handoffId = id;
  sendMsg({
    type: 'handoff',
    id: id,
    lang: state.lang,
    room: room || '',
    note: note || '',
    urgent: !!urgent,
    summaryZh: summary || SUMMARY[summaryKey()][state.lang],
    transcript: transcript(),
    at: Date.now(),
  });
  add({ kind: 'status', urgent: !!urgent, hid: id, phase: 'wait' });
  updatePlaceholder();
  if (state.solo && urgent) {
    timers.push(
      setTimeout(function () {
        onDeskReply({ id: id, textZh: TEXT.zh.urgentStaffReply, textEn: TEXT.en.urgentStaffReply });
      }, 2500)
    );
  } else if (state.solo) {
    const answer = summaryKey() === 'handoff' ? 'staffReply' : 'genericReply';
    timers.push(
      setTimeout(function () {
        onDeskReply({ id: id, textZh: TEXT.zh[answer], textEn: TEXT.en[answer] });
        timers.push(
          setTimeout(function () {
            onDeskClose({ id: id });
          }, 4000)
        );
      }, 2500)
    );
  }
}

function onDeskReply(m) {
  if (!state.handoffId || m.id !== state.handoffId) return;
  setStatus(m.id, 'taken');
  add({ kind: 'staff', zh: m.textZh, en: m.textEn });
}

function onDeskClose(m) {
  if (!state.handoffId || m.id !== state.handoffId) return;
  setStatus(m.id, 'closed');
  state.handoffId = null;
  state.urgent = false;
  add({ kind: 'closed' });
  add({ kind: 'botText', key: 'anythingElse' });
  updatePlaceholder();
}

/* 状态卡：wait → taken（第一条回复）→ closed */
function setStatus(id, phase) {
  state.items.forEach(function (it) {
    if (it.kind !== 'status' || it.hid !== id) return;
    if (it.phase === 'upgraded' || (phase === 'taken' && it.phase !== 'wait')) return;
    it.phase = phase;
    var old = it.node;
    if (old && old.parentNode) old.parentNode.replaceChild(renderItem(it), old);
  });
}

function clearTimers() {
  timers.forEach(clearTimeout);
  timers = [];
}

function startUrgent(kind, words, room) {
  kind = kind || 'medical';
  state.urgent = true;
  add({ kind: 'urgent', type: kind });
  add({ kind: 'bot', key: 'urgent' });
  startHandoff(room || '', '', true, '加急（' + URGENT_TAG[kind] + '）：住客说「' + (words || '') + '」');
}

function openSheet() {
  if (state.handoffId) {
    state.browsing=false; render();
    $('ask').focus();
    toast(T().stayActive);
    return;
  }
  $('sheetWrap').showModal();
  $('sheetTitle').focus({ preventScroll:true });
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
  },180);
}
function closeSheet() {
  dismissDialog($('sheetWrap'));
}
function onSheetSubmit(ev) {
  ev.preventDefault();
  var room = redact($('room').value.trim());
  var note = redact($('note').value.trim());
  $('sheetWrap').close();
  $('sheet').reset();
  if (room.hit || note.hit) add({kind:'notice',key:'redactNotice'});
  var message = note.parts.join(DOTS);
  var kind = urgentKind(message);
  if(kind) {
    add({kind:'guest',text:message});
    startUrgent(kind,message,room.parts.join(DOTS));
  } else startHandoff(room.parts.join(DOTS),message,false);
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
  L.quick.forEach(function (q,i) {
    var b = el('button','chip');
    b.setAttribute('aria-label', L.menus[i] + ' · ' + q[1]);
    b.style.setProperty('--i',i);
    b.append(sketch(q[0]),el('span',null,L.menus[i]));
    b.type = 'button';
    b.addEventListener('click', function () {
      if(state.handoffId) {state.browsing=false;render();toast(T().stayActive);}
      else ask(q[0]);
    });
    quick.appendChild(b);
  });
  $('dismiss').setAttribute('aria-label', L.close);
  $('stay').setAttribute('aria-label', L.glanceTitle);
  for (const key of ['glance','venues','hours']) {
    const host=$(key);
    host.replaceChildren();
    for (const row of L[key]) {
      const d=el(key==='hours'?'span':'div','glance-row');
      d.append(el(key==='hours'?'span':'dt',null,row[0]),el(key==='hours'?'b':'dd',null,row[1]));
      host.appendChild(d);
    }
  }
}

function updatePlaceholder() {
  $('ask').placeholder = state.handoffId ? T().placeholderDesk : T().placeholder;
  $('ask').setAttribute('aria-label',$('ask').placeholder);
  $('deskBtn').querySelector('span').textContent = state.handoffId ? T().deskActive : T().deskBtn;
  $('deskBtn').classList.toggle('active',!!state.handoffId);
}

function updateThemeBtn() {
  var theme = window.BagongTheme ? BagongTheme.get().theme : 'day';
  $('themeBtn').setAttribute('aria-label', theme === 'day' ? T().toNight : T().toDay);
}

function setLang(lang) {
  $('app').dataset.languageChange='';
  state.lang = lang;
  try {
    var u = new URL(location.href);
    u.searchParams.set('lang', lang);
    history.replaceState(null, '', u);
  } catch (e) {}
  applyText();
  render(true);
}

/* ---------- 场景 ---------- */
function loadScene(scene) {
  if (SCENES.indexOf(scene) < 0) scene = 'home';
  if (scene === 'home') return;
  if (scene === 'handoff') {
    ask('handoff');
    openSheet();
    return;
  }
  ask(scene);
}

/* ---------- 启动 ---------- */
function init() {
  applyText();
  $('form').addEventListener('submit', onSubmit);
  $('deskBtn').addEventListener('click', openSheet);
  $('langBtn').addEventListener('click', function () {
    setLang(state.lang==='zh'?'en':'zh');
  });
  $('themeBtn').addEventListener('click', function () {
    BagongTheme.toggle();
  });
  document.addEventListener('bagong:theme', updateThemeBtn);
  $('sheet').addEventListener('submit', onSheetSubmit);
  $('sheetCancel').addEventListener('click', closeSheet);
  $('return').onclick = () => {
    state.browsing=true;
    delete $('app').dataset.languageChange;
    render();
  };
  $('resume').onclick = () => {state.browsing=false;render();};
  $('details').onclick = $('stay').onclick = () => { $('guide').showModal(); };
  $('dismiss').onclick = () => dismissDialog($('guide'));
  for(const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('cancel',e=>{e.preventDefault();dismissDialog(dialog);});
    dialog.addEventListener('click',e=>{
      if (e.target===dialog) dismissDialog(dialog);
    });
  }
  $('sheetWrap').addEventListener('close', () => {
    if (!$('sheetWrap').open) $('sheet').reset();
  });
  if(window.visualViewport) {
    const view = window.visualViewport;
    function adaptHeight() {
      if (view.scale===1) $('app').style.height = view.height+'px';
    }
    view.addEventListener('resize',adaptHeight);
    adaptHeight();
  }
  if (channel) {
    channel.onmessage = function (ev) {
      var m = ev.data || {};
      if (m.type === 'desk-reply') onDeskReply(m);
      else if (m.type === 'desk-close') onDeskClose(m);
    };
  }
  loadScene(params.get('scene') || 'home');
}

init();
