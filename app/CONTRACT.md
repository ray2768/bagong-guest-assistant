# 施工约定（四个代理共用，主控维护）

订单 #32「巴公房子住客助手」：把定稿界面（`../ui/bagong-v2/`，只读对照）接上真问答和前台后端。
验收：20 问答对 ≥17（35 分）、英文自然（25）、转人工可用（20）、说明完整（20）。红线：**不收集住客证件信息**（碰了这单 0 分）。
资料：`../调研/`（02 史实、03 住宿周边交通、05/06 复核改法必须采纳、07 酒店现状、08 官网摘录；04 是导师提问库）。界面原始规格 `../ui/BRIEF.md`（第 4、5 节的口吻、文案、紧急规则、证件隐去规则仍然有效）。

## 0. 目录和归属（每个代理只写自己的文件）

| 代理 | 只写这些 |
|---|---|
| SERVER | `server/**`（除 `server/prompt/persona.md`）、`src/shared/types.ts`、`package.json`、`tsconfig.server.json`、`scripts/**`、`.env.example`、`README.md` |
| KB | `data/kb/kb.json`、`server/prompt/persona.md`、`data/kb/README.md` |
| GUEST | `public/guest.html`、`public/guest.css`、`public/guest.js`、`public/angles.js`、`public/icons.js`、`public/index.html`、`public/api.js`（新，住客和前台共用的小工具，GUEST 拥有，DESK 只读引用） |
| DESK | `public/desk.html`、`public/desk.css`、`public/desk.js` |

`public/tokens.css`、`public/theme.js`、`public/assets/**` 只读。`public/gallery.*` 不再使用，SERVER 不托管它们（主控之后删）。
不改任何原项目（`武汉参赛项目/` 只读）。不打开任何 `.env*` 文件。不用 `alert/confirm/prompt/window.open`。

## 1. 运行

- `npm start`（= `tsx server/node.ts`），默认 `PORT=4132`，监听全部网卡；页面和接口同源：`/` → `guest.html`，`/desk` → `desk.html`，其余从 `public/` 托管。
- 环境变量（`app/.env.local`，用户自己填，代理不读不写）：`DEEPSEEK_API_KEY`、可选 `DEEPSEEK_MODEL`（默认 `deepseek-chat`）、`MOCK_LLM=1`、`PORT`、`SEED_DEMO`（默认 1）。
- 没有密钥或 `MOCK_LLM=1` → mock 模式：回答是带「【MOCK】」前缀的固定句，翻译返回 `【MOCK EN】原文`，摘要返回最后一句住客原话。整条链路在 mock 下必须能完整跑通。
- `GET /api/health` → `{ ok, llm: 'deepseek'|'mock', model, time }`。

## 2. 资料库 `data/kb/kb.json`（KB 写，SERVER 读）

```json
{
  "version": "2026-12-18",
  "entries": [
    { "id": "P03", "type": "public", "topic": "checkin", "zh": "……", "en": "……",
      "label": { "zh": "酒店官网，2026-12-18 查", "en": "Hotel website, checked 18 Dec 2026" } },
    { "id": "S05", "type": "sample", "topic": "wifi", "zh": "……", "en": "……" },
    { "id": "H02", "type": "history", "topic": "history", "zh": "……", "en": "……",
      "source": { "title": "……", "url": "https://……", "date": "2022-05-18", "publisher": "长江日报" } }
  ]
}
```

- `type`：`public` 公开信息（必须有 `label`，写来自哪里和查的日期）；`sample` 自拟示例须知（界面显示「示例须知 · 待酒店确认」）；`history` 史料（必须有 `source.url`，原样取自调研 JSON，不编）。
- `id`：P / S / H 开头加两位数字，全局唯一。`topic` 取 `checkin|breakfast|wifi|facility|nearby|transport|history|policy|contact|other`。
- 说法不一的史实拆成几条，各带出处。

## 3. 引用标记（模型输出 → 页面）

