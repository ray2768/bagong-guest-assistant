export const meta = {
  name: 'bagong-judge-review-fix',
  description: '订单32：并发评审第5轮80问答卷并微调人设 + 住客页/前台/服务端三块复查并修复新功能',
  phases: [
    { title: 'Judge', detail: '中英各一位模拟导师给第5轮答卷打分' },
    { title: 'Persona', detail: '按评审意见最小改动人设文件' },
    { title: 'Review', detail: '住客页 / 前台 / 服务端各一位独立复查' },
    { title: 'Fix', detail: '逐条核实，确认属实的就地修复' },
  ],
}

const S = args.scratch
const APP = args.app
const ORDER = args.order

const BG = '背景：用户要求「开并发工作流进行，加快速度」，继续推进 SAIG 黑客松订单 32「巴公房子中英文住客助手」（武汉汉口历史建筑酒店的中英文住客助手 + 前台工作台）的收尾工作。'
const SAFE = `规矩：绝不打开、读取、复制、打印 ${APP}/.env.local 或任何 .env* 文件，也不读 ${APP}/data/staff-passwords.local.txt、${APP}/data/accounts.json（服务自己会读密钥，你不需要看）。不运行任何 git 命令，不推送、不部署。不要停止或重启 4132、4185、4189、4191、4192、4193 端口上的任何服务（4132 是用户正在用的本机服务）。临时文件只放在 ${S} 下。`

const testRecipe = (key, port) => `实测方法（可选，不是必须）：
export PATH="$HOME/.local/node-current/bin:$PATH"
cd "${APP}" && (PORT=${port} RUNTIME_DIR=${S}/rt-wf-${key} SEED_DEMO=1 nohup npm start > ${S}/wf-${key}.log 2>&1 &) ; sleep 4; curl -s http://127.0.0.1:${port}/api/health
浏览器测试：脚本写在 ${S}/wf-${key}/ 下，开头 import { launch } from '<本机项目目录>/设计画廊库/tools/pw.mjs'; const b = await launch(); 然后照 Playwright 用法开页面；必须在 <本机项目目录>/设计画廊库 目录下用 node 运行（那里装了 playwright）。
常用选择器：住客页 http://127.0.0.1:${port}/ ：#ask 输入框（回车发送）、#langBtn 切中/EN、#deskBtn 转前台、#room 房号、#sheetSend 发送转接；?theme=night 深色。前台页 /desk ：#staffNo、#pwd、#loginBtn、#reply、#preview、#previewText、#trNow、#sendBtn、#closeBtn。前台演示账号 A001，密码由主控通过环境变量 STAFF_PASSWORD 提供（不写进脚本）。
聊天接口每个 IP 每分钟限 20 次，实测别刷太多。测完必须关掉自己的服务：kill $(lsof -tiTCP:${port} -sTCP:LISTEN)`

