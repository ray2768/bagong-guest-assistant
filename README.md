# 巴公房子住客助手（演示版）

Bagong House Guest Assistant is a bilingual (中文 / English) guest assistant for a heritage hotel in Hankou, Wuhan. It answers questions about check-in, facilities, the neighbourhood and the building's history with sources, and hands the guest over to a front-desk workbench where Chinese-speaking staff can serve English-speaking guests. It is a hackathon demo and is not affiliated with the hotel.

> 这是 SAIG 线下赛「接订单」第 32 号订单的参赛作品，是**演示版**。它与武汉风貌巴公邸酒店（巴公房子）及其运营方没有隶属、合作或授权关系，不使用酒店标志。页面上标「示例须知」的内容是自拟的，一切以酒店实际规定为准。

<p>
  <img src="截图/01.png" width="230" alt="住客首页">
  <img src="截图/02.png" width="230" alt="历史问答带出处">
  <img src="截图/03.png" width="230" alt="英文夜间问答">
</p>
<p>
  <img src="截图/04.png" width="700" alt="前台工作台：英文住客转来的报修单">
</p>
<p>
  <img src="截图/05.png" width="700" alt="前台工作台：加急单">
</p>

每张图的看点见 [`亮点与截图说明.md`](亮点与截图说明.md)。

## 它特别在哪

- **答案带来历。** 资料库 104 条分三类：公开信息 42 条、自拟的示例须知 27 条、史料 35 条。回答用到哪一条，页面就亮哪种标签：「公开信息」写明出处和查证日期，「示例须知」注明待酒店确认。资料里没有的，直说没有，不编。
- **史料说法不一时，不替史料下结论。** 这栋楼哪年开建，酒店官网写 1901 年，长江日报的一篇文章写 1909 年。助手把几种说法都讲出来，每句带编号上标，点开「出处」就是原文链接。
- **前台不懂英文，也能接待外宾。** 用英文界面的住客，消息到了前台自动配上中文翻译和一句中文摘要；前台用中文写回复，点一下出英文译文，还能手改；住客收到的是英文，也能点开看中文原文。
- **不收集证件信息，靠代码把关。** 像身份证号、护照号的字串，住客一发出就在页面上变成圆点；服务端在每个入口再隐去一次，然后才存档、才发给模型。这套规则有 33 条正反例测试。
- **急事不等 AI。** 住客说到晕倒、着火、抢劫，页面不调用模型，直接弹出 120 / 119 / 110 拨号卡，同时自动给前台发一张排在最前的加急单。
- **交之前先自己考自己。** 80 道模拟提问（中英文各 40）用真模型跑了 7 轮，每轮由两个扮演评审的 AI 逐题打分，再照问题改。最后一轮中英文各 35 题通过、5 题偏弱、0 题不合格。

## 跑起来

需要 Node.js（开发和测试用的是 Node 26）。模型接的是 [DeepSeek](https://platform.deepseek.com/) 官方接口，要用你自己的接口钥匙。没有钥匙也能跑，那时是 mock 模式，回答都带【MOCK】。

```sh
cd app
npm install
cp .env.example .env.local      # 填 DEEPSEEK_API_KEY；不填就是 mock 模式
npm run add-staff -- A001       # 建前台账号，随机密码写在 data/staff-passwords.local.txt
npm start
```

- 住客页：<http://127.0.0.1:4132/>
- 前台工作台：<http://127.0.0.1:4132/desk>，用上面建的工号和密码登录。
- macOS 上也可以双击根目录的 `启动.command`（里面的 Node 路径是作者电脑上的，按你的环境改）。

更多说明见 [`app/README.md`](app/README.md)，五分钟演示怎么走见 [`演示步骤.md`](演示步骤.md)。

检查：

```sh
cd app
npm run typecheck      # 类型检查
npm run test:redact    # 证件号隐去规则的正反例
```

## 钥匙和密码

**这个仓库里没有任何钥匙或密码。** 下面这些只存在你自己的电脑上，已经写进 `.gitignore`，请不要提交：

| 文件 | 里面是什么 |
|---|---|
| `app/.env.local` | DeepSeek 接口钥匙 |
| `app/data/accounts.json` | 前台账号（密码加盐哈希） |
| `app/data/staff-passwords.local.txt` | 前台账号的明文密码 |
| `app/.runtime/` | 运行数据：会话和转接单 |

文档里出现的工号 `A001` 只是演示用的工号。要把服务放到公网，先用 `npm run add-staff` 给每个工号重新生成随机密码。

## 目录

| 路径 | 内容 |
|---|---|
| `app/` | 产品本体：Node.js + Hono 服务端，原生 HTML / CSS / JS 页面，资料库 `data/kb/kb.json` |
| `说明.md` | 一页说明：怎么用、怎么对应验收标准、红线怎么守 |
| `亮点与截图说明.md`、`截图/` | 亮点和五张截图，`截图/备用/` 是备用图 |
| `演示步骤.md` | 五分钟演示脚本 |
| `自查记录.md`、`自测/` | 自测结果、80 道模拟提问、七轮答卷、测试脚本和评审脚本 |
| `调研/` | 资料调研和复核笔记，史实都带出处 |
| `ui/` | 界面稿。`ui/bagong-v2/` 是定稿，产品页面照它做；其余是第 1 版原型和风格样张 |
| `方案.md`、`交接.md` | 动手前的方案和中途的交接记录，原样保留 |

两点提醒：

- `自测/脚本/`、`自测/评审工作流/` 等处原来写着作者电脑上的路径，这里统一换成了 `<本机项目目录>`。浏览器自动化脚本依赖作者本机的一个 Playwright 小工具，要跑得先换成你自己的。上面的 `npm run typecheck` 和 `npm run test:redact` 不受影响。
- 第 1 版原型（`ui/guest.html` 等）用过四张酒店官网的照片，版权归酒店，没有放进仓库，所以打开它会缺图。定稿和产品都不用这四张。

## 素材与许可

- 代码按 [MIT 许可证](LICENSE) 开源。
- 图片不在 MIT 范围内，来源和许可见 [`app/public/assets/CREDITS.md`](app/public/assets/CREDITS.md)：
  - `hero-photo.jpg` 是 Windmemories 拍摄的实景照片，来自维基共享资源，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。
  - 四张建筑插画（`corner-*.jpg`、`hankow-*.jpg`）是 **AI 生成**的示意图，不是实景照片；页面上带「AI 生成」角标。
- 资料库里的事实来自酒店官网、订房平台和公开报道，每条都带出处；「示例须知」是自拟的。酒店和建筑的名称归各自权利人所有。