- 模型在用到某条资料的句子末尾写 `[[P03]]`，可以连写 `[[H01]][[H02]]`。只许用资料里真实存在的 id。
- 模型认为该转前台时（资料没有、要人办事、住客要找人），在回答**最后**单独写 `[[HANDOFF]]`。
- 服务端：
  - `text` 事件原样转发增量（含标记，页面负责把标记藏起来/换成上标）；
  - 回答结束、`done` 之前发 `{ "type": "basis", "items": [...] }`：按标记首次出现顺序列出被引用的条目 `{ id, type, n, label?, source?, aliases? }`（`aliases` 见 8.21；`n` 是历史条目的上标序号 1,2,3…，只给 `history`；不存在的 id 丢掉并在日志里记一笔）；
  - 回答里有 `[[HANDOFF]]` 时，在 `basis` 之后发 `{ "type": "card", "card": { "kind": "offer-handoff" } }`。
- 页面：流式显示时把完整的 `[[Xnn]]` 换成上标（历史条目显示 `[n]`，可点；公开/示例条目不显示上标）、把未写完的 `[[…` 先藏起来、去掉 `[[HANDOFF]]`；收到 `basis` 后在回答下面按 BRIEF 4.2 画依据行：公开信息标签 + label、示例须知标签、出处列表（编号、标题、日期，点了新标签打开 `<a target="_blank" rel="noopener">`）。收到 `offer-handoff` 在回答下面放「转前台确认」按钮（打开转前台卡片）。

## 4. 住客接口

公共：所有请求带 `Content-Type: application/json`；`sessionId` 由页面首次生成（`'g' + 随机 16 位字母数字`），存 `sessionStorage`，8–64 位 `[A-Za-z0-9_-]`。`lang` 只认 `zh|en`。

1. `POST /api/chat` `{ sessionId, lang, text }` → SSE（`data: <json>\n\n`，空闲有 `: ping`）。事件：`session`、`status`、`text{delta}`、`basis{items}`、`card{card}`、`error{message,retryable}`、`done{messageId}`。400/409/413/429 仍是 SSE（error + done）。一轮没 done 前页面禁用发送。
2. `POST /api/handoff` `{ sessionId, lang, room, note, urgent, kind }` → `{ escalationId, status }`。`room`、`note` 可为空串；`urgent` 布尔；`kind` 只在加急时给：`medical|fire|danger`，`note` 里放住客原话。同一会话已有未结束的单：追加内容，加急时把那一单升级为加急，返回同一个 id。
3. `POST /api/session/:id/message` `{ text }` → `{ ok: true }`：转接期间住客发给前台的话（服务端为前台补中文翻译）。
4. `GET /api/session/:id/inbox` → `{ escalation: null | { id, status: 'open'|'answered'|'closed', urgent }, replies: [{ id, textZh, text, at, auto? }] }`。`text` 是按该单住客语言给的文字（英文单 = 英文译文，中文单 = 中文原文）；`replies` 按时间升序、全量。`auto` 只在系统替前台自动发的固定话术上出现：`'greet'` 接入语（前台第一次点开或第一次回复时发，见 5.9）、`'bye'` 结束语（前台点结束时发，里面已经说了「住客助手也一直在线」，页面不要再补同样意思的话）；没有 `auto` 的才是前台真人写的回复。页面每 3 秒轮询，页面隐藏时暂停，`closed` 后停。
5. `POST /api/translate` `{ text, to: 'zh'|'en' }` → `{ text }`：住客页把助手回答翻成另一种语言（切换中/EN 时用）。服务端先隐去证件号再翻。`text` 最长 4000 字，每个 IP 每分钟 30 次。错误：400 `bad_request`（text 为空或 to 不对）、413 `too_long`、429 `rate_limited`、502 `translate_failed`（页面显示「翻译失败」类文案，可重试）。

## 5. 前台接口（`Authorization: Bearer <token>`，token 存 sessionStorage）

