import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(import.meta.dirname, '../dist')
const port = Number(process.env.PORT || 5190)
const trustProxy = process.env.TRUST_PROXY === 'true'
const attempts = new Map()
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8' }
const routeNames = new Set(['services', 'languages', 'about', 'team', 'events', 'contact', 'privacy'])
const respond = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)) }
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max + 1) : ''
const escapeHtml = value => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])

function enquiryEmail(fields, submittedAt) {
  const rows = [
    ['Name', fields.name], ['Organisation', fields.organisation], ['Email', fields.email],
    ['Phone', fields.phone], ['Source language', fields.sourceLanguage],
    ['Target language', fields.targetLanguage], ['Timing', fields.timing],
    ['Event format or location', fields.eventFormat], ['Recording length', fields.recordingLength],
    ['Website or app', fields.platform], ['Learning goal', fields.learningGoal],
  ].filter(([, value]) => value)
  const details = escapeHtml(fields.details).replace(/\r?\n/g, '<br>')
  const received = new Intl.DateTimeFormat('en-UG', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Kampala',
  }).format(new Date(submittedAt))
  const detailRows = rows.map(([label, value], index) => `<tr><th scope="row" align="left" valign="top" style="width:38%;padding:12px 16px;color:#625867;font-size:13px;font-weight:600;line-height:1.45;${index % 2 ? 'background:#fff9f5;' : 'background:#ffffff;'}">${label}</th><td valign="top" style="padding:12px 16px;color:#231b27;font-size:14px;font-weight:600;line-height:1.5;overflow-wrap:anywhere;${index % 2 ? 'background:#fff9f5;' : 'background:#ffffff;'}">${escapeHtml(value)}</td></tr>`).join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>New Dema website enquiry</title></head><body style="margin:0;padding:0;background:#f2eaf7;color:#231b27;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2eaf7"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#fff9f5;border:1px solid #e5d9ea;border-radius:16px;overflow:hidden"><tr><td style="background:#2d0c56;padding:25px 28px 22px"><p style="margin:0 0 12px;color:#ffbdac;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase">Dema Language Solutions</p><h1 style="margin:0;color:#ffffff;font-size:27px;line-height:1.25;letter-spacing:-.6px">A new enquiry has arrived.</h1></td></tr><tr><td height="4" style="height:4px;background:#c91f2e;font-size:1px;line-height:1px">&nbsp;</td></tr><tr><td style="padding:27px 28px 10px"><p style="margin:0 0 9px;color:#625867;font-size:13px;line-height:1.5">Received ${escapeHtml(received)} EAT · Website request</p><p style="margin:0 0 20px"><span style="display:inline-block;border-radius:999px;background:#fbe7df;padding:9px 15px;color:#2d0c56;font-size:14px;font-weight:700">${escapeHtml(fields.service)}</span></p><h2 style="margin:0 0 13px;color:#2d0c56;font-size:18px;line-height:1.35">Enquiry details</h2><table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e9ddeb;border-radius:10px;border-collapse:separate;border-spacing:0;overflow:hidden">${detailRows}</table></td></tr><tr><td style="padding:13px 28px 28px"><h2 style="margin:0 0 12px;color:#2d0c56;font-size:18px;line-height:1.35">Project details</h2><p style="margin:0;padding:17px 19px;border-left:4px solid #c91f2e;border-radius:0 8px 8px 0;background:#ffffff;color:#231b27;font-size:14px;line-height:1.65;overflow-wrap:anywhere">${details}</p></td></tr><tr><td style="padding:17px 28px;background:#f2eaf7;color:#625867;font-size:12px;line-height:1.55">Sent from the Dema Language Solutions website enquiry form. Reply using the visitor's email or phone above.<br><span style="color:#2d0c56;font-weight:700">DEMA LANGUAGE SOLUTIONS</span></td></tr></table></td></tr></table></body></html>`
}

function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const fields = {
    name: text(data.name, 100), organisation: text(data.organisation, 120),
    email: text(data.email, 180), phone: text(data.phone, 40),
    service: text(data.service, 60), sourceLanguage: text(data.sourceLanguage, 100),
    targetLanguage: text(data.targetLanguage, 100), timing: text(data.timing, 120),
    eventFormat: text(data.eventFormat, 160), recordingLength: text(data.recordingLength, 100),
    platform: text(data.platform, 200), learningGoal: text(data.learningGoal, 160),
    details: text(data.details, 3000),
  }
  if (Object.entries(fields).some(([key, value]) => value.length > ({ name: 100, organisation: 120, email: 180, phone: 40, service: 60, sourceLanguage: 100, targetLanguage: 100, timing: 120, eventFormat: 160, recordingLength: 100, platform: 200, learningGoal: 160, details: 3000 })[key])) return null
  if (!fields.name || !fields.service || fields.details.length < 15 || (!fields.email && !fields.phone)) return null
  if (!['Translation', 'Interpretation', 'Transcription', 'Localization', 'Editing & Proofreading', 'Language Teaching', 'Other'].includes(fields.service)) return null
  if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return null
  if (fields.phone && !/^[+\d()\s.-]{7,40}$/.test(fields.phone)) return null
  if (text(data.website, 100)) return null
  if (!Number.isFinite(data.startedAt) || Date.now() - data.startedAt < 2500 || Date.now() - data.startedAt > 86_400_000) return null
  return fields
}

