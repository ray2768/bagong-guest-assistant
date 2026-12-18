import { launch } from '<本机项目目录>/设计画廊库/tools/pw.mjs'
import { readFileSync } from 'node:fs'
const B='http://127.0.0.1:'+(process.env.SHOT_PORT||'4186'), out=process.argv[2]
const pw=(readFileSync(process.argv[3],'utf8').split('\n').filter(l=>/A001/.test(l)).at(-1).match(/A001\S*\s+(\S+)/)||[])[1]
const b=await launch(); const errs=[]
const phone=async(theme)=>{const p=await (await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true})).newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(B+'/?theme='+theme,{waitUntil:'networkidle'});await p.waitForTimeout(800);return p}
const ask=async(p,t,w=9000)=>{await p.fill('#ask',t);await p.press('#ask','Enter');await p.waitForTimeout(w)}
// 01 home
let p=await phone('day'); await p.screenshot({path:out+'/01.png'})
// 02 checkin zh
await ask(p,'几点可以入住？退房最晚几点？行李能寄存吗？'); await p.click('.tr-row .link-btn'); await p.waitForTimeout(7000); await p.screenshot({path:out+'/02.png'})
// 03 history zh with sources expanded
p=await phone('day'); await ask(p,'这栋楼有什么故事？',14000)
await p.evaluate(()=>{const d=document.querySelector('details'); if(d) d.open=true})
await p.waitForTimeout(500)
const sum=await p.$('details'); if(sum) await sum.scrollIntoViewIfNeeded()
await p.evaluate(()=>scrollBy(0,-260)); await p.waitForTimeout(400); await p.screenshot({path:out+'/03.png'})
// 04 english night
p=await phone('night'); await p.click('#langBtn'); await ask(p,'What time is breakfast, and where do I go?'); await ask(p,'Is there a spa?'); await p.screenshot({path:out+'/04.png'})
// 05 desk with EN handoff
await ask(p,'The air conditioner in my room is really loud. Can someone come up?')
await p.click('#deskBtn'); await p.waitForTimeout(600); await p.fill('#room','412'); await p.click('#sheetSend'); await p.waitForTimeout(3000)
const d=await (await b.newContext({viewport:{width:1440,height:900}})).newPage(); d.on('pageerror',e=>errs.push(e.message))
await d.goto(B+'/desk',{waitUntil:'networkidle'}); await d.fill('#staffNo','A001'); await d.fill('#pwd',pw); await d.click('#loginBtn'); await d.waitForTimeout(6000)
await d.locator('.queue li, [data-id]').filter({hasText:'412'}).first().click().catch(async()=>{await d.getByText('412 房').first().click()})
await d.waitForTimeout(1500); await d.fill('#reply','您好，工程师傅 10 分钟内到您房间，请稍等。'); await d.waitForTimeout(3500)
await d.screenshot({path:out+'/05.png'})
await d.click('#sendBtn'); await d.waitForTimeout(8000); await p.screenshot({path:out+'/05b-guest.png'})
console.log('errors',JSON.stringify(errs)); await b.close()