1. `POST /api/ops/login` `{ staffId, password }` → `{ token, staffId }`；错误 `401 { error: 'bad_credentials', left }`；同一工号连续错 5 次锁 10 分钟：`423 { error: 'locked', retryAfterSec }`。账号在 `data/accounts.json`（不进 git，scrypt 加盐）；`npm run add-staff -- A001` 生成随机密码，写进 `data/staff-passwords.local.txt`（不进 git）并只在终端提示文件位置。
2. `POST /api/ops/logout` → `{ ok: true }`。
3. `GET /api/ops/state` → `{ staffId, escalations: [Esc] }`，排序：未结束的加急在前，然后未结束的按时间新→旧，最后已结束。
   `Esc = { id, createdAt, updatedAt, status, urgent, kind, lang, room, note, summaryZh, messages: [Msg] }`
   `Msg = { who: 'guest'|'bot'|'staff'|'system', text, textZh, at, staffId?, auto? }`（`text` 原文；`textZh` 给前台看的中文，原文是中文时与 text 相同；`staff` 消息另带 `textEn`；`auto: 'greet'|'bye'` 标出系统替前台自动发的接入语 / 结束语，`staffId` 是触发它的前台）。
   `summaryZh`：开单时用模型根据最近对话写一句中文摘要（加急单格式按 BRIEF：「加急（急救）：住客说「……」」）。
4. `POST /api/ops/translate` `{ textZh }` → `{ textEn }`（前台自由输入时预览译文；页面防抖 600 ms）。
5. `POST /api/ops/escalations/:id/reply` `{ textZh, textEn? }` → `Esc`。英文单没给 `textEn` 时服务端翻译；给了 `textEn`（前台改过的译文）就照用，同样先隐去证件号，最长 4000 字。状态 open → answered。这一单还没有任何前台消息时，先自动补一条接入语（`auto: 'greet'`）再写这条回复。单子已经 closed（包括翻译期间被别人结束）返回 **409 `{ error: 'closed' }`**，不追加；页面提示「这张单已结束」并刷新这一单。
6. `POST /api/ops/escalations/:id/close` → `Esc`（closed）。没结束过的单会先追加一条结束语（`auto: 'bye'`）和 system 消息「前台 A001 结束了服务」；已结束的单重复调用不再追加。
7. 前台页每 3 秒拉 state，新单出现时列表顶部提示。
8. `SEED_DEMO=1`（默认）启动时如果没有任何单，预置两单示例：305 房英文空调噪音、208 房中文延迟退房到 14:00（来自 BRIEF 第 5 节）。
9. `POST /api/ops/escalations/:id/join` → `Esc`：前台点开这张单时调：亲手点列表、提示条、通知，以及电脑版自动打开（登录后默认选中第一张、轮询到新单且回复框空着时自动打开）都算，因为单子已经摆在值班前台面前；手机版自动选中不算。前台没点开就直接回复时，服务端在第一条回复前自动补接入语（见 5.5）。这一单还没有任何前台消息、且没结束时，给住客发一条接入语（`auto: 'greet'`；加急单用「已收到您的紧急求助，正在为您处理」，不问「有什么可以帮到您」），每单最多一次，不改状态；已有前台回复的单、已结束的单什么都不做，照样返回 `Esc`。

## 6. 证件和紧急（红线，两头都做）

- 隐去规则见 BRIEF 4.4 idcard（6 位以上字母数字混合串、18 位身份证含空格横杠、护照号样式 → 8 个圆点；时间、电话、房号、日期不误伤）。页面发送前隐去并显示提示；服务端在 chat / handoff / message / 前台 reply 入口再隐去一次，才落盘、才发模型。
- 紧急词判断照 BRIEF 4.4 urgent 表（页面已有 `urgentKind`）。命中时**页面不调 `/api/chat`**，直接显示紧急卡，并调 `/api/handoff`（urgent: true、kind、note = 隐去后的原话）。模型提示词里也写：遇到紧急情况只说请立即拨打对应电话、已通知前台，不给医疗或处置建议。

## 7. 文案口吻

