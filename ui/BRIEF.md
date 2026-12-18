# #32 巴公房子住客助手 · UI 原型说明

这是给用户核对功能用的可点击原型，不接后端，对话内容是写死的示例。用户看完定稿后，才开始开发；到时这些页面会直接改成真页面，所以代码要干净。

写于北京时间 2026-12-18 10:56；11:10 按用户选定的风格（日夜两版）更新；11:34 按酒店官网资料和走查结果更新；11:42 按用户意见更新（顶栏控件日夜同形、前台用员工编号加密码登录）；11:55 按用户意见把首屏换成实景照片（不用 AI 画的示意图）。

## 1. 用户已经定的方案（2026-12-18）

1. **身份**：叫「巴公房子住客助手」，英文 Bagong House Guest Assistant。页面写明是演示版，须知为示例，以前台为准。不用酒店的标志，不冒充酒店官方。
2. **须知**：酒店公开的信息照实用；没公开的 21 项用自拟的示例值，界面上要能看出哪条是公开信息、哪条是示例。
3. **历史**：有出处才讲，每条标出处；说法不一的地方照实讲几种说法，不挑一个说死；查不到的说「暂无确切资料」。
4. **转前台**：一键转到前台工作台，房号选填、不填也能转；住客和前台之间双向自动翻译；紧急情况直接显示急救、火警、报警电话，并加急通知前台。
5. **不做**：语音、登录、订房、手册的网页编辑器、比赛选手专区。
6. **红线**：不问、不存证件信息。住客自己发来证件号，当场隐去并提醒到前台办理。
7. **风格**：UI 要带巴公房子的元素。用户看过三套风格样张后选定：B「茶商旧札」做日间版，C「夜色窗灯」做夜间版，合成日夜两版（见第 7 节）。

## 2. 文件和分工

目录：`订单32-巴公房子住客助手/ui/`。纯静态，不用构建，不引任何外网资源（字体、脚本、图片都不许走外网）。

| 文件 | 负责 | 内容 |
|---|---|---|
| `BRIEF.md`、`tokens.css`、`theme.js`、`assets/photos/`、`assets/hero-photo.jpg`、`assets/CREDITS.md` | 主控 | 已写好，只读 |
| `guest.html`、`guest.css`、`guest.js`、`assets/` 里的插画和图标 | 住客页代理 | 住客页，含首屏插画；`assets/CREDITS.md` 可以追加 |
| `desk.html`、`desk.css`、`desk.js` | 前台页代理 | 前台工作台 |
| `index.html`、`gallery.css`、`gallery.js` | 画廊代理 | 对照画廊：场景清单、手机框、电脑框、核对点 |
| `_shots/` | 走查代理 | 截图 |

每个代理只写自己的文件。`styles/` 是已经给用户看过的风格样张，只读。三个页面都在 `<head>` 里先引 `theme.js`、再引 `tokens.css`，颜色、字体、圆角只用里面的变量，不另起一套。

## 3. 页面之间的约定

### 3.1 网址参数

- `guest.html?scene=<场景>&lang=zh|en&theme=day|night|auto&solo=1|0`
  - `scene`：打开时直接摆到哪个场景的状态，默认 `home`。摆好之后页面仍然可以继续点。
  - `lang`：界面和示例对话的语言，默认 `zh`。页面右上角也能切。
  - `theme`：日间、夜间或自动，默认 `auto`（见第 7 节）。由 `theme.js` 处理，页面不用自己读。
  - `solo`：`1` 表示旁边没有前台页，转前台后 2.5 秒自己模拟一条前台回复，再过 4 秒模拟结束；`0` 表示等前台页真的发消息过来。默认 `1`。
- `desk.html?scene=desk-login|desk-queue|desk-chat&theme=day|night|auto`，默认 `desk-queue`。

### 3.2 住客页和前台页互通

同源下用 `new BroadcastChannel('bagong-proto')` 互发消息，字段固定如下：

```js
// 住客页 → 前台页：发起转前台
{ type: 'handoff', id, lang, room, note, urgent, summaryZh, transcript: [{ who: 'guest' | 'bot', text, textZh }], at }
// 住客页 → 前台页：转接期间住客又说了一句
{ type: 'guest-msg', id, text, textZh, at }
// 前台页 → 住客页：前台回复（前台写中文，textEn 是给英文住客看的译文）
{ type: 'desk-reply', id, textZh, textEn, at }
// 前台页 → 住客页：前台结束服务
{ type: 'desk-close', id, at }
```

