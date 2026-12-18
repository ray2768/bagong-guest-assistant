# 资料库 kb.json

助手只按这里的条目回答。服务端把全部条目拼进系统提示（人设在 `server/prompt/persona.md`），模型在用到某条的句子后面写 `[[id]]`，页面据此画「依据」行。

## 三种条目

| 前缀 | type | 是什么 | 必填 | 页面显示 |
|---|---|---|---|---|
| P | `public` | 酒店公开信息（官网、订房平台、公开出行资料） | `label.zh` / `label.en`：来自哪里 + 查的日期 | 「公开信息」标签 + label |
| S | `sample` | 酒店没公开、本演示自拟的示例须知 | — | 「示例须知 · 待酒店确认」 |
| H | `history` | 史料 | `source.title` / `url` / `date` / `publisher`，网址必须原样取自 `../调研/`，不许编 | 上标 [n] + 出处列表 |

每条都有 `zh` 和 `en` 两种说法，`topic` 取 `checkin|breakfast|wifi|facility|nearby|transport|history|policy|contact|other`。

## 怎么改

- 改内容：直接改对应条目的 `zh` / `en`，两种语言意思保持一致；英文按国际酒店前台的写法（3:00 pm、12:00 noon）。
- 酒店确认了某条示例：把它的 `type` 改成 `public`，补上 `label`，id 可以保留（id 只要求唯一，P/S/H 前缀只是习惯）。
- 新增：id 用 P/S/H + 两位数字，全局唯一；不要复用删掉的 id（旧对话记录里可能引用过）。
- 同一件史实说法不一：拆成几条 H，各带自己的出处，不要合成一条。
- 住宿类信息和别的资料不一致时，以酒店官网为准。
- 改完检查：`python3 -m json.tool data/kb/kb.json > /dev/null`；id 不重复；public 都有 label；history 都有 source.url。重启服务生效。

## 资料来源

`../调研/` 下 02（史实）、03（住宿周边交通）、07（酒店现状）、08（酒店官网摘录），并已按 05、06 两份复核改过。
