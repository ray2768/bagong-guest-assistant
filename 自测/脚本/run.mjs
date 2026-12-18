import { readFileSync, writeFileSync } from 'node:fs'
const Q = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const base = 'http://127.0.0.1:4185'
async function ask(q, i) {
  const t0 = Date.now()
  const r = await fetch(base + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ sessionId: 'gEval' + String(i).padStart(4, '0') + 'x' + Date.now().toString(36), lang: q.lang, text: q.question }) })
  const body = await r.text(); let text = '', basis = [], cards = [], errors = []
  for (const l of body.split('\n')) { if (!l.startsWith('data:')) continue; const e = JSON.parse(l.slice(5))
    if (e.type === 'text') text += e.delta; else if (e.type === 'basis') basis = e.items; else if (e.type === 'card') cards.push(e.card.kind); else if (e.type === 'error') errors.push(e.message) }
  return { ...q, answer: text, basis: basis.map(b => b.id), cards, errors, ms: Date.now() - t0 }
}
const out = []; let k = 0
for (let i = 0; i < Q.length; i++) { let r; for (let a = 0; a < 4; a++) { r = await ask(Q[i], i); if (!r.errors.length) break; await new Promise(z => setTimeout(z, 20000)) } out[i] = r; await new Promise(z => setTimeout(z, 3200)) }
writeFileSync(process.argv[3], JSON.stringify(out, null, 1))
console.log('done', out.length, 'errors', out.filter(o => o.errors.length || !o.answer).length, 'avg ms', Math.round(out.reduce((a, o) => a + o.ms, 0) / out.length))
