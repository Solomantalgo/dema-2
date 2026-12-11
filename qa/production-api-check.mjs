import { createServer } from 'node:http'
import { spawn } from 'node:child_process'

let delivered = false
const mock = createServer(async (req, res) => {
  let body = ''
  for await (const chunk of req) body += chunk
  const payload = JSON.parse(body)
  if (payload.destination !== 'info@demalanguages.com' || payload.service !== 'Translation') throw new Error('Forwarded enquiry lost fields')
  if (!payload.emailHtml.includes('&lt;img src=x&gt;') || payload.emailHtml.includes('<img src=x>')) throw new Error('Email body did not escape visitor content')
  if (!payload.emailHtml.includes('background:#2d0c56') || !payload.emailHtml.includes('background:#c91f2e') || !payload.emailHtml.includes('Enquiry details')) throw new Error('Branded enquiry email is missing')
  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(delivered ? { delivered: true } : { accepted: true }))
})
await new Promise(resolve => mock.listen(0, '127.0.0.1', resolve))
const mockPort = mock.address().port
const port = 5319
const child = spawn(process.execPath, ['server/index.mjs'], {
  cwd: new URL('..', import.meta.url),
  env: { ...process.env, PORT: String(port), NODE_ENV: 'test', PUBLIC_ORIGIN: `http://127.0.0.1:${port}`, MAKE_WEBHOOK_URL: `http://127.0.0.1:${mockPort}/hook` },
  stdio: ['ignore', 'pipe', 'pipe'],
})
const base = `http://127.0.0.1:${port}`
try {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(base); if (r.ok) break } catch { /* waiting for server */ }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  const form = { name: 'QA Visitor', email: 'qa@example.test', phone: '', service: 'Translation', sourceLanguage: 'English', targetLanguage: 'Luganda', details: 'A short public information document for community readers. <img src=x>', startedAt: Date.now() - 5000, website: '' }
  const submit = data => fetch(`${base}/api/enquiry`, { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  const invalid = await submit({ ...form, email: '', phone: '' })
  if (invalid.status !== 400) throw new Error(`Expected validation 400, got ${invalid.status}`)
  const queued = await submit(form)
  if (queued.status !== 502) throw new Error(`Queued webhook was incorrectly accepted: ${queued.status}`)
  delivered = true
  const success = await submit(form)
  if (success.status !== 200 || (await success.json()).delivered !== true) throw new Error(`Explicit delivery failed: ${success.status}`)
  const foreign = await fetch(`${base}/api/enquiry`, { method: 'POST', headers: { Origin: 'https://foreign.example', 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
  if (foreign.status !== 403) throw new Error(`Foreign origin was accepted: ${foreign.status}`)
  const original = { NODE_ENV: process.env.NODE_ENV, VERCEL: process.env.VERCEL, PUBLIC_ORIGIN: process.env.PUBLIC_ORIGIN, MAKE_WEBHOOK_URL: process.env.MAKE_WEBHOOK_URL }
  process.env.NODE_ENV = 'test'
  process.env.VERCEL = '1'
  delete process.env.PUBLIC_ORIGIN
  process.env.MAKE_WEBHOOK_URL = `http://127.0.0.1:${mockPort}/hook`
  try {
    const { default: vercelHandler } = await import('../api/enquiry.mjs')
    let result = ''
    const res = { writeHead(status) { this.status = status }, end(body) { result = body } }
    await vercelHandler({ method: 'POST', headers: { origin: 'https://dema.example', host: 'dema.example' }, body: form, socket: { remoteAddress: '127.0.0.2' } }, res)
    if (res.status !== 200 || JSON.parse(result).delivered !== true) throw new Error(`Vercel parsed-body request failed: ${res.status}`)
  } finally {
    for (const [key, value] of Object.entries(original)) if (value === undefined) delete process.env[key]; else process.env[key] = value
  }
  console.log('Production API: validation, queued response rejection, explicit delivery, origin and Vercel handler checks passed.')
} finally {
  child.kill()
  mock.close()
}
