import type { Action, View, State } from '../shared/model'
import { user, seed, demos, demoPassword } from '../shared/seed'
import { apply, view } from '../shared/actions'

export const portable = import.meta.env.MODE === 'standalone'
export function image(path: string) {
  if (!path) return ''
  if (!/^[pw]\d+$|^hero$/.test(path)) return path
  const files = (window as any).fixImages
  return files ? files[path] : '/images/' + path + '.webp'
}

async function http(path: string, data?: object) {
  const r = await fetch('/api/' + path, data ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Fix': '1' }, body: JSON.stringify(data) } : {})
  if (!r.ok) throw Error((await r.json().catch(() => ({}))).error || 'Request failed. Please retry.')
  return r.json()
}

// The standalone file is a single-browser rehearsal only. The server ignores this data.
type Sandbox = { state: State; accounts: { id: string; email: string; hash: string }[] }
const key = 'fixnearby.demo.1'
function local(): Sandbox {
  const saved = localStorage.getItem(key)
  if (saved) return JSON.parse(saved)
  const db = { state: seed(), accounts: [] }
  persist(db)
  return db
}
function persist(db: Sandbox) {
  try { localStorage.setItem(key, JSON.stringify(db)) } catch { throw Error('Demo storage is full. Use fewer photos or run the server version.') }
}
async function digest(pass: string, salt: string) {
  const enc = new TextEncoder()
  const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 210000 }, k, 256)
  return Array.from(new Uint8Array(bits)).join('-')
}
export async function call(path: string, data: Action | Record<string, any> = {}): Promise<any> {
  if (!portable) return http(path, path === 'state' ? undefined : data)
  const db = local(), id = sessionStorage.getItem(key) || ''
  if (path === 'state') return view(db.state, id, true)
  if (path === 'logout') { sessionStorage.removeItem(key); return {} }
  if (path === 'action') {
    const result = apply(db.state, id, data as Action)
    persist(db)
    return { result }
  }
  if (path === 'files') return { url: data.data }
  const email = String(data.email).toLowerCase().trim()
  const demo = demos.find(d => d.email === email)
  const record = db.accounts.find(x => x.email === email)
  const password = String(data.password)
  if (path === 'signup') {
    if (record || demo) throw Error('Email already in use.')
    if (!String(data.name).trim() || password.length < 8) throw Error('Provide your name and a longer password.')
    const uid = crypto.randomUUID()
    db.accounts.push({ id: uid, email, hash: await digest(password, uid) })
    db.state.users.push(user(uid, String(data.name).trim()))
    persist(db)
    sessionStorage.setItem(key, uid)
  } else {
    const uid = demo && password === demoPassword ? demo.id : record && await digest(password, record.id) === record.hash ? record.id : ''
    if (!db.state.users.some(u => u.id === uid && !u.blocked)) throw Error('Invalid credentials or suspended account.')
    sessionStorage.setItem(key, uid)
  }
  return {}
}
export function getView(): Promise<View> { return call('state') }

export async function upload(file: File) {
  if (file.size > 10000000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw Error('Choose a JPG, PNG or WebP below 10 MB.')
  const pic = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 900 / Math.max(pic.width, pic.height))
  canvas.width = Math.max(1, Math.round(pic.width * scale)); canvas.height = Math.max(1, Math.round(pic.height * scale))
  canvas.getContext('2d')!.drawImage(pic, 0, 0, canvas.width, canvas.height)
  pic.close()
  return (await call('files', { data: canvas.toDataURL('image/jpeg', 0.78) })).url as string
}