中文像酒店前台，简洁有礼；英文像国际酒店前台写的，不硬译，时间写 3:00 pm、12:00 noon。助手名「巴公房子住客助手 / Bagong House Guest Assistant」，演示版，不冒充酒店官方。

## 8. SERVER 补充

SERVER 代理 2026-12-18 写，GUEST、DESK 都按这里对接；和前面不一致的以这里为准。

1. **basis 一定会发**：每轮正常答完都会在 done 之前发 `basis`，没有引用时 `items: []`。页面要判断 `items.length`，空的就不画依据行。出错的轮次（有 `error`）不发 basis。
2. **offer-handoff 不看有没有进行中的单**：只要回答里有 `[[HANDOFF]]` 就发卡片。住客已经在转接中时，按钮要不要显示由页面决定。
3. **`text` 增量原样转发**：标记会被切在两块里（比如 `[[P0` + `1]]`），mock 模式故意每 7 个字符切一块，用来测这个情况。`[[HANDOFF]]` 前面一般有一个 `\n`，去掉标记后要 trim。
4. **Msg 多了一个 `id` 字段**（契约之外），每条消息都有，可以用来去重。`staff` 消息的 `id` 和 inbox 里 `replies[].id` 一样。
5. **inbox**：`escalation` 是这个会话**最新**的一单，可能已经是 closed。`replies` 是这个会话**所有**单里前台的回复，按时间升序、全量。页面按 `id` 去重。closed 之后住客再转前台会开新单，id 不同；页面看到 id 变了要重新开始轮询。
6. **`POST /api/session/:id/message`**：没有进行中的单（没开过，或已经 closed）时返回 **409 `{ error: 'no_active_escalation' }`**。其余错误：400 `empty` / `bad_session`，413 `too_long`，429 `rate_limited`。
7. **handoff 追加**：同一会话有 open 或 answered 的单时，会追加到这一单：`note` 作为一条 guest 消息加进去，`room` 非空就覆盖，`urgent: true` 就升级为加急（会加一条 system 消息「已升级为加急（急救）」，`summaryZh` 改成加急格式）。**status 不变**（answered 不会退回 open）。
8. **summaryZh 是后台补的**：开单立刻返回单号。普通单先给一句临时摘要（「住客（英文）说：「……」」或「……请求人工协助（摘要生成中）」），模型写好以后替换，一般几秒内。英文单里 guest、bot 消息的 `textZh` 一开始和原文一样，翻译好后再补上。前台每 3 秒拉一次 state 会自动看到更新。加急单的摘要直接按格式生成，不走模型。
9. **单子里的对话记录**：开单时会把最近 12 条住客和助手的对话（已去掉标记和「本轮情况」）复制进 `messages`，`at` 都是开单时间。之后住客的留言、前台回复、system 消息按真实时间追加。
10. **前台回复的翻译**：英文单没传 `textEn` 时由服务端翻译；翻译失败时 `textEn` 用中文原文（不报错），日志里会记一笔。中文单不带 `textEn`。
11. **`POST /api/ops/translate`**：`textZh` 为空时返回 `{ textEn: '' }`；翻译失败返回 **502 `{ error: 'translate_failed' }`**，页面显示「译文暂时不可用」就行，发送时可以不带 textEn，让服务端再翻一次。
12. **登录**：前 4 次输错返回 401 `{ error: 'bad_credentials', left: 4..1 }`，**第 5 次直接返回 423 locked**，`retryAfterSec` 为 600。工号格式不对（2–16 位字母数字以外）或密码为空返回 401 `{ error: 'bad_credentials', left: null }`。工号不区分大小写，统一存成大写（a001 → A001）。同一 IP 10 分钟内超过 30 次登录请求返回 429。
13. **token 失效**：所有 `/api/ops/*`（login、logout 除外）没登录或 token 过期返回 **401 `{ error: 'unauthorized' }`**，页面回到登录页。token 只存在内存里，服务重启后要重新登录。
14. **mock 模式**：英译中返回「【MOCK 中】原文」（契约只写了中译英「【MOCK EN】原文」）。mock 回答会带当前资料库里真实存在的 `[[id]]`；问题里有「历史、故事、哪年、建成、history」等词时引用 H 条目，有「前台、人工、空调、SPA、staff、loud」等词时最后带 `[[HANDOFF]]`。
15. **默认模型是 `deepseek-flash`，不是 `deepseek-chat`**：上一轮（2026-11-18）查官方文档时，deepseek-chat 已经不在可选值里了。可以用 `DEEPSEEK_MODEL` 换。
16. **同源**：非 production（只有 `NODE_ENV=production` 才算 production，`npm start` 不算）时，Origin 是 localhost、127.x、10.x、192.168.x、172.16–31.x、169.254.x、`*.local` 的请求都放行。手机用局域网 IP 打开时 Origin 和 Host 本来就一致，也会放行。
17. **静态托管**：`/gallery.*`、所有 `.md`、点开头的路径一律 404。`.html/.js/.css` 带 `Cache-Control: no-cache`。
18. **证件号隐去（服务端）**：规则在 `server/redact.ts`，测试在 `scripts/test-redact.ts`。除了 BRIEF 4.4 的三条，还有一条：紧跟在「护照、身份证、证件、passport、ID」后面的 6 位以上字母数字串也会隐去，所以纯数字护照号也能认出来。护照号样式里，字母和数字中间夹空格的写法只认大写字母，免得「on 59325588」这类电话被误伤。`room` 字段同样会隐去，最长 20 个字。
19. **错误体**：除了 `/api/chat`（始终是 SSE），其余接口的错误都是 `{ error: '<英文代码>' }`，代码有：`bad_request`、`bad_session`、`empty`、`too_long`、`too_large`、`rate_limited`、`not_found`、`unauthorized`、`forbidden_origin`、`server_error`、`translate_failed`（502，两个翻译接口）、`no_active_escalation`（409，8.6）、`closed`（409，前台回复已结束的单，5.5）。页面按 HTTP 状态码显示自己的文案，不要直接显示 `error` 的内容。
20. **persona.md**：系统提示 = persona.md + 服务端写死的「每轮消息的结构」+ 整份 kb.json。persona.md 里已经写了 `[[HANDOFF]]` 规则时，服务端不再追加自己的标记规则；persona.md 缺失、为空，或者还是豚豚的人设时，改用内置的最小人设。
21. **写坏的标记和 `aliases`**：服务端宽松认标记，`[[ p03 ]]` 认成 P03；纯数字 `[[04]]` 按 P/S/H 试，只有一种存在就用它，几种都有时跟同一回答里上一个标记的字母走（前面是 `[[H03]]` 就认成 H04）。这样推断出来的条目在 basis 里带 `aliases: ['04']`（原写法转大写、去空格）。页面画上标时，正文里的标记先转大写去空格，在 basis 的 `id` 里找不到就到各条的 `aliases` 里找，找到了按那一条显示 `[n]`。极少数情况下同一写法在一个回答里被推断成两条（如先跟 H、后跟 P），两条都会带这个 alias，按出现先后对应。

