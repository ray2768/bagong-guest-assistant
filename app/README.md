# 巴公房子住客助手（订单 #32）· 服务端

住客页、前台页和接口由同一个服务托管（接口约定见 `CONTRACT.md`）。

## 跑起来

```sh
export PATH="$HOME/.local/node-current/bin:$PATH"
cd app
cp .env.example .env.local      # 填 DEEPSEEK_API_KEY；不填就是 mock 模式
npm run add-staff -- A001       # 建前台账号，密码在 data/staff-passwords.local.txt
npm start                       # http://localhost:4132
```

- 住客页 `/`，前台工作台 `/desk`。启动日志里的 `lan` 列出局域网地址，同一 Wi-Fi 下手机打开 `http://<局域网 IP>:4132`。
- `GET /api/health` 的 `llm` 是 `deepseek` 才是真模型；`mock` 时所有回答带【MOCK】，不能给评委演示。
- 资料库 `data/kb/kb.json` 和人设 `server/prompt/persona.md` 改了不用重启（2 秒内生效）。
- 运行数据（会话、转接单）在 `.runtime/`；删掉它再启动，就回到只有两单示例的状态（`SEED_DEMO=0` 则一单都没有）。
- 前台账号在 `data/accounts.json`（scrypt 加盐），同一工号连续输错 5 次锁 10 分钟；重启服务后前台要重新登录。

## 检查

```sh
npm run typecheck      # 类型检查
npm run test:redact    # 证件号隐去规则的正反例
```

联调用 mock + 小样例资料：

```sh
MOCK_LLM=1 PORT=4182 KB_FILE=scripts/fixtures/kb.sample.json RUNTIME_DIR=/tmp/bagong-rt npm start
```

## 不进 git

`.env.local`、`.runtime/`、`data/accounts.json`、`data/staff-passwords.local.txt`。

## 目录

| 文件 | 作用 |
|---|---|
| `server/node.ts` | 入口：读 `.env.local`、预置示例单、启动 |
| `server/app.ts` | 全部接口、同源校验、限流、静态页面 |
| `server/llm/openai-compat.ts` | DeepSeek 流式对话（重试、看门狗、关思考、内容安全）+ 非流式小任务 |
| `server/llm/tasks.ts` | 中→英、英→中翻译，转前台摘要 |
| `server/llm/mock.ts` | mock 回答（带真实的 `[[id]]` 标记） |
| `server/prompt/index.ts` | 系统提示（人设 + 资料库）和每轮的「本轮情况」 |
| `server/kb.ts` | 读资料库和人设，文件变了自动重读 |
| `server/markers.ts` | `[[P03]]` / `[[HANDOFF]]` → basis 事件和 offer-handoff 卡片 |
| `server/desk.ts` | 转前台：开单、追加、加急升级、留言、回复、结束、示例单 |
| `server/redact.ts` | 证件号隐去 |
| `server/staff.ts` | 前台账号、锁定、登录 token |
| `server/store.ts` | 会话和转接单落盘 |
| `scripts/add-staff.ts` | 新建或重置前台账号 |
| `scripts/test-redact.ts` | 隐去规则测试 |
