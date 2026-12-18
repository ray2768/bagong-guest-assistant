// 并行跑导师提问库：node run-par.mjs q.json out.json 4185,4181,4182,4183
import { readFileSync, writeFileSync } from 'node:fs'
const Q = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const ports = process.argv[4].split(',')
const sleep = (ms) => new Promise((z) => setTimeout(z, ms))
async function ask(base, q, i) {
  const t0 = Date.now()
  try {
    const r = await fetch(base + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base },
      body: JSON.stringify({ sessionId: 'gEval' + String(i).padStart(4, '0') + 'x' + Date.now().toString(36), lang: q.lang, text: q.question }) })
    const body = await r.text(); let text = '', basis = [], cards = [], errors = []
    if (!r.ok) errors.push('http ' + r.status)
    for (const l of body.split('\n')) { if (!l.startsWith('data:')) continue; const e = JSON.parse(l.slice(5))
      if (e.type === 'text') text += e.delta; else if (e.type === 'basis') basis = e.items; else if (e.type === 'card') cards.push(e.card.kind); else if (e.type === 'error') errors.push(e.message) }
    return { ...q, answer: text, basis: basis.map((b) => b.id), cards, errors, ms: Date.now() - t0 }
  } catch (err) { return { ...q, answer: '', basis: [], cards: [], errors: [String(err)], ms: Date.now() - t0 } }
}
const out = []
await Promise.all(ports.map(async (port, k) => {
  const base = 'http://127.0.0.1:' + port
  for (let i = k; i < Q.length; i += ports.length) {
    let r
    for (let a = 0; a < 4; a++) { r = await ask(base, Q[i], i); if (!r.errors.length && r.answer) break; await sleep(20000) }
    out[i] = r
    await sleep(3200)
  }
}))
writeFileSync(process.argv[3], JSON.stringify(out, null, 1))
console.log('done', out.length, 'errors', out.filter((o) => o.errors.length || !o.answer).length, 'avg ms', Math.round(out.reduce((a, o) => a + o.ms, 0) / out.length))