## 10. DESK 补充

DESK 代理 2026-12-18 写。前台页（`public/desk.*`）按下面的理解对接；SERVER 如有不同请改这里或告诉主控。

1. **不依赖 `api.js`**：前台页自带一个小 `api()`（加 `Authorization`、解析 JSON、非 2xx 抛错）。任何 `/api/ops/*`（login 除外）返回 401 → 清 token、回登录页，密码框下面写「登录已失效，请重新登录」。
2. **token**：`sessionStorage['bagong-desk-token']`，工号存 `sessionStorage['bagong-desk-staff']`；同一标签页刷新沿用 token。退出时先 `POST /api/ops/logout`（不等结果、失败不提示），再清本地。
3. **登录错误文案**（都写在密码框下面，不弹窗）：401 且 `left` 为 1–4 →「员工编号或密码不对，还可以再试 N 次」；`left` 为 null →「员工编号或密码不对」；`left` 为 0 或 423 →「连续输错 5 次，这个工号已锁定，请 N 分钟后再试」（N = `ceil(retryAfterSec/60)`，没给按 10）；429 →「尝试太频繁，请过几分钟再试」；断网 →「连不上服务器……」。页面把工号转成大写再发。
4. **时间字段**：`createdAt`、`updatedAt`、`Msg.at` 毫秒数或 ISO 字符串都认。已结束单的结束时间取 `updatedAt`。
5. **系统分隔线**：`messages` 里没有含「转接」的 system 消息时，页面在第一条晚于 `createdAt` 的消息前补一条「已转接至前台 · 时间」；已结束单没有含「结束」的 system 消息时，末尾补「本次服务已结束 · 时间」。服务端自己的 system 消息（如「已升级为加急（急救）」）原样显示。
6. **轮询**：每 3 秒 `GET /api/ops/state`，页面隐藏时不发，回到前台立刻补一次；整份结果没变就不重画。第一次拉到的单不算「新转接」；之后出现的新 id → 列表闪一下 + 顶部「新转接 / 加急」提示条；已有的单从非加急变加急也弹加急提示；住客有新留言而这单没打开 → 列表红点。列表顺序页面自己排（未结束加急在前，再按 `createdAt` 新→旧；已结束按结束时间新→旧），和服务端排序一致。
7. **回复**：快捷回复带页面写好的 `textEn`；自由输入时，英文单停顿 600 ms 调 `/api/ops/translate`，预览「住客将看到：」+ 译文；发送时如果预览就是当前这段文字的译文，带上 `textEn`，否则不带、由服务端翻。中文单只发 `textZh`。translate 失败（含 502）预览写「译文暂时出不来，发送时会自动翻译」。回复 / 结束接口返回的 `Esc` 直接替换本地这一单。
8. **前台消息工号**：对话记录里写「前台 」+ `Msg.staffId`；没有 `staffId` 时只写「前台」。英文单的 staff 消息下面显示 `textEn`（与 `textZh` 相同时不显示）。
9. **单号显示**：「服务单号」显示 `BG-` + id 大写。`kind` 显示在服务类型里：紧急求助（急救 / 火情 / 人身安全）。列表和提示条里会去掉加急摘要开头的「加急（急救）：」免得重复，会话里的摘要原样显示。
10. **服务类型**（空调检修 / 延迟退房 / 住客咨询）仍按 `summaryZh` 关键词猜，接口没有这个字段；以后要准可以让 SERVER 加 `category`。
11. **草稿、内部备注**只在页面内存里（按单 id），不发服务端、不发住客；退出时清草稿，备注保留到关页面。
12. **样式改动**（`desk.css`）：只加了三条小规则（「住客将看到：」前缀、翻译中变灰、发送失败提示的间距），另修了一处定稿里就有的对比度问题：前台气泡里的 EN 译文行原来被 `.bubble p.trans` 盖成灰色，在红 / 金色气泡上几乎看不清，现在跟气泡文字同色。

