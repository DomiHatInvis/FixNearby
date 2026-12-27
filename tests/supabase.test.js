import test from 'node:test'
import assert from 'node:assert/strict'
import { empty } from '../shared/seed.ts'
import { apply, view } from '../shared/actions.ts'

// Test request/response formats without credentials or a network connection.
test('Supabase adapter uses Auth for identity and server credentials for RPC and private files', async t => {
  process.env.SUPABASE_URL = 'https://example.test'
  process.env.SUPABASE_ANON_KEY = 'example-anon'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'example-secret'
  process.env.ADMIN_USER_ID = 'trusted-id'
  const { identify, verify, load, commit, putFile, getFile, demo } = await import('../server/store.js')
  assert.equal(demo, false)
  let doc = { state: empty(), version: 0 }, file
  const user = { id: 'student-id', user_metadata: { name: 'Student', admin: true } }
  const reply = data => new Response(JSON.stringify(data))
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const path = new URL(url).pathname
    const auth = path.startsWith('/auth/')
    assert.equal(options.headers.apikey, auth ? 'example-anon' : 'example-secret')
    if (path === '/auth/v1/token') return reply({ access_token: 'example-token', expires_in: 3600, user })
    if (path === '/auth/v1/user') {
      assert.equal(options.headers.Authorization, 'Bearer example-token')
      return reply(user)
    }
    if (path === '/rest/v1/rpc/fix_read') return reply(doc)
    if (path === '/rest/v1/rpc/fix_write') {
      const { payload, expected_version } = JSON.parse(options.body)
      if (expected_version !== doc.version) return reply(false)
      doc = { state: payload, version: doc.version + 1 }
      return reply(true)
    }
    if (path === '/storage/v1/object/fixnearby/test.jpg') { file = options.body; return reply({}) }
    if (path === '/storage/v1/object/authenticated/fixnearby/test.jpg') return new Response(file)
    throw Error('Unknown path ' + path)
  })
  const session = await identify('test@example.org', 'example-password', null, false)
  const id = await verify(session)
  const data = await load()
  assert.equal(view(data.state, id, false).me.admin, false)
  assert.throws(() => apply(data.state, id, { type: 'admin.category', name: 'Test' }))
  process.env.ADMIN_USER_ID = id
  const admin = await load()
  apply(admin.state, id, { type: 'admin.category', name: 'Test' })
  await commit(admin)
  assert.equal((await load()).state.categories.at(-1).name, 'Test')
  await putFile('test.jpg', Buffer.from([255, 216, 255, 217]))
  assert.deepEqual(await getFile('test.jpg'), Buffer.from([255, 216, 255, 217]))
})