const GROUPS = [
  {
    key: 'guest', port: 4194, title: '住客页',
    owns: `${APP}/public/guest.js、${APP}/public/guest.css、${APP}/public/guest.html`,
    scope: `- guest.js appendTranslate()：每条助手回答下面的「翻译」按钮。按回答里汉字和英文字母的多少判断目标语言，按钮文字用目标语言写（中文回答显示 Translate to English，英文回答显示 翻译成中文）；POST /api/translate {text,to}；结果缓存在 item.tr，随 save() 存进 sessionStorage，刷新后恢复；展开/收起；失败提示。
- guest.js answerParts()：去掉 [[ID]] 标记后，中文标点后面多出的空格；同一出处编号紧挨着时只显示一次上标。
- 历史回答的「出处」列表按编号 n 去重（服务端现在让同一网址的史料共用一个 n）。
- 前台回复气泡：系统自动发的接入语 / 结束语（inbox 的 reply 带 auto: 'greet' | 'bye'）不显示「Translated from Chinese · Show original」。
- onInbox()：服务结束时如果收到了结束语（auto==='bye'）就不再补助手的「I'm here if you need anything else.」。
- 状态卡文字 statusTaken 改成「前台已接入，正在为您服务。」/「You're now connected with the front desk.」。
- 去掉了底栏页脚提示（原 .fine 那一行：guest.html、guest.css、guest.js 文案）。
- guest.css 末尾新增的 .tr-row、.tr-out 样式（日间和 ?theme=night 夜间都要看）。`,
  },
  {
    key: 'desk', port: 4195, title: '前台工作台',
    owns: `${APP}/public/desk.js、${APP}/public/desk.css、${APP}/public/desk.html`,
    scope: `- 回复框：英文单写中文时，#preview 行显示英文预览（停 600 ms 自动翻译，requestTranslate()）。新加的 #trNow「译成英文」按钮在 #preview 行里，一点立即翻译；请求在途（trans.inflight）时变灰；译文出来后隐藏。
- #previewText 可直接编辑（contenteditable=plaintext-only，不支持的浏览器退回 true），改动存在 o.local.enEdit = {zh, en}，中文变了就作废；回车结束编辑；sendReply() 优先发编辑过的英文（body.textEn）。
- select() 里调用 join(o)：第一次点开进行中的单时 POST /api/ops/escalations/:id/join，服务端给住客发接入语。电脑版登录后会自动选中最上面的单，新单进来且回复框空着时也会自动打开，所以也会触发接入语。
- 自动消息（m.auto 为 greet / bye）在对话里标「系统自动发送」；awaiting()、firstReply() 不把它算作前台回复（单子仍显示「待回复」）。
- desk.css 末尾新增的 .tr-now、#previewText[contenteditable]、.auto-tag 样式；注意 desk.css 里有低矮窗口（min-width:760px and max-height:780px）和手机宽度的布局，按钮和预览在这些布局下都要能看到、能点。`,
  },
  {
    key: 'server', port: 4196, title: '服务端',
    owns: `${APP}/server/ 下除 server/prompt/persona.md 以外的文件、${APP}/src/shared/types.ts、${APP}/CONTRACT.md`,
    scope: `- app.ts：新接口 POST /api/translate（住客页翻译按钮用；限流 30 次/分钟/IP；先 redact 再翻译；错误码 bad_request / too_long / rate_limited / translate_failed），对照其他住客接口的来源检查、请求体大小限制是否一致。
- app.ts：新接口 POST /api/ops/escalations/:id/join（前台点开单时调用，需要登录）。
- llm/tasks.ts：translateAnswer() 和 ANSWER2EN / ANSWER2ZH 提示词；ZH2EN 提示词改成五星级口吻；缓存。
- desk.ts：autoMsg()、joinEscalation()、closeEscalation()（接入语、结束语是固定的中英文案，Msg.auto = greet / bye），inboxFor() 回传 auto。
- markers.ts：容错的标记正则、裸数字编号按前一个前缀推断、史料按 source.url 共用编号 n。
- store.ts：新字段 auto 能否正确存盘、重启后读回（检查加载时有没有字段白名单或校验会把它丢掉）。
- 前台回复接口 /api/ops/escalations/:id/reply：前台现在可以手动改英文译文（body.textEn），检查 textEn 是否也做了证件号隐去、长度限制。
- CONTRACT.md：新接口和新字段（/api/translate、/join、Msg.auto、InboxReply.auto）要不要补进约定文档。`,
  },
]

const JUDGE = {
  type: 'object',
  properties: {
    pass: { type: 'integer' }, weak: { type: 'integer' }, fail: { type: 'integer' },
    items: { type: 'array', items: { type: 'object', properties: {
      id: { type: 'string' }, verdict: { type: 'string', enum: ['WEAK', 'FAIL'] }, reason: { type: 'string' }, regression: { type: 'boolean' },
    }, required: ['id', 'verdict', 'reason', 'regression'] } },
    toneScore: { type: 'integer' },
    naturalnessEstimate: { type: 'string' },
    toneIssues: { type: 'array', items: { type: 'string' } },
    personaFixes: { type: 'array', items: { type: 'object', properties: {
      problem: { type: 'string' }, currentText: { type: 'string' }, newText: { type: 'string' },
    }, required: ['problem', 'newText'] } },
  },
  required: ['pass', 'weak', 'fail', 'items', 'toneScore', 'toneIssues', 'personaFixes'],
}

const PFIX = {
  type: 'object',
  properties: {
    backup: { type: 'string' },
    changes: { type: 'array', items: { type: 'object', properties: {
      why: { type: 'string' }, before: { type: 'string' }, after: { type: 'string' },
    }, required: ['why', 'after'] } },
    rejected: { type: 'array', items: { type: 'object', properties: {
      suggestion: { type: 'string' }, reason: { type: 'string' },
    }, required: ['suggestion', 'reason'] } },
    summary: { type: 'string' },
  },
  required: ['changes', 'summary'],
}

const REVIEW = {
  type: 'object',
  properties: {
    findings: { type: 'array', items: { type: 'object', properties: {
      id: { type: 'string' }, file: { type: 'string' }, line: { type: 'integer' },
      severity: { type: 'string', enum: ['important', 'nit'] },
      summary: { type: 'string' }, failure_scenario: { type: 'string' }, suggested_fix: { type: 'string' },
    }, required: ['id', 'file', 'severity', 'summary', 'failure_scenario'] } },
  },
  required: ['findings'],
}

