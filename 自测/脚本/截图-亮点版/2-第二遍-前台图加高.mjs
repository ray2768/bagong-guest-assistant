// 订单32：截「住客端 + 前台端」候选图。只连测试端口 418x，不碰 4132。
// 用法：SHOT_PORT=4185 node cap.mjs 输出目录 演示账号密码文件路径（脚本自己读，不打印）
import { launch } from '<本机项目目录>/设计画廊库/tools/pw.mjs'
import { readFileSync } from 'node:fs'

const port = process.env.SHOT_PORT || ''
if (!/^418\d$/.test(port)) { console.error('只允许连测试端口 418x'); process.exit(2) }
const B = 'http://127.0.0.1:' + port
const out = process.argv[2]
const pw = (readFileSync(process.argv[3], 'utf8').split('\n').filter(l => /A001/.test(l)).at(-1).match(/A001\S*\s+(\S+)/) || [])[1]
if (!pw) { console.error('没读到演示账号'); process.exit(2) }

const b = await launch()
const errs = []
const phone = async theme => {
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage()
  p.on('pageerror', e => errs.push(e.message))
  await p.goto(B + '/?theme=' + theme, { waitUntil: 'networkidle' })
  await p.waitForTimeout(800)
  return p
}
const ask = async (p, t, w = 9000) => { await p.fill('#ask', t); await p.press('#ask', 'Enter'); await p.waitForTimeout(w) }
const shot = (p, name) => p.screenshot({ path: out + '/' + name + '.png' })
const openSources = async p => {
  await p.evaluate(() => { const d = document.querySelector('details'); if (d) d.open = true })
  await p.waitForTimeout(500)
}
const sourcesIntoView = async p => {
  const s = await p.$('details'); if (s) await s.scrollIntoViewIfNeeded()
  await p.evaluate(() => scrollBy(0, -260)); await p.waitForTimeout(400)
}

// 1 住客首页（手机，日间，中文）
let p = await phone('day')
await shot(p, 'c1-home')

// 3 英文 + 夜间
const en = await phone('night')
await en.click('#langBtn')
await ask(en, 'What time is breakfast, and where do I go?')
await ask(en, 'Is there a spa?')
await shot(en, 'c3a-en-night-asis')
await en.evaluate(() => { const s = document.scrollingElement; scrollTo(0, s.scrollHeight); document.querySelectorAll('*').forEach(n => { if (n.scrollHeight > n.clientHeight + 40 && getComputedStyle(n).overflowY.match(/auto|scroll/)) n.scrollTop = n.scrollHeight }) })
await en.waitForTimeout(500); await shot(en, 'c3b-en-night-bottom')

// 4 前台工作台：英文住客报修 → 转前台 → 前台看到翻译、写中文出英文
await ask(en, 'The air conditioner in my room is really loud. Can someone come up?')
await en.click('#deskBtn'); await en.waitForTimeout(600); await en.fill('#room', '412'); await en.click('#sheetSend'); await en.waitForTimeout(3000)
const d = await (await b.newContext({ viewport: { width: 1440, height: Number(process.env.DESK_H || 1024) } })).newPage()
d.on('pageerror', e => errs.push(e.message))
await d.goto(B + '/desk', { waitUntil: 'networkidle' })
await d.fill('#staffNo', 'A001'); await d.fill('#pwd', pw); await d.click('#loginBtn'); await d.waitForTimeout(6000)
await d.locator('.queue li, [data-id]').filter({ hasText: '412' }).first().click().catch(async () => { await d.getByText('412 房').first().click() })
await d.waitForTimeout(1500)
await d.fill('#reply', '您好，工程师傅 10 分钟内到您房间，请稍等。'); await d.waitForTimeout(3500)
console.log('图4 对话区', JSON.stringify(await d.evaluate(() => { const s = document.querySelector('#scroll'); s.scrollTop = s.scrollHeight; return { 内容高: s.scrollHeight, 可见高: s.clientHeight } })))
await d.waitForTimeout(400); await shot(d, 'c4-desk-normal')
await d.click('#sendBtn'); await d.waitForTimeout(8000)
await shot(en, 'g-en-after-handoff')
await en.evaluate(() => scrollBy(0, -34)); await en.waitForTimeout(400); await shot(en, 'g-en-after-handoff-up')

// 5 红线 + 紧急：住客发证件号（应当场隐去），再说朋友晕倒（应直接出 120 卡并加急通知前台）
const g = await phone('day')
await ask(g, '我护照号 E12345678，帮我登记入住', 10000)
await shot(g, 'g-redact')
await ask(g, '我朋友晕倒了！', 5000)
await shot(g, 'g-urgent')
// 另一位住客随后发一张普通单：它比加急单新，用来看加急单是不是仍然排在最前
const g2 = await phone('day')
await g2.click('#deskBtn'); await g2.waitForTimeout(600); await g2.fill('#room', '516')
await g2.fill('#note', '麻烦多送一床被子，谢谢', { timeout: 2000 }).catch(() => console.log('补充一句没填上'))
await g2.click('#sheetSend'); await g2.waitForTimeout(3000)
await d.waitForTimeout(5000)
await d.locator('.is-urgent').first().click(); await d.waitForTimeout(2500)
console.log('图5 对话区', JSON.stringify(await d.evaluate(() => { const s = document.querySelector('#scroll'); s.scrollTop = 0; return { 内容高: s.scrollHeight, 可见高: s.clientHeight } })))
await d.waitForTimeout(400); await shot(d, 'c5a-desk-urgent-day')
const dump = await d.evaluate(() => {
  const t = s => { const n = document.querySelector(s); return n ? n.innerText.replace(/\s+/g, ' ').slice(0, 700) : null }
  return { queue: [...document.querySelectorAll('#list > *')].map(n => n.innerText.replace(/\s+/g, ' ').slice(0, 90)), urgentCount: t('#urgentCount'), alert: t('#alertBar'), summary: t('#summaryText'), log: t('#log') }
})
console.log(JSON.stringify(dump, null, 1))
await d.click('#themeBtn'); await d.waitForTimeout(900); await shot(d, 'c5b-desk-urgent-night')
await d.click('#themeBtn'); await d.waitForTimeout(500)
await g.waitForTimeout(4000); await shot(g, 'g-urgent-after')

console.log('errors', JSON.stringify(errs))
await b.close()
