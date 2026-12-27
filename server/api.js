import express from 'express'
import { randomBytes } from 'node:crypto'
import { demo, identify, verify, load, commit, putFile, getFile } from './store.js'
import { apply, view } from '../shared/actions.ts'

const sessions = new Map()
const throttle = new Map()
setInterval(() => {
  for (const [key, s] of sessions) if (s.expires < Date.now()) sessions.delete(key)
  throttle.clear()
}, 60000).unref()

export const api = express.Router()
api.use(express.json({ limit: '2mb' }))
api.use(async (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (req.method !== 'GET' && (!req.is('application/json') || req.get('X-Fix') !== '1')) return res.sendStatus(403)
  const sid = req.headers.cookie?.split('; ').find(c => c.startsWith('fixsid='))?.slice(7)
  req.sid = sid
  if (req.path === '/logout' || req.path === '/login' || req.path === '/signup') return next()
  req.uid = await verify(sessions.get(sid))
  next()
})

api.post(['/login', '/signup'], async (req, res) => {
  const count = (throttle.get(req.ip) || 0) + 1
  throttle.set(req.ip, count)
  if (count > 30) return res.status(429).json({ error: 'Too many attempts. Wait one minute.' })
  const { email, password, name } = req.body
  const signup = req.path === '/signup'
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email) || email.length > 200 ||
    typeof password !== 'string' || password.length < 8 || password.length > 128 ||
    (signup && (typeof name !== 'string' || !name.trim() || name.length > 80))) throw Error('Check email, name and password (8–128 characters).')
  const session = await identify(email.toLowerCase().trim(), password, name?.trim(), signup)
  if (!session) return res.json({ confirm: true })
  sessions.delete(req.sid)
  const sid = randomBytes(32).toString('hex')
  sessions.set(sid, session)
  res.cookie('fixsid', sid, { httpOnly: true, sameSite: 'strict', secure: process.env.HTTPS_COOKIE === 'true', maxAge: session.expires - Date.now() })
  res.json({ ok: true })
})
api.post('/logout', (req, res) => { sessions.delete(req.sid); res.clearCookie('fixsid'); res.json({ ok: true }) })

api.get('/state', async (req, res) => res.json(view((await load()).state, req.uid, demo)))

function allowedImage(ref, uid, existing = []) {
  return typeof ref === 'string' && (!ref || existing.includes(ref) ||
    (ref.startsWith('/api/files/' + uid + '_') && /^\/api\/files\/[\w-]+\.jpg$/.test(ref)))
}
api.post('/action', async (req, res) => {
  const doc = await load()
  const a = req.body
  const old = doc.state.pros.find(p => p.id === req.uid)
  if (a.type === 'profile' && (!allowedImage(a.photo, req.uid, [old?.photo]) || !Array.isArray(a.portfolio) ||
    !a.portfolio.every(x => allowedImage(x, req.uid, old?.portfolio)))) throw Error('Invalid profile image.')
  if (a.type === 'request' && (!Array.isArray(a.photos) || !a.photos.every(x => allowedImage(x, req.uid)))) throw Error('Invalid photo.')
  const result = apply(doc.state, req.uid, a)
  await commit(doc)
  res.json({ result })
})

api.post('/files', async (req, res) => {
  if (!(await load()).state.users.some(u => u.id === req.uid && !u.blocked)) return res.sendStatus(403)
  const data = String(req.body.data)
  const bytes = Buffer.from(data.split(',')[1] || '', 'base64')
  if (!data.startsWith('data:image/jpeg;base64,') || bytes.length > 1200000 || bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255)
    throw Error('Please select a smaller photo.')
  const key = req.uid + '_' + crypto.randomUUID() + '.jpg'
  await putFile(key, bytes)
  res.json({ url: '/api/files/' + key })
})
api.get('/files/:key', async (req, res) => {
  const key = req.params.key
  if (!/^[\w-]+\.jpg$/.test(key)) return res.sendStatus(404)
  const ref = '/api/files/' + key
  const data = view((await load()).state, req.uid, demo)
  if (!data.pros.some(p => p.photo === ref || p.portfolio.includes(ref)) && !data.jobs.some(j => j.photos.includes(ref))
    && !(data.me && key.startsWith(data.me.id + '_'))) return res.sendStatus(404)
  const bytes = await getFile(key)
  if (!bytes) return res.sendStatus(404)
  res.set('X-Content-Type-Options', 'nosniff').type('jpg').end(bytes)
})

const places = new Map()
let lastSearch = 0
api.get('/geocode', async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 150)
  if (!q) throw Error('Enter an address.')
  if (places.has(q)) return res.json(places.get(q))
  if (Date.now() - lastSearch < 1100) throw Error('Please wait a moment before searching again.')
  lastSearch = Date.now()
  const url = new URL(process.env.GEOCODER_URL || 'https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({ q, format: 'json', limit: '4' }).toString()
  const response = await fetch(url, { headers: { 'User-Agent': 'FixNearby-CS412/1.0 (Sarajevo university demo)' }, signal: AbortSignal.timeout(7000) })
  if (!response.ok) throw Error('Search unavailable. Choose a local area or set a map pin.')
  const points = (await response.json()).map(p => ({ lat: Number(p.lat), lng: Number(p.lon), label: p.display_name.slice(0, 180) }))
  if (places.size >= 250) places.clear()
  places.set(q, points)
  res.json(points)
})
api.use((req, res) => res.status(404).json({ error: 'Unknown endpoint.' }))
api.use((err, req, res, next) => {
  const message = err.message || ''
  const safe = err.constructor === Error && !/SQLITE|constraint|fetch failed|database|^ENOENT/i.test(message)
  res.status(400).json({ error: safe ? message : 'Request failed. Check the input or server connection.' })
})