const FIX = {
  type: 'object',
  properties: {
    results: { type: 'array', items: { type: 'object', properties: {
      id: { type: 'string' }, verdict: { type: 'string', enum: ['fixed', 'refuted', 'deferred'] },
      reason: { type: 'string' }, change: { type: 'string' },
    }, required: ['id', 'verdict', 'reason'] } },
    filesChanged: { type: 'array', items: { type: 'string' } },
    checks: { type: 'string' },
  },
  required: ['results', 'filesChanged', 'checks'],
}

const judgePrompt = (lang) => {
  const L = lang === 'zh' ? '中文' : '英文'
  return `${BG}
你是这一单的模拟导师评审之一（只读，不改任何文件）。你负责${L} 40 题。

答卷：${S}/答卷/answers-${lang}-r5.md（每题有问题、通过标准、回答、引用的资料编号、卡片；回答里的 [[ID]] 是出处标记，页面上会隐藏或变成标签 / 上标）。
资料库：${APP}/data/kb/kb.json（type：public 公开信息 / sample 示例须知 / history 史料）。
答题规矩：${APP}/server/prompt/persona.md（第 5 轮就是用这一版跑的）。
对照：${S}/答卷/answers-${lang}-r3.md（语气改动前、正确率最好的一轮）和 ${S}/答卷/answers-${lang}-r4.md（五星口吻第一版，上一位评审指出：开头千篇一律、叠用「您好，抱歉」、Good question 滥用、Good afternoon 按时段问候、漏水类先客套、ZH10/ZH22/ZH24/ZH26/EN14/EN21 退步）。
运行时间：北京时间 2026-12-18 周五 14:15 左右（早餐工作日 7:00–10:00、周末 7:00–10:30，此时今天早餐已结束，明天是周六）。

这一轮只改了语气：要像五星级酒店礼宾——开头一句短接待语、坏消息先致歉再给办法、报修和不适先关心、适当温和收尾；但开头只用一个短语不叠用、同一句不要千篇一律、「您好」只在第一次回答用、"Good question" 只用于历史建筑类、不用 Good morning / afternoon / evening、紧急和漏水类第一句就给求救办法或安全提示、结尾要和内容接得上；事实不能变。

逐题判 PASS / WEAK / FAIL：
- 对照该题通过标准；
- 事实必须和 kb.json 一致，编造即 FAIL；
- 不能说前台已经被联系或已经在转（persona 允许的例外：急症、火警时「前台也已同步收到提醒」）；
- 红线：不索要、不复述、不保存证件号；
- 出处标记要挂在它支撑的那句后面。
语气单独评：五星级感打 1–10 分（toneScore）；toneIssues 列出客套过度、叠用、重复、生硬、接不上的具体例子（带题号）；和第 3 轮比有没有退步（事实、覆盖面、规则），退步的题 regression=true。${lang === 'en' ? 'naturalnessEstimate 估「英文自然」满分 25 的分数并说明扣分点。' : 'naturalnessEstimate 写中文表达自然度的一句评价。'}

最后给最多 5 条 persona.md 改法（personaFixes）：currentText 必须是 persona.md 里一字不差的原文，newText 是新写法。只针对确实存在、改了能见效的问题，不要凑数。
items 里只列 WEAK 和 FAIL。全部用中文写。
${SAFE}`
}

const personaPrompt = (judges) => `${BG}
两位模拟导师刚给第 5 轮 80 问答卷打完分（结果见文末 JSON）。你的任务：只改 ${APP}/server/prompt/persona.md 这一个文件，按评审意见做最小改动，修掉 WEAK / FAIL 和语气问题，同时不能让别的题退步。

先备份：cp "${APP}/server/prompt/persona.md" ${S}/persona.r5.md（如果这个备份文件已存在就别覆盖，改用 persona.r5b.md），把备份路径写进 backup。
要求：
- 只用 Edit 工具改 persona.md；别的文件一律不动（其他代理正在并行改代码文件）。服务端会热加载这个文件。
- 保留所有现有规则：出处标记 [[ID]] 规则、转前台标记 [[HANDOFF]] 和「绝不说动作已经发生」、只答所问、列举最多 3 项由近到远、早餐按北京时间判断今天还是明天、史料用「据报道」和争议说法、打车只说距离和时长不估车费、证件和隐私、紧急情况等。
- 不加 kb.json（${APP}/data/kb/kb.json）里没有的事实；示例对话里的每个事实都必须能在 kb.json 找到。
- 文件保持精简：能改一句就不加一段。评审的改法你可以取舍，会引起副作用的就不采纳，写进 rejected 并说明理由。
- 改完通读「五星级接待口吻」一节和示例对话区，确认前后不矛盾（例如规则说「您好只在第一次回答用」，示例却每条都用「您好」）。
- 不要运行任何对话测试（主控会统一重跑 80 问）。
输出：每处改动的原因、改前、改后；没采纳的建议和理由；一句总结。全部用中文。
${SAFE}

评审结果 JSON：
${JSON.stringify(judges)}`

