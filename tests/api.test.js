import { test } from 'node:test'
import assert from 'node:assert/strict'
import { IncomingMessage, ServerResponse } from 'node:http'
import { PassThrough } from 'node:stream'
import express from 'express'
import { demos, demoPassword } from '../shared/seed.ts'
import { areas } from '../shared/model.ts'

process.env.DB_FILE = ':memory:'
for (const key of ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY']) delete process.env[key]
const { api } = await import('../server/api.js')
const { commit, load } = await import('../server/store.js')
const app = express()
app.use('/api', api)

// Exercise the router, cookie parser and actual SQLite store without opening a port.
function send(path, cookie = '', data, header = '1') {
  return new Promise((resolve, reject) => {
    const stream = new PassThrough({ highWaterMark: 4000000 })
    const req = new IncomingMessage(stream)
    req.method = data ? 'POST' : 'GET'
    req.url = '/api/' + path
    req.headers.cookie = cookie
    if (data) {
      const bytes = Buffer.from(JSON.stringify(data))
      req.headers['content-type'] = 'application/json'
      req.headers['content-length'] = String(bytes.length)
      req.headers['x-fix'] = header
      req.push(bytes)
    }
    req.complete = true
    req.push(null)
    const res = new ServerResponse(req)
    res.assignSocket(stream)
    let raw = ''
    stream.on('data', chunk => raw += chunk)
    stream.on('error', reject)
    res.on('finish', () => {
      const body = raw.split('\r\n\r\n')[1]
      const cookie = String(res.getHeader('set-cookie') || '').split(';')[0]
      const json = res.getHeader('content-type')?.startsWith('application/json')
      resolve({ status: res.statusCode, cookie, body: json ? JSON.parse(body) : body })
      stream.destroy()
    })
    app(req, res)
  })
}
const login = async i => (await send('login', '', { email: demos[i].email, password: demoPassword })).cookie

test('Sessions, registration, role checks, private image access, sign-out', async () => {
  const guest = (await send('state')).body
  assert.ok(guest.demo && !guest.me)
  assert.equal(guest.jobs.length, 0)
  assert.equal((await send('login', '', { email: demos[0].email, password: 'wrongpass' })).status, 400)
  const student = await send('signup', '', { email: 'student@example.org', name: 'Student', password: 'TestLocal123!', admin: true })
  assert.equal(student.status, 200)
  assert.equal((await send('state', student.cookie)).body.me.admin, false)
  const c = await login(0), p = await login(1), a = await login(2)
  const action = { type: 'admin.category', name: 'Gardening' }
  assert.equal((await send('action', c, action)).status, 400)
  assert.equal((await send('action', a, action, '')).status, 403)
  assert.equal((await send('action', a, action)).status, 200)
  const photo = (await send('files', c, { data: 'data:image/jpeg;base64,/9j/2Q==' })).body.url
  assert.ok(photo.startsWith('/api/files/customer_'))
  const req = {
    type: 'request', description: 'Bathroom tap leak', point: areas[0], photos: [photo], pro: 'p0', service: 's0',
    when: (await send('state', c)).body.jobs[0].when
  }
  assert.equal((await send('action', student.cookie, req)).status, 400)
  const job = (await send('action', c, req)).body.result
  assert.ok(job)
  const file = photo.slice(5)
  assert.equal((await send(file, a)).status, 404)
  assert.equal((await send(file, p)).status, 200)
  assert.equal((await send('action', p, { type: 'message', job, text: 'I can help' })).status, 200)
  assert.equal((await send('state', c)).body.messages.at(-1).text, 'I can help')
  assert.equal((await send('action', p, { type: 'quote', job, price: 35, note: 'Parts' })).status, 200)
  assert.equal((await send('action', c, { type: 'accept', job, pro: 'p0', price: 35 })).status, 200)
  for (const type of ['start', 'finish']) assert.equal((await send('action', p, { type, job })).status, 200)
  assert.equal((await send('action', c, { type: 'review', job, stars: 5, text: 'Quick service' })).status, 200)
  assert.equal((await send('state')).body.reviews[0].text, 'Quick service')
  await send('logout', c, {})
  assert.equal((await send('state', c)).body.me, null)
})
test('Optimistic locking refuses stale changes', async () => {
  const draft = await load()
  await commit(draft)
  await assert.rejects(commit(draft), /updated/)
})
