import { launch } from '<本机项目目录>/设计画廊库/tools/pw.mjs'
const B = 'http://127.0.0.1:' + process.env.E2E_PORT, out = process.argv[2]
const errs = [], checks = []
const ok = (name, cond, extra = '') => { checks.push((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' | ' + extra : '')) }
const b = await launch()
const phone = async () => { const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', e => errs.push('guest ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('guest console ' + m.text()) }); await p.goto(B + '/?theme=day', { waitUntil: 'networkidle' }); return p }
const ask = async (p, t, w = 9000) => { await p.fill('#ask', t); await p.press('#ask', 'Enter'); await p.waitForTimeout(w) }

// 1 中文回答的翻译按钮
let g = await phone()
await ask(g, '健身房几点开？')
const lbl = await g.textContent('.tr-row .link-btn')
ok('中文回答按钮写 Translate to English', lbl === 'Translate to English', lbl)
await g.click('.tr-row .link-btn'); await g.waitForTimeout(6000)
const tr = await g.$eval('.tr-out', n => ({ hidden: n.hidden, text: n.textContent }))
ok('点开后出现英文译文', !tr.hidden && /[A-Za-z]{4}/.test(tr.text), tr.text.slice(0, 80))
ok('页脚提示已去掉', (await g.$('.fine')) === null)

// 2 英文住客转前台 → 前台接入语 → 手改英文 → 结束语
g = await phone(); await g.click('#langBtn')
await ask(g, 'The air conditioner in my room is really loud. Can someone come up?')
const lbl2 = await g.textContent('.tr-row .link-btn')
ok('英文回答按钮写 翻译成中文', lbl2 === '翻译成中文', lbl2)
await g.click('#deskBtn'); await g.waitForTimeout(500); await g.fill('#room', '612'); await g.click('#sheetSend'); await g.waitForTimeout(2500)
const d = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
d.on('pageerror', e => errs.push('desk ' + e.message)); d.on('console', m => { if (m.type() === 'error') errs.push('desk console ' + m.text()) })
await d.goto(B + '/desk', { waitUntil: 'networkidle' }); await d.fill('#staffNo', 'A001'); await d.fill('#pwd', process.env.STAFF_PASSWORD || ''); await d.click('#loginBtn'); await d.waitForTimeout(5000)
const head = await d.textContent('.convo-head')
ok('登录后自动打开新单', /612/.test(head), head.replace(/\s+/g, ' ').trim().slice(0, 40))
ok('接入语不算回复，仍是待回复', /待回复/.test(head))
await g.waitForTimeout(4000)
const staff1 = await g.$$eval('.staff .para', x => x.map(n => n.textContent))
ok('住客收到英文接入语', staff1.length === 1 && /connected with the Bagong House front desk/.test(staff1[0]), staff1[0])
const showOrig = await g.$$eval('.staff', x => x.map(n => /Show original/.test(n.textContent)))
ok('接入语不显示 Show original', showOrig.length === 1 && !showOrig[0])
ok('状态卡显示已接入', /connected with the front desk/.test(await g.textContent('.status')))
const autoTag = await d.$$eval('.auto-tag', x => x.length)
ok('前台对话里接入语标「系统自动发送」', autoTag === 1, String(autoTag))
await d.fill('#reply', '您好，我们马上安排工程部上门检查空调。')
const trBtn = await d.isVisible('#trNow')
ok('「译成英文」按钮可见', trBtn)
await d.click('#trNow', { timeout: 3000 }); await d.waitForTimeout(4000)
const prev = await d.textContent('#previewText')
ok('点按钮后出英文预览', /[A-Za-z]{4}/.test(prev), prev)
await d.click('#previewText'); await d.keyboard.press('End'); await d.keyboard.type(' Thank you for your patience.')
await d.click('#sendBtn'); await d.waitForTimeout(5000)
const staff2 = await g.$$eval('.staff .para', x => x.map(n => n.textContent))
ok('住客收到手改过的英文', staff2.length === 2 && /Thank you for your patience\.$/.test(staff2[1]), staff2[1])
await d.click('#closeBtn'); await d.waitForTimeout(1200)
const cf = await d.$('#confirmClose'); if (cf && await cf.isVisible()) { await cf.click(); await d.waitForTimeout(1200) }
await g.waitForTimeout(5000)
const staff3 = await g.$$eval('.staff .para', x => x.map(n => n.textContent))
ok('住客收到英文结束语', staff3.length === 3 && /has now ended/.test(staff3[2]), staff3[2])
const botAfter = await g.$$eval('.msg.bot .answer', x => x.map(n => n.textContent).at(-1))
ok('结束后不再补「I’m here if you need anything else.」', !/here if you need anything else/.test(botAfter || ''), botAfter)
ok('住客页显示已结束', /closed/i.test(await g.$$eval('.status', x => x.map(n => n.textContent).join(' '))))
await g.screenshot({ path: out + '/guest-en-flow.png' })

// 3 加急：晕倒 → 加急单 → 加急接入语
const u = await phone()
await ask(u, '我朋友晕倒了！', 3000)
// 页面是点按钮时才生成拨号链接（交给手机系统确认后拨出），所以这里点一下紧急卡的主按钮，看它发起的是不是 tel:120
await u.evaluate(() => { window.__dialed = []; const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { const h = this.getAttribute('href') || ''; if (/^tel:/.test(h)) { window.__dialed.push(h); return } return click.call(this) } })
const callBtn = u.locator('.urgent-card .urgent-call')
const callText = (await callBtn.count()) ? (await callBtn.first().textContent()).trim() : ''
if (callText) await callBtn.first().click()
const dialed = await u.evaluate(() => window.__dialed)
ok('紧急卡给出 120 拨号', /120/.test(callText) && dialed.length === 1 && dialed[0] === 'tel:120', callText + ' → ' + dialed.join(','))
await d.waitForTimeout(8000)
const head2 = await d.textContent('.convo-head')
await u.waitForTimeout(4000)
const ug = await u.$$eval('.staff .para', x => x.map(n => n.textContent))
ok('加急单收到加急接入语', ug.length >= 1 && /紧急求助/.test(ug[0]), (ug[0] || '') + ' | desk: ' + head2.replace(/\s+/g, ' ').trim().slice(0, 30))
await d.screenshot({ path: out + '/desk-urgent.png' })

console.log(checks.join('\n'))
console.log('errors', JSON.stringify(errs))
await b.close()
