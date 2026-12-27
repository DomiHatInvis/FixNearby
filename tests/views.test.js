import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { createServer } from 'vite'
import { view } from '../shared/actions.ts'
import { areas } from '../shared/model.ts'
import { seed } from '../shared/seed.ts'

test('React renders service discovery, profile, booking, messages and both dashboards', async t => {
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true }
  })
  t.after(() => { delete globalThis.window; return vite.close() })
  const module = name => vite.ssrLoadModule('/src/' + name + '.tsx')
  const { Home, Find } = await module('Discover')
  const { Profile, RequestForm } = await module('Booking')
  const { Jobs, JobDetails } = await module('Jobs')
  const { Admin, Work } = await module('Dashboards')
  const { Context } = await module('ui')
  const state = seed()
  function render(component, url, path, user = 'customer') {
    const value = { data: view(state, user, true), point: areas[0], busy: false }
    return renderToStaticMarkup(h(MemoryRouter, { initialEntries: [url] },
      h(Context.Provider, { value }, h(Routes, {}, h(Route, { path, element: h(component) })))))
  }
  globalThis.window = {}
  const home = render(Home, '/', '/', '')
  assert.equal(home.match(/class="procard"/g).length, 3)
  assert.match(home, /Find trusted/)
  assert.match(home, /How it works/)
  assert.match(render(Find, '/find?q=plumber', '/find'), /Adnan/)
  assert.match(render(Find, '/find?q=zzzXXXX', '/find'), /No matches/)
  assert.match(render(Profile, '/pro/p0', '/pro/:id'), /Verified reviews/)
  assert.match(render(RequestForm, '/request?pro=p0', '/request'), /Choose professionals/)
  assert.match(render(Jobs, '/jobs', '/jobs'), /Kitchen tap/)
  assert.match(render(JobDetails, '/jobs/demo1', '/jobs/:id'), /85 KM/)
  assert.match(render(JobDetails, '/jobs/demo1', '/jobs/:id', 'p0'), /Send quote/)
  assert.match(render(Work, '/work', '/work', 'p0'), /Gross earnings/)
  assert.match(render(Work, '/work', '/work'), /Submit application/)
  assert.match(render(Admin, '/admin', '/admin', 'admin'), /Approve/)
})
test('Portable client persists role changes and allows local photo attachments', async t => {
  const vite = await createServer({ mode: 'standalone', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true } })
  const storage = () => {
    const m = new Map()
    return { getItem: key => m.get(key), setItem: (key, v) => m.set(key, v), removeItem: key => m.delete(key) }
  }
  globalThis.localStorage = storage()
  globalThis.sessionStorage = storage()
  t.after(() => { delete globalThis.localStorage; delete globalThis.sessionStorage; return vite.close() })
  const { call, portable } = await vite.ssrLoadModule('/src/client.ts')
  assert.equal(portable, true)
  const login = email => call('login', { email: email + '@fixnearby.test', password: 'Nearby2026!' })
  await login('customer')
  const when = (await call('state')).jobs[0].when
  const photo = 'data:image/jpeg;base64,' + 'X'.repeat(500)
  const { result } = await call('action', { type: 'request', service: 's0', point: areas[0], description: 'Show photo', photos: [photo], when, pro: 'p0' })
  await login('pro')
  const j = (await call('state')).jobs.find(j => j.id === result)
  assert.equal(j.photos[0], photo)
  await call('action', { type: 'quote', price: 42, note: 'Labour', job: result })
  await login('customer')
  assert.equal((await call('state')).jobs[0].offers[0].price, 42)
  await call('logout')
  assert.equal((await call('state')).me, null)
})