async function enquiry(req, res) {
  const webhook = process.env.MAKE_WEBHOOK_URL
  if (!webhook) return respond(res, 503, { error: 'Online enquiries are unavailable right now. Please email Dema directly.' })
  const localTestHook = process.env.NODE_ENV === 'test' && /^http:\/\/127\.0\.0\.1:\d+\//.test(webhook)
  if (!webhook.startsWith('https://') && !localTestHook) return respond(res, 503, { error: 'Online enquiries are not configured. Please email Dema directly.' })
  const origin = req.headers.origin
  const expected = process.env.PUBLIC_ORIGIN || `${process.env.VERCEL ? 'https' : 'http'}://${req.headers.host}`
  if (!origin || origin !== expected) return respond(res, 403, { error: 'Request origin was not accepted.' })
  const ip = trustProxy ? String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() : req.socket.remoteAddress
  const now = Date.now()
  const recent = (attempts.get(ip) || []).filter(time => now - time < 600_000)
  if (recent.length >= 5) return respond(res, 429, { error: 'Too many enquiries from this connection. Please email Dema directly.' })
  recent.push(now); attempts.set(ip, recent)
  if (attempts.size > 10000) for (const [key, value] of attempts) if (value.every(time => now - time > 600_000)) attempts.delete(key)
  let raw = ''
  if (req.body !== undefined) raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body)
  else for await (const chunk of req) { raw += chunk; if (raw.length > 12000) return respond(res, 413, { error: 'Enquiry is too long.' }) }
  if (raw.length > 12000) return respond(res, 413, { error: 'Enquiry is too long.' })
  let data
  try { data = JSON.parse(raw) } catch { return respond(res, 400, { error: 'Please check the enquiry and try again.' }) }
  const fields = validate(data)
  if (!fields) return respond(res, 400, { error: 'Please provide a name, contact method, service and project details.' })
  try {
    const submittedAt = new Date().toISOString()
    const response = await fetch(webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...fields, submittedAt, destination: 'info@demalanguages.com', emailHtml: enquiryEmail(fields, submittedAt) }), signal: AbortSignal.timeout(15000) })
    const result = await response.json().catch(() => null)
    if (!response.ok || result?.delivered !== true) return respond(res, 502, { error: 'We could not confirm delivery. Please try again or email Dema directly.' })
    return respond(res, 200, { delivered: true })
  } catch {
    return respond(res, 502, { error: 'We could not confirm delivery. Please try again or email Dema directly.' })
  }
}

export function handleEnquiry(req, res) {
  if (req.method !== 'POST') return respond(res, 405, { error: 'Method not allowed.' })
  return enquiry(req, res)
}

async function staticFile(req, res) {
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) } catch { res.writeHead(400); return res.end() }
  if (pathname.includes('\0') || pathname.includes('\\')) { res.writeHead(400); return res.end() }
  const segment = pathname.split('/').filter(Boolean)[0]
  if (routeNames.has(segment) && pathname === `/${segment}`) { res.writeHead(308, { Location: `${pathname}/` }); return res.end() }
  let target = resolve(root, `.${pathname}`)
  if (pathname.endsWith('/')) target = resolve(target, 'index.html')
  if (target !== root && !target.startsWith(root + sep)) { res.writeHead(403); return res.end() }
  try {
    const info = await stat(target)
    if (!info.isFile()) throw new Error('not a file')
    const contents = await readFile(target)
    res.writeHead(200, { 'Content-Type': mime[extname(target)] || 'application/octet-stream', 'Cache-Control': target.endsWith('.html') ? 'no-cache' : 'public, max-age=86400' })
    return res.end(contents)
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Page not found') }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createServer((req, res) => {
    if (req.url?.startsWith('/api/enquiry')) return handleEnquiry(req, res)
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end() }
    return staticFile(req, res)
  }).listen(port, () => { process.stdout.write(`Dema site ready on port ${port}\n`) })
}