## 9. GUEST 补充

GUEST 代理 2026-12-18 写。住客页按下面这些口径实现，DESK 如果要用 `public/api.js` 也按这里。

1. **`public/api.js`**：挂在 `window.BagongAPI`，有 `fetchJSON(url, { body, method, headers, timeout })`（HTTP 错误也 resolve 成 `{ ok, status, data }`，断网或超时 reject，`err.kind = 'network' | 'timeout'`）、`chatStream(body, onEvent)`、`sessionId()`、`redact(text) → { hit, parts }`、`redactText(text)`、`urgentKind(text)`、`DOTS`。前台页要带 token 就在 `headers` 里传 `Authorization`。
2. **页面隐去规则多了一条，和服务端 8.18 对齐**：紧跟在「护照、身份证、证件、passport、ID」后面的 6 位以上字母数字串（纯数字也算）也隐去。先跑 BRIEF 的三条，再跑这一条，所以带空格的 18 位身份证仍整串隐去。时间、电话、房号、日期不受影响（自测 12 例全过）。
3. **上标编号**：流式时 basis 还没到，历史条目按首次出现顺序先临时编号、不能点；收到 basis 后整段按服务端给的 `n` 重画，资料里没有的 id 直接不显示，上标变成可点的 `[n]`，点了展开下面的「出处」并定位到那一条。公开、示例条目不显示上标。未写完的 `[[…`（最后一个 `[[` 之后 16 个字符内没有 `]]`）和结尾单个 `[` 先藏起来。`**粗体**` 记号去掉，换行保留。
4. **依据行**：公开信息按 `label` 去重，每个不同的 label 一行；有任何示例条目就加一行「示例须知 · 待酒店确认」；历史条目进「出处 (n)」折叠列表，链接文字 = `source.title` + （publisher，date；标题里已有的不重复），新标签打开。`label` 既接受 `{ zh, en }` 也接受字符串。
5. **老照片**：沿用定稿界面，只在「建筑故事」那个快捷问题的回答带历史出处时，在出处下面放一次照片，一个会话只放一次。
6. **转接中的 offer-handoff**：按钮照常显示，点了不再开卡片，提示「您正在与前台联系，可以直接在下方留言」（和定稿界面的转前台按钮一致）。
7. **状态卡**：`POST /api/handoff` 成功后才出卡（失败出错误行 + 重试）；inbox 里出现新回复或 `status = answered` → 已接手；`closed` → 结束 + 「还有别的需要随时问我」，停止轮询。普通单再触发紧急：旧卡改「已改为加急处理」，另出一张加急卡；已经是加急单时只追加内容，不再出卡。
8. **前台回复显示**：中文界面显示 `textZh`；英文界面显示 `text`，只有 `text` 和 `textZh` 不同时才显示「Translated from Chinese · Show original」。回复按 `id` 全局去重（8.5：replies 含该会话所有单）。
9. **转接中留言遇到 409**（前台刚结束，8.6）：页面立刻拉一次 inbox 显示结束，然后把这句话交给助手正常回答；拉完仍在转接中就出错误行 + 重试。
10. **错误行**（对话里一行小字，不弹窗）：429「提问有点频繁…」、409「上一条还在处理…」、413「这段话有点长…」（不给重试）、其余 4xx/5xx 或 SSE 里的 `error`「暂时没能回答…」、断网「网络好像不太稳定…」、超时（连接 20 秒、或 45 秒没有任何字节包括 ping）「等了很久还没有回应…」、流没收到 done 就断「回答中途断开了…」。一个字都没出时错误行替换掉那条回答；已经出了字就保留，下面加错误行。重试不重复画住客气泡。
11. **紧急拨号按钮**：定稿里点了只弹「原型：这里会拨打」；现在改成打开 `tel:120/119/110`（手机会先让住客确认，电脑上无反应、不报错）。紧急卡底部改成 BRIEF 原文「已加急通知前台，前台 24 小时有人。」，助手那句也用 BRIEF 原文。
12. **页脚小字**：定稿界面里没有页脚，按 BRIEF 4.1 在输入栏下面加了一行 10–11 px 的灰字（中：回答由 AI 生成，住宿须知为示例，以前台为准。请勿发送证件信息。英：Answers are AI-generated; policies are samples. Don’t send ID.），同时把输入栏下边距减掉相同高度，首屏照片和快捷问题的大小、位置和定稿一致（390×844、375×667、1440×900 量过）。
13. **本标签页保存**：对话、转接单号、是否加急存在 `sessionStorage['bagong-guest-v1']`；刷新后转接还开着就直接回到对话并继续轮询，否则停在首页、可点「继续上次对话」。错误行和没答完的空回答不恢复。语言优先取网址 `lang`，没有就取上次。
14. **去掉的原型部分**：`?scene=`、`solo`、BroadcastChannel、写死的问答和关键词匹配、「原型阶段只演示固定问题」、「本页仅模拟转接」等字样；`index.html` 只跳 `guest.html`，不再指向画廊。保留 `?angle=`、`?theme=`、「演示版」标记。