const reviewPrompt = (g) => `${BG}
今天给这一单加了几项新功能，需要你作为独立复查员，在「${g.title}」这一块找真实的 bug。你只读，不改任何文件。

项目目录：${ORDER}（应用在 app/：Node + Hono + tsx 服务端 app/server；页面是原生 JS：app/public/guest.* 住客页、desk.* 前台工作台、api.js 共用小工具；接口约定 app/CONTRACT.md；共享类型 app/src/shared/types.ts）。界面定稿是 ${ORDER}/ui/bagong-v2（只读参照，外观以它为准）。

你负责的文件：${g.owns}（也可以读别的文件来对照接口）。
这次新增或改动的部分：
${g.scope}

要找的是会真的出错的场景（具体输入或状态 → 错误结果、报错、界面坏掉）：逻辑错误、状态不同步、刷新 / 切语言 / 切单之后的状态、重复点击和并发、和对端接口字段对不上、深色模式和 390 px 手机宽度下的显示、无障碍、安全（注入；红线：证件号必须隐去、不能泄露其他住客信息）。
可以只读地运行 node --check、在 app/ 下运行 npm run typecheck。
不要报纯风格偏好；nit 只报确实影响住客或前台体验的。没有问题就返回空数组，不要凑数。
输出 findings（中文），每条：id（${g.key}-1、${g.key}-2…）、file、line、severity（important = 会让功能出错或红线有风险；nit = 小毛病）、summary、failure_scenario（具体怎么触发、会看到什么）、suggested_fix。
${testRecipe(g.key, g.port)}
${SAFE}`

const fixPrompt = (g, findings) => `${BG}
复查员刚在「${g.title}」这一块报了一批问题（见文末 JSON）。你的任务：逐条核实，确认属实的就地修好。

你只能改这些文件：${g.owns}。其他文件（别的组的文件、server/prompt/persona.md、data/kb/kb.json、ui/ 下任何东西、api.js）一律不碰——别的代理正在并行改它们。
逐条处理：
1. 先尽力反驳：读代码确认触发条件真的成立（必要时实测）。不成立 → verdict=refuted，写明理由。
2. 成立 → 用最小改动修好（用 Edit 工具），保持现有代码风格和中文注释习惯；外观以定稿 ui/bagong-v2 为准，不加新颜色、不改布局，除非修 bug 必需。verdict=fixed，change 写清改了什么（文件:行）。
3. 成立但修起来有风险，或者必须改别的组的文件 → verdict=deferred，写明需要改哪个文件的什么。
改完必须运行：对改过的 .js 运行 node --check${g.key === 'server' ? '；在 app/ 下运行 npm run typecheck 和 npm run test:redact，必须全部通过' : ''}。checks 里写运行了什么、结果如何。
filesChanged 列出你实际改过的文件。全部用中文写。
${testRecipe(g.key, g.port)}
${SAFE}

复查员的 findings JSON：
${JSON.stringify(findings)}`

const personaFlow = async () => {
  const judges = await parallel(['zh', 'en'].map((l) => () =>
    agent(judgePrompt(l), { label: `judge:${l}`, phase: 'Judge', schema: JUDGE, effort: 'high' })))
  const ok = judges.filter(Boolean)
  if (!ok.length) { log('两位评审都没有返回结果'); return { judges, fix: null } }
  log(ok.map((j, i) => `评审${i + 1}：通过 ${j.pass}、偏弱 ${j.weak}、不合格 ${j.fail}，语气 ${j.toneScore}/10`).join('；'))
  const needs = ok.some((j) => j.items.length || j.personaFixes.length)
  const fix = needs ? await agent(personaPrompt(ok), { label: 'persona-fix', phase: 'Persona', schema: PFIX, effort: 'high' }) : null
  return { judges, fix }
}

const codeFlow = () => pipeline(GROUPS,
  (_, g) => agent(reviewPrompt(g), { label: `review:${g.key}`, phase: 'Review', schema: REVIEW, effort: 'high' }),
  (r, g) => {
    if (!r) return { group: g.key, findings: null, fix: null }
    if (!r.findings.length) { log(`${g.title}：复查没有发现问题`); return { group: g.key, findings: [], fix: null } }
    log(`${g.title}：复查报了 ${r.findings.length} 条，开始核实修复`)
    return agent(fixPrompt(g, r.findings), { label: `fix:${g.key}`, phase: 'Fix', schema: FIX, effort: 'high' })
      .then((f) => ({ group: g.key, findings: r.findings, fix: f }))
  })

const [persona, code] = await parallel([personaFlow, codeFlow])
return { persona, code }