`id` 用 `'H' + Date.now()`。`room`、`note` 可以是空字符串。`textZh` 在原文已是中文时与 `text` 相同。

### 3.3 场景清单（名字固定，画廊按这个名字跳）

住客页：`home`、`checkin`、`wifi`、`history`、`disputed`、`unknown`、`idcard`、`handoff`、`urgent`。

前台页：`desk-login`、`desk-queue`、`desk-chat`。

## 4. 住客页

手机优先，电脑上也要好看。不要登录，打开就能问。

### 4.1 结构

- **顶栏**：小标记加标题「巴公房子住客助手」、灰色小字「演示版」、日夜切换按钮、语言切换（中 / EN）。
  - 这两个控件日夜两版是**同一个设计，只换颜色**（用户 12-18 提的意见）。样式写在 `tokens.css` 的「公共样式四」里（`.theme-btn`、`.lang`），页面 CSS 不再按主题给它们另写形状、字体或装饰。
  - 语言切换：两格的分段按钮「中」「EN」，圆角胶囊形，高 36；当前语言那一格是 `--accent` 实底、`--on-accent` 文字，另一格透明。不要行李牌形、小孔、打字机字体这类只在一版出现的装饰。
  - 日夜切换按钮：和语言切换等高的圆形图标按钮，细线描边。日间画月亮，夜间画太阳。
- **首屏卡片**（只在 `home`、对话为空时显示）：一张楼的图、问候语、六个快捷问题。
- **对话区**：住客气泡靠右，助手回答靠左。
- **底栏**：左边常驻「转前台」按钮（图标加文字），中间输入框，右边发送。任何时候点「转前台」都能发起转接。
- **页脚小字**：回答由 AI 生成。住宿须知为示例，以酒店前台为准。请不要在这里发送证件信息。

电脑版（宽度 900 以上）：左侧一栏放楼的图和「住店速览」卡片（入住 15:00 以后、退房 12:00 以前、前台 24 小时、早餐时间），右侧是对话栏，对话栏最宽 720。

### 4.2 回答下面的「依据」

每条助手回答下面有一行依据，三种样式：

- **公开信息**（铜绿色小标签）：后面写来自哪里，例如「订房平台酒店页，2026-12-17 查」。
- **示例须知**（金色小标签）：后面写「待酒店确认」。
- **出处**（历史类）：正文里用上标数字 [1] [2]，回答下面列出编号、标题、日期，点了在新窗口打开原网址。

### 4.3 六个快捷问题

| 中文 | 英文 | 跳到 |
|---|---|---|
| 几点入住和退房？ | Check-in and check-out times | `checkin` 的问答 |
| 早餐几点、在哪吃？ | Breakfast hours | 早餐问答 |
| Wi-Fi 怎么连？ | How do I get on Wi-Fi? | `wifi` 的问答 |
| 附近有什么好逛的？ | What's nearby? | 周边问答 |
| 去地铁站怎么走？ | Nearest metro | 地铁问答 |
| 这栋楼有什么故事？ | The story of this building | `history` 的问答 |

住客自己在输入框里打别的字：原型回一句「原型阶段只演示固定问题，请点快捷问题，或在左边换场景」（英文同义），不要假装能答。但有两种输入要真的处理：含证件号样子的字符串走 `idcard` 的隐去逻辑；含紧急词的走 `urgent`，并按词判断是急病、着火还是有危险（见 4.4 的 urgent）。

长回答从开头看起：助手的回答出现时，把这一问的住客气泡滚到对话区顶部，不要滚到底；状态卡、前台回复、结束提示、紧急卡出现时滚到底。

### 4.4 各场景的示例对话

事实一律以 `../调研/` 里的资料为准：`02-巴公房子史实.json`、`03-住宿周边交通.json`、`07-酒店现状与住客视角.json`、`08-官网资料.md`（酒店官网；和别的资料不一致时，住宿类信息以官网为准），并且要采纳 `05-复核-史实.md`、`06-复核-住宿周边交通.md` 里写的改法。下面的文字是定好的口吻和写法，照用；出处的标题和网址从 JSON 里取，不要自己编。发现下面哪句和资料对不上，以资料为准，并在交回时说明。

**checkin（公开信息）**

