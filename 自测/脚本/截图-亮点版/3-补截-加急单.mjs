// 只补截前台加急单这一张：窗口高度按对话内容自动加高，让红色提醒条和最后一句都露出来。只连测试端口。
import { launch } from '<本机项目目录>/设计画廊库/tools/pw.mjs'
import { readFileSync } from 'node:fs'
const port = process.env.SHOT_PORT || ''
if (!/^418\d$/.test(port)) { console.error('只允许连测试端口 418x'); process.exit(2) }
const B = 'http://127.0.0.1:' + port, out = process.argv[2]
const pw = (readFileSync(process.argv[3], 'utf8').split('\n').filter(l => /A001/.test(l)).at(-1).match(/A001\S*\s+(\S+)/) || [])[1]
const b = await launch(); const errs = []
let h = 1024
const d = await (await b.newContext({ viewport: { width: 1440, height: h } })).newPage()
d.on('pageerror', e => errs.push(e.message))
await d.goto(B + '/desk', { waitUntil: 'networkidle' })
await d.fill('#staffNo', 'A001'); await d.fill('#pwd', pw); await d.click('#loginBtn'); await d.waitForTimeout(5000)
await d.locator('.is-urgent').first().click(); await d.waitForTimeout(2500)
const measure = () => d.evaluate(() => { const s = document.querySelector('#scroll'); s.scrollTop = 0; return s.scrollHeight - s.clientHeight })
let over = await measure()
if (over > 0) { h += over + 14; await d.setViewportSize({ width: 1440, height: h }); await d.waitForTimeout(600); over = await measure() }
console.log('窗口高', h, '对话区还差', over, '条数', await d.evaluate(() => document.querySelectorAll('#log > *').length))
await d.waitForTimeout(300); await d.screenshot({ path: out + '/c5-desk-urgent-day.png' })
await d.click('#themeBtn'); await d.waitForTimeout(900); await d.screenshot({ path: out + '/c5-desk-urgent-night.png' })
await d.click('#themeBtn'); await d.waitForTimeout(400)
console.log('errors', JSON.stringify(errs)); await b.close()
