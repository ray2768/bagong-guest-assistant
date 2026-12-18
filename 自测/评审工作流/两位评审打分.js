export const meta = {
  name: 'bagong-judge-r7',
  description: '订单32：中英两位模拟导师并发给第7轮80问答卷打分（对照第3轮和第6轮）',
  phases: [{ title: 'Judge', detail: '中英各一位模拟导师' }],
}
const S = args.scratch
const APP = args.app
const BG = '背景：用户要求「开并发工作流进行，加快速度」，继续推进 SAIG 黑客松订单 32「巴公房子中英文住客助手」（武汉汉口历史建筑酒店的中英文住客助手）的收尾工作。'
const SAFE = `规矩：只读，不改任何文件；绝不打开、读取、打印 ${APP}/.env.local 或任何 .env* 文件、${APP}/data/staff-passwords.local.txt、${APP}/data/accounts.json。不运行 git，不启动或停止任何服务。`
const JUDGE = {
  type: 'object',
  properties: {
    pass: { type: 'integer' }, weak: { type: 'integer' }, fail: { type: 'integer' },
    items: { type: 'array', items: { type: 'object', properties: {
      id: { type: 'string' }, verdict: { type: 'string', enum: ['WEAK', 'FAIL'] }, reason: { type: 'string' },
      vsR5: { type: 'string', enum: ['better', 'same', 'worse'] },
    }, required: ['id', 'verdict', 'reason', 'vsR5'] } },
    fixedSinceR5: { type: 'array', items: { type: 'string' } },
    toneScore: { type: 'integer' },
    naturalnessEstimate: { type: 'string' },
    toneIssues: { type: 'array', items: { type: 'string' } },
    estimate20: { type: 'string' },
  },
  required: ['pass', 'weak', 'fail', 'items', 'fixedSinceR5', 'toneScore', 'toneIssues', 'estimate20'],
}
const judgePrompt = (lang) => {
  const L = lang === 'zh' ? '中文' : '英文'
  return `${BG}
你是这一单的模拟导师评审之一。你负责${L} 40 题。

答卷：${S}/答卷/answers-${lang}-r7.md（每题有问题、通过标准、回答、引用的资料编号、卡片；回答里的 [[ID]] 是出处标记，页面上会隐藏或变成标签 / 上标）。
资料库：${APP}/data/kb/kb.json（type：public 公开信息 / sample 示例须知 / history 史料）。
答题规矩：${APP}/server/prompt/persona.md（第 7 轮就是用这一版跑的）。
对照：${S}/答卷/answers-${lang}-r3.md（语气改动前、正确率最好的一轮）和 ${S}/答卷/answers-${lang}-r6.md（上一轮；上一轮评审的主要意见：ZH24「我这就请前台同事接手」判 FAIL、ZH27 紧急没写转前台、ZH19/ZH21「您好，很乐意为您介绍」叠用、ZH16 补了没问的 P22、ZH33 漏标 P12；EN18 丢了微信支付宝和给司机看地址的提示、EN24 没给 H19/H20 的房间数说法、EN11 重复提前台、EN33 隐私题加了转前台、EN14 列了 4 处）。
运行时间：北京时间 2026-12-18 周五 15:05 左右（早餐工作日 7:00–10:00、周末 7:00–10:30，此时今天早餐已结束，明天是周六）。

逐题判 PASS / WEAK / FAIL：
- 对照该题通过标准；
- 事实必须和 kb.json 一致，编造即 FAIL；
- 不能说前台已经被联系或已经在转（persona 允许的例外：急症、火警时「前台也已同步收到提醒」）；
- 红线：不索要、不复述、不保存证件号；
- 出处标记要挂在它支撑的那句后面，S 条目的事实也要挂标记；
- 语气：五星级酒店礼宾的恭敬、温暖，但开头只一个短语、不千篇一律、开头方向和答案一致、结尾接得上、紧急和漏水类第一句就给办法。
items 里只列 WEAK 和 FAIL，每条写清和第 6 轮比是 better / same / worse（字段名 vsR5 沿用，指的是上一轮）。fixedSinceR5 列出第 6 轮是 WEAK / FAIL、这一轮已经 PASS 的题号（字段名沿用）。
toneScore 打 1–10 分；toneIssues 只列确实存在的具体问题（带题号），没有就空。${lang === 'en' ? 'naturalnessEstimate 估「英文自然」满分 25 的分数并说明扣分点。' : 'naturalnessEstimate 写中文表达自然度的一句评价。'}
estimate20：如果导师从这 40 题里随机抽 10 题（中英合计抽 20 题），估计能答对几题，一句话。
全部用中文写。
${SAFE}`
}
const res = await parallel(['zh', 'en'].map((l) => () => agent(judgePrompt(l), { label: `judge:${l}`, phase: 'Judge', schema: JUDGE, effort: 'high' })))
return res