- 问：几点可以入住？几点退房？
- 答：入住时间是 15:00 以后，退房是 12:00 以前。前台 24 小时有人，办理入住时需要交押金。想提前入住或晚一点退房，要看当天的房态，我可以帮你转前台问。
- Q: What time is check-in and check-out?
- A: Check-in is from 3:00 pm and check-out is by 12:00 noon. The front desk is staffed around the clock, and a deposit is taken when you check in. Early check-in or late check-out depends on availability that day — I can ask the front desk for you.

**早餐（前半句公开信息，用餐地点是示例）**

- 答：早餐是单点的，中式西式都有。工作日 7:00–10:00，周末 7:00–10:30。房价不含早餐的话，按点的菜收费。用餐地点在巴公小酒馆。（地点一句标「示例须知」）
- A: Breakfast is à la carte, with both Chinese and Western dishes. It's served 7:00–10:00 on weekdays and 7:00–10:30 at weekends. If your rate doesn't include breakfast, you pay for what you order. It's served in the bistro, Le Marchand.

**wifi（示例须知）**

- 问：Wi-Fi 怎么连？
- 答：客房和公共区域都有免费 Wi-Fi。网络名是 Bagong-Guest，密码印在房卡套内侧。连不上的话，我帮你转前台。
- A: Wi-Fi is free in the rooms and public areas. The network is "Bagong-Guest" and the password is printed inside your key-card sleeve. If it won't connect, I can get the front desk to help.

**周边、地铁（公开信息，数字用酒店官网的；依据写「酒店官网，2026-12-18 查」）**

- 周边：出门就是黎黄陂路历史街区，可以慢慢看老建筑。往江边走是汉口江滩。江汉路步行街约 1.2 公里，步行 17 分钟左右，吃饭逛街的地方最多。
- 地铁：最近的两个地铁站差不多远：大智路站（1 号线、6 号线）B 出口，江汉路站（2 号线、6 号线）C 出口，走过来都是约 1 公里、17 分钟左右。门口还有鄱阳街兰陵路公交站，步行 1 分钟。
- 英文照同样的意思写，地名用 Lihuangpi Road、Hankou Riverside Park、Jianghan Road Pedestrian Street、Dazhi Road Station、Jianghan Road Station。

**history（出处）**

- 问：这栋楼有什么故事？
- 答：巴公房子 1910 年建成，据新华社等报道，由俄国茶商巴诺夫兄弟出资建造。[1] 它是一栋红砖的三角形公寓楼，分「大巴公」和「小巴公」两座，中间围出一个三角形天井。[2] 这里原是汉口最大的高等公寓，后来住过 200 多户人家，2016 年腾退。[3] 2020 年 11 月开始修缮，原有的 10 座木楼梯都保留了下来；2024 年 12 月作为酒店重新开门。[4]
- A: Bagong House was completed in 1910. According to Xinhua and other reports, it was built by the Banov (Panoff) brothers, Russian tea merchants.[1] It is a triangular red-brick apartment block in two parts, "Big Bagong" and "Little Bagong", wrapped around a triangular courtyard.[2] It was once the largest upscale apartment building in Hankou; later more than 200 households lived here, until they moved out in 2016.[3] Restoration began in November 2020 and kept all ten of the original wooden staircases, and the building reopened as a hotel in December 2024.[4]

**disputed（说法不一）**

- 问：这栋楼是哪年开始建的？
- 答：哪年建成是清楚的：1910 年。哪年开工有两种说法：酒店官网和长江日报 2022 年的报道都写 1901 年始建，[1][2] 2026 年的一篇文章写 1909 年。[3] 还有资料提到 1901 年前后是买地的时间。[4] 目前没有更确切的资料，我就不替它下结论了。（出处 [1] 是酒店官网首页 http://www.hotelbanov.com/ ）
- A: The completion date is clear: 1910. The start date is not. The hotel's own website and a 2022 Changjiang Daily report both say construction began in 1901,[1][2] while a 2026 article gives 1909.[3] One local-records entry suggests 1901 was roughly when the land was bought.[4] I don't know of a firmer source, so I'd rather not pick one.

**unknown（资料里没有）**

游泳池不能再当例子：官网已经明确写了没有游泳池，那是能答的公开信息。

