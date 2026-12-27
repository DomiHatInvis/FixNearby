import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { seed, demos, demoPassword, user } from '../shared/seed.ts'

const derive = promisify(scrypt)
const url = process.env.SUPABASE_URL?.replace(/\/$/, '')
const anon = process.env.SUPABASE_ANON_KEY
const secret = process.env.SUPABASE_SERVICE_ROLE_KEY
export const demo = !(url || anon || secret)
if (!demo && !(url && anon && secret)) throw Error('Set all three Supabase variables or leave them all blank for local mode.')

let db
if (demo) {
  mkdirSync('data', { recursive: true })
  db = new DatabaseSync(process.env.DB_FILE || 'data/fixnearby.sqlite')
  db.exec(`
    CREATE TABLE IF NOT EXISTS board (id INTEGER PRIMARY KEY, version INTEGER, data TEXT);
    CREATE TABLE IF NOT EXISTS credentials (email TEXT PRIMARY KEY, id TEXT UNIQUE, salt TEXT, hash BLOB);
    CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, image BLOB);
  `)
  if (!db.prepare('SELECT id FROM board').get()) {
    db.prepare('INSERT INTO board VALUES(1,0,?)').run(JSON.stringify(seed()))
  }
  for (const d of demos) {
    if (!db.prepare('SELECT id FROM credentials WHERE email=?').get(d.email)) await addLogin(d.email, d.id, demoPassword)
  }
}

async function addLogin(email, id, password) {
  const salt = randomBytes(16).toString('hex')
  const hash = await derive(password, salt, 64)
  db.prepare('INSERT INTO credentials VALUES(?,?,?,?)').run(email, id, salt, hash)
}

async function remote(path, method = 'GET', body, auth = false, token = '') {
  const key = auth ? anon : secret
  const headers = { apikey: key }
  if (token || key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + (token || key)
  if (body) headers['Content-Type'] = Buffer.isBuffer(body) ? 'image/jpeg' : 'application/json'
  const response = await fetch(url + path, { method, headers, body: Buffer.isBuffer(body) ? body : JSON.stringify(body), signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw Error(auth ? 'Check your email, password and confirmation status.' : 'Supabase unavailable. Check the schema and bucket setup.')
  if (method === 'GET' && path.startsWith('/storage/')) return Buffer.from(await response.arrayBuffer())
  const data = await response.text()
  return data ? JSON.parse(data) : null
}

export async function load() {
  if (!demo) {
    const doc = await remote('/rest/v1/rpc/fix_read', 'POST', {})
    // An old database flag must never override the server's administrator choice.
    for (const u of doc.state.users) u.admin = u.id === process.env.ADMIN_USER_ID
    return doc
  }
  const row = db.prepare('SELECT * FROM board WHERE id=1').get()
  return { version: row.version, state: JSON.parse(row.data) }
}

// A compare-and-swap prevents lost updates across tabs or server processes.
export async function commit({ state, version }) {
  const ok = demo ? db.prepare('UPDATE board SET data=?,version=version+1 WHERE id=1 AND version=?')
    .run(JSON.stringify(state), version).changes :
    await remote('/rest/v1/rpc/fix_write', 'POST', { expected_version: version, payload: state })
  if (!ok) throw Error('Someone updated the marketplace. Refresh and try again.')
}

export async function identify(email, password, name, signup) {
  let id, token = '', expires = Date.now() + 86400000
  if (demo) {
    const row = db.prepare('SELECT * FROM credentials WHERE email=?').get(email)
    if (signup) {
      if (row) throw Error('This email is already registered.')
      id = crypto.randomUUID()
      await addLogin(email, id, password)
    } else {
      if (!row || !timingSafeEqual(row.hash, await derive(password, row.salt, 64))) throw Error('Incorrect email or password.')
      id = row.id
    }
  } else {
    const auth = await remote(signup ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', 'POST',
      signup ? { email, password, data: { name } } : { email, password }, true)
    if (!auth.access_token) return null
    token = auth.access_token
    expires = Date.now() + auth.expires_in * 1000
    id = auth.user.id
    name = String(auth.user.user_metadata?.name || email.split('@')[0]).slice(0, 80)
  }
  for (let attempt = 1; attempt <= 3; attempt++) {
    const doc = await load()
    const record = doc.state.users.find(u => u.id === id)
    if (record?.blocked) throw Error('This account has been suspended.')
    const admin = demo ? id === 'admin' : id === process.env.ADMIN_USER_ID
    if (record && record.admin === admin) break
    if (record) record.admin = admin
    else doc.state.users.push(user(id, name, admin))
    try { await commit(doc); break } catch (e) { if (attempt === 3) throw e }
  }
  return { id, token, expires }
}

export async function verify(session) {
  if (!session || session.expires < Date.now()) return ''
  if (session.token) {
    const auth = await remote('/auth/v1/user', 'GET', undefined, true, session.token)
    if (auth.id !== session.id) return ''
  }
  return session.id
}

export async function putFile(key, bytes) {
  if (demo) db.prepare('INSERT INTO images VALUES(?,?)').run(key, bytes)
  else await remote('/storage/v1/object/fixnearby/' + key, 'POST', bytes)
}
export async function getFile(key) {
  if (demo) return db.prepare('SELECT image FROM images WHERE id=?').get(key)?.image
  return remote('/storage/v1/object/authenticated/fixnearby/' + key)
}