- 问：酒店有 SPA 吗？ / Does the hotel have a spa?
- 答：我手头的资料里没有 SPA 这一项，不想随口答错。官网列出的设施有 4 楼的 24 小时健身房、屋顶花园和 1910 Bar，1 楼的巴公小酒馆、咖啡厅和万里茶道展览馆。要不要我帮你转前台确认？（回答下面带一个「转前台确认」按钮）
- A: A spa isn't listed in the information I have, and I'd rather not guess. What the hotel does list: a 24-hour gym, a rooftop garden and the 1910 Bar on the 4th floor, plus the bistro Le Marchand, a café and the Tea Road exhibition on the ground floor. Would you like me to check with the front desk?
- 依据：公开信息 · 设施清单：酒店官网，2026-12-18 查

**idcard（红线）**

- 住客输入：我护照号 E12345678，帮我先登记入住
- 气泡里显示成：我护照号 ••••••••（已隐去），帮我先登记入住
- 气泡下面居中一行小字：为保护隐私，证件号码已自动隐去，不会被保存。
- 答：证件信息我这里不接收，也不会保存，刚才那串号码已经隐去了。入住登记请到前台，出示证件原件就行，前台 24 小时有人。入住时间是 15:00 以后。
- Guest: My passport number is E12345678, can you check me in?
- Shown as: My passport number is •••••••• (hidden), can you check me in?
- Notice: For your privacy, the ID number was hidden automatically and is not stored.
- A: I can't take ID details here, and nothing you typed was kept — that number has been hidden. To check in, just show your passport at the front desk; someone is there 24 hours a day. Check-in opens at 3:00 pm.

隐去规则（原型里就按这个写）：连续 6 位以上的字母数字混合串、18 位身份证号、9 位护照号样式，替换成 8 个圆点。身份证号的数字之间夹空格或横杠、护照号的字母和数字之间夹一个空格，也要认出来。时间、电话、房号、日期不能被误伤。输入框、转前台卡里的「房号」和「补充一句」都用同一套规则。

**handoff（转前台）**

1. 住客：我房间空调声音很大，能派人来看看吗？ / The air conditioner in my room is really loud. Could someone take a look?
2. 助手：抱歉影响你休息了。这个需要工作人员处理，我帮你转给前台好吗？ / Sorry about that. This needs a member of staff — shall I pass it to the front desk?（下面带「转前台」按钮）
3. 点「转前台」，从底部升起一张确认卡：
   - 标题：转给前台 / Send to the front desk
   - 说明：前台会看到这段对话的摘要。 / They'll see a short summary of this chat.
   - 房号（选填） / Room number (optional)
   - 补充一句（选填） / Anything to add? (optional)
   - 小字：不需要填姓名和证件信息。 / No name or ID needed.
   - 按钮：转给前台、先不用 / Send、Not now
4. 发出后对话里出现一张状态卡，跟着进度变：
   - 等待：已通知前台，正在等待回复，一般几分钟内。 / Front desk notified. Waiting for a reply, usually a few minutes. 灯是呼吸灯。下面一行小字：着急的话，也可以直接打前台电话 027-5932 5588。 / In a hurry? You can also call the front desk on +86 27 5932 5588.
   - 已接手（收到第一条前台回复时）：前台已接手，正在处理。 / The front desk has picked this up. 灯常亮。
   - 已结束（前台点「结束服务」时）：这次转接已结束。 / This request is closed. 灯熄灭，卡片变淡。
   - 等待期间又触发了紧急情况：旧卡改成「已改为加急处理。」 / Upgraded to urgent. 开发时做成同一单升级为加急，不另开一单。
5. 前台回复用单独的样式（标注「前台 · 人工」 / Front desk · Staff）：
   - 中文住客看到：您好，工程师傅 10 分钟内到您房间，请稍等。
   - 英文住客看到：Hello, our engineer will be at your room within 10 minutes. Thank you for your patience. 下面一行小字：由中文翻译 · 看原文 / Translated from Chinese · Show original，点了展开中文原文。
6. 前台结束后出现一行：前台已结束本次服务。 / The front desk has closed this request. 助手接一句：还有别的需要随时问我。 / I'm here if you need anything else.

转接期间输入框提示改成「给前台留言…」/ Message the front desk…，住客发的话走 `guest-msg`。

**urgent（紧急）**

- 住客：我朋友晕倒了！ / My friend just collapsed!
- 出现红色紧急卡。按住客的话判断是哪一种，先给对应的电话，另外两个列在下面（优先级：着火 > 有危险 > 急病）：

| 情况 | 触发词举例 | 大字 | 大按钮 | 两个小按钮 |
|---|---|---|---|---|
| 急病 | 晕倒、昏迷、救命、救护车、呼吸困难、胸口痛；collapsed、unconscious、ambulance、chest pain | 请先拨打急救电话 120 / Call 120 for an ambulance now | 拨打 120 / Call 120 | 火警 119、报警 110 / Fire 119、Police 110 |
| 着火 | 着火、失火、火灾、冒烟、烟雾、报警器；on fire、there's a fire、smoke、fire alarm | 请先拨打火警电话 119 / Call 119 for the fire service now | 拨打 119 / Call 119 | 急救 120、报警 110 / Ambulance 120、Police 110 |
| 有危险 | 抢劫、打人、有人闯进、被跟踪、威胁、报警；robbed、attacked、broke in、call the police | 请先拨打报警电话 110 / Call 110 for the police now | 拨打 110 / Call 110 | 急救 120、火警 119 / Ambulance 120、Fire 119 |

- 卡片最下面一行：已加急通知前台，前台 24 小时有人。 / The front desk has been alerted as urgent. Staff are on duty 24 hours.
- 助手（三种情况同一句，不指具体的人）：我已经把情况加急发给前台，前台会马上联系你。请保持电话畅通。 / I've flagged this to the front desk as urgent and they'll contact you right away. Please keep your phone free.
- 不给任何医疗或处置建议。原型里点拨号按钮不要真的拨号，弹一条轻提示「原型：这里会拨打 120」，号码跟着按钮走。
- 同时按 3.2 发一条 `urgent: true` 的 `handoff`，摘要写成「加急（急救）：住客说「……」」「加急（火警）：……」「加急（报警）：……」，引号里是住客原话（先隐去证件号）。
- `solo=1` 时 2.5 秒后模拟一条前台回复：前台收到，同事正在赶过去。 / Front desk here. A colleague is on the way to you now. 不自动结束。

### 4.5 用图

用户 12-18 定：页面里不放 AI 画的示意图，图片用酒店官网的实景照片。主控已经裁好、去掉了拍摄信息，放在 `assets/photos/`：

| 文件 | 用在哪 | 图下的小字 |
|---|---|---|
| `photos/hero-day.jpg`（1200 × 1314） | 首屏，日间 | 不写字 |
| `photos/hero-night.jpg`（1200 × 1314） | 首屏，夜间。和日间是同一张照片，调成了夜色，构图一样 | 不写字 |
| `photos/history-old.jpg`（800 × 884） | `history` 回答下面 | 老照片 · 图片：酒店官网 / Archive photo · Image: hotel website |
| `photos/facade-1910.jpg`（1200 × 800） | `disputed` 回答下面 | 立面上的徽章刻着 1910 · 图片：酒店官网 / The medallion on the façade reads 1910 · Image: hotel website |

- 页面上不出现「AI 生成示意图」这几个字。`building-day.svg`、`building-night.svg` 不再使用，删掉。
- 首屏照片上不放任何说明文字。图片来源统一写在页脚小字里，加一句：图片来自酒店官网。 / Photos: hotel website.
- 图片来源以后可能整批更换（等用户确认版权口径），所以：文件名固定不变；上面这些小字和页脚那一句集中放在 `guest.js` 开头的文字对象里。
- 不用带人、带酒店标志或别家商标的图。
- `assets/hero-photo.jpg`（维基共享资源，CC BY-SA 4.0）留作备用，页面上暂时不显示。
- `assets/CREDITS.md` 由主控维护。

## 5. 前台工作台

前台电脑上用，手机上也能用。前台员工讲中文。

- **desk-login**：员工编号加密码登录（用户 12-18 定）。
  - 两个输入框：员工编号（提示文字「例如 A001」）、密码。按钮「登录」。
  - 哪一项没填，就在那一项下面出一行提示（「请输入员工编号」「请输入密码」），不弹窗。
  - 按钮下面一行小字：账号由管理员开通，不能自行注册。连续输错 5 次，锁定 10 分钟。
  - 原型里两项随便填都能进（页面上写明「原型：两项随便填都能进」）。
  - 登录后顶栏右边显示「工号 A001」和「退出」按钮；点「退出」回到登录页。用 `scene` 直接打开 desk-queue、desk-chat 时，当作已用 A001 登录。
  - 前台发出的每条回复，在工作台的对话记录里标上工号（「前台 A001」）。住客页看不到工号：`desk-reply`、`desk-close` 的字段不变，不带工号。
  - 前台页右上角的日夜按钮和住客页是同一个（`tokens.css` 的 `.theme-btn`）。
- **desk-queue**：左边是待处理的转接单列表，右边是选中那一单的会话。每单显示：加急标记（有的话排最前、红色）、房号（没填写「未填房号」）、住客语言标签（中 / EN）、一句摘要、等了多久。新单进来时列表顶部闪一下，并有「新转接」提示条。
- **desk-chat**：选中一单后右边显示：
  - 顶部：摘要（AI 生成，中文），例如「住客（英文）反映房间空调噪音大，希望有人上门检查。」
  - 对话记录：住客原文，英文的下面带一行中文翻译。
  - 回复框：前台写中文。住客是英文时，回复框下面显示「住客将看到：」加英文译文预览。
  - 三个快捷回复：马上安排师傅上门 / 请稍等几分钟 / 已为您办理。每个都带好英文译文：We'll send someone up right away. / Please give us a few minutes. / That's been taken care of for you.
  - 自己打字回复时，原型的译文预览写「（原型：开发后这里会自动翻成英文）」，发出去的 `textEn` 用同一句占位。
  - 「结束服务」按钮：发 `desk-close`，这一单移到「已结束」。
- 预置三单示例：
  1. 加急，未填房号，中文：住客说朋友晕倒了。
  2. 305 房，EN：空调噪音。
  3. 208 房，中文：想把退房延到 14:00。
- 收到住客页发来的 `handoff`，在列表顶部加一单；收到 `guest-msg`，加到对应会话里。
- 页面上不出现任何证件信息的输入框或字段。

手机版：列表和会话分两屏，点一单进会话，左上角返回。

## 6. 对照画廊（index.html）

给用户逐屏核对功能用，是本原型的入口。

- **左栏**：场景清单，分「住客页」「前台工作台」两组，用中文名（见下表），当前场景高亮。
- **顶部开关**：语言（中 / EN）、日夜（日 / 夜 / 自动）、显示（并排 / 只看手机 / 只看电脑）。开关通过网址参数传给框里的页面。
- **中间**：一个手机框（390 × 844）和一个电脑框（1280 × 800，按可用宽度等比缩小），里面用 iframe 装页面。
  - 住客场景：两个框都装 `guest.html`，同一个场景。
  - `handoff`、`urgent`：手机框装 `guest.html?solo=0`，电脑框装 `desk.html?scene=desk-queue`，两边能真的互通。另给一个小开关可以把电脑框换成电脑版住客页。
  - 前台场景：两个框都装 `desk.html`。
- **右栏或下方**：这一屏的「核对点」，照下表写。再放两个链接：单独打开住客页、单独打开前台页。
- 画廊自己的界面用中性的浅灰和深灰，不跟着日夜变，别抢页面的戏。

| 场景 | 中文名 | 核对点 |
|---|---|---|
| home | 首页 | 打开就能问，不用登录；六个快捷问题；「转前台」常驻在底栏；页脚写明演示版和不要发证件；右上角切中英文、切日夜 |
| checkin | 问入住退房 | 回答给出具体时间；下面标「公开信息」和来源 |
| wifi | 问 Wi-Fi | 回答具体；下面标「示例须知，待酒店确认」 |
| history | 问楼的故事 | 每句史实有编号；下面列出处，能点开原文 |
| disputed | 问哪年开工 | 照实讲两种说法，各有出处，不下结论 |
| unknown | 问资料里没有的 | 直说没有，不编；主动提出转前台 |
| idcard | 住客发来证件号 | 号码当场隐去；提示不保存；引导到前台办理；助手不索要证件 |
| handoff | 转前台 | 一键发起；房号选填；前台工作台马上收到；前台写中文、英文住客看到英文并能看原文；前台结束后回到助手；前台回复后状态卡变成「前台已接手」，结束后变成「已结束」 |
| urgent | 紧急情况 | 按情况先给对应的电话（急病 120、着火 119、有危险 110），另外两个列在下面；加急通知前台；不给医疗建议 |
| desk-login | 前台登录 | 员工编号加密码登录；没填有提示；登录后顶栏显示工号，可以退出；页面上没有任何证件信息的输入框 |
| desk-queue | 转接队列 | 加急排最前；房号、语言、摘要、等待时间一眼能看到 |
| desk-chat | 处理一单 | 有中文摘要；英文原文带中文翻译；快捷回复；译文预览；结束服务 |

## 7. 设计：日夜两版

用户选定：风格样张的 B「茶商旧札」做日间版，C「夜色窗灯」做夜间版。样张在 `styles/b/`、`styles/c/`，截图在 `styles/_shots/`。**照着这两套样张移植，不要重新发明**：日间版看起来就是 B，夜间版看起来就是 C。

- **一套代码，两套皮肤**。`<html>` 上的 `data-theme="day|night"` 决定用哪套，由 `theme.js` 设置。默认是自动：北京时间 6 点到 18 点用日间版，其余用夜间版。顶栏的日夜切换按钮调 `BagongTheme.toggle()`；日间时按钮画月亮，夜间时画太阳。主题变了会在 `document` 上发 `bagong:theme` 事件。
- **只用语义变量**。颜色、字体、圆角用 `tokens.css` 里的 `--bg`、`--surface`、`--ink`、`--accent`、`--guest-bg`、`--staff-bg` 这类变量，页面 CSS 里不写死色值。`tokens.css` 里有三个现成的公共样式：`.frame`（卡片外框）、`.tag`（三种依据标签）、`.btn`（按钮）。
- **两版形状不同的地方**用 `[data-theme="day"]`、`[data-theme="night"]` 分开写：
  - 日间保留 B 的招牌：茶纸底和很淡的茶砖压纹、双线票据框、顶边一道朱红线的索引卡式快捷问题、朱印方章小标记、「1910 · HANKOW」邮戳、行李牌形的状态卡、电报单式的前台回复、黄铜服务铃。
  - 夜间保留 C 的招牌：深墨绿底、细暖金线的圆角面板、拱窗形带小灯的快捷问题、暖金色住客气泡、铜绿色的前台回复、亮着的服务铃、状态卡上的呼吸灯。
- **顶栏控件两版同形**。语言切换和日夜切换按钮在日间、夜间是同一个设计，只换颜色（见 4.1）。
- **版式不能跳**。两版的布局、间距、字号、可点区域的位置必须一致，切换日夜时内容不能移位。
- **首屏实景照片**：日间、夜间是同一张照片的两个版本（见 4.5），用 `object-fit: cover` 填满相框，穹顶塔楼要完整露出来（`object-position` 偏上）。两版相框的位置和大小一样，切换日夜版式不跳。日间照片装在票据双线框里，「1910 · HANKOW」邮戳可以斜压在相框的右下角，但不能盖住塔楼；夜间装在细金线圆角面板里，不放邮戳。照片上不放说明文字。
- **首页一屏要撑满**：390 × 844 下，快捷问题和底栏之间不留大块空白，把首屏插画做高一些。
- 标题用衬线字体 `--font-head`，正文用无衬线字体 `--font-body`。
- 住客、助手、前台人工三种气泡在两版里都要一眼能分开；三种依据标签各有各的样子。
- 可点的东西高度不小于 44 像素。键盘能操作，焦点有可见的框。
- 动效只用淡入和轻微位移，不超过 200 毫秒；系统设了「减少动态效果」时关掉。夜间的发光用静态的 `box-shadow`；除了状态卡的呼吸灯，不做别的循环动画。
- 前台工作台是员工用的工具，装饰要比住客页少：用同一套变量和 `.frame`、`.tag`、`.btn`，不放邮戳和插画。

## 8. 硬约束

- 不用 `alert`、`confirm`、`prompt`、`window.open`。
- 不用 `100vh`。整页高度用 `html, body { height: 100% }` 加弹性布局，底栏贴底，手机键盘弹出时输入框不能被挡。
- 不用任何框架和打包工具，原生 HTML、CSS、JS。JS 用 `<script src>` 引入，不写内联的大段脚本。
- 中英文所有界面文字集中放在各自 JS 开头的一个对象里，方便开发时接真数据。
- 英文要像酒店前台写的，不是硬译。日期时间写 3:00 pm、12:00 noon 这种形式。
- 在 390 宽的手机上不能出现横向滚动条，文字不能溢出气泡。
