import { useState, useRef, useEffect, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter, Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom'
import { Bell, ChevronDown, Menu, X, Wrench, Plus, ArrowRight } from 'lucide-react'
import { areas, appointment, type Action, type Point, type View } from '../shared/model'
import { demos, demoPassword } from '../shared/seed'
import { Context, useApp, Blank } from './ui'
import { getView, call, portable } from './client'
import { Home, Find } from './Discover'
import { Profile, RequestForm } from './Booking'
import { Jobs, JobDetails } from './Jobs'
import { Work, Admin } from './Dashboards'
import { LocationPicker } from './Map'
import './style.css'

function Logo() {
  return <Link to="/" className="brand" aria-label="FixNearby home"><i><Wrench size={21} strokeWidth={3} /></i>Fix<span>Nearby</span></Link>
}
function Header() {
  const { data, auth, run, busy } = useApp()
  const me = data.me
  const professional = data.pros.some(p => p.id === me?.id && p.status === 'Approved')
  const [menu, set] = useState('')
  const nav = useNavigate()
  const loc = useLocation()
  const unread = data.notices.filter(n => !n.read).length
  const toggle = (name: string) => set(menu === name ? '' : name)
  useEffect(() => set(''), [loc])
  const links = <>
    <Link to="/find">Find professionals</Link>
    {!me && <Link to="/how">How it works</Link>}
    {me && <Link to="/jobs">My requests</Link>}
    <Link to="/work">{professional ? 'Pro dashboard' : 'Become a pro'}</Link>
    {me?.admin && <Link to="/admin">Admin</Link>}
  </>
  return <header>
    <div className="wrap bar">
      <Logo />
      <nav>{links}</nav>
      <div className="actions">
        {me ? <>
          <button aria-label={'Notifications, ' + unread + ' unread'} className="relative" onClick={() => {
            toggle('notices')
            if (unread && !busy) run({ type: 'read' })
          }}><Bell size={22} />{unread > 0 && <b className="dot">{unread}</b>}</button>
          <button className="account" onClick={() => toggle('account')} aria-label="Account menu"><b>{me.name.charAt(0)}</b><ChevronDown size={15} /></button>
        </> : <Link to="/login">Log in</Link>}
        <Link className="btn orange post" to="/request"><Plus size={19} />Post a job</Link>
        <button className="hamburger" aria-label="Navigation" onClick={() => toggle('nav')}>{menu === 'nav' ? <X /> : <Menu />}</button>
      </div>
      {menu && <><button className="dismiss" aria-label="Close menu" onClick={() => set('')} />
        <div className="dropdown">
          {menu === 'nav' && <>{links}<Link to="/request">Post a job</Link></>}
          {menu === 'account' && me && <><b>{me.name}</b><Link to="/jobs">My requests</Link>
            <Link to="/work">{professional ? 'Pro dashboard' : 'Professional application'}</Link>
            {data.demo && <Link to="/login">Switch demo role</Link>}
            <button onClick={async () => { if (await auth('logout')) nav('/') }}>Log out</button></>}
          {menu === 'notices' && <><b>Notifications</b>{!data.notices.length && <p>No notifications yet.</p>}
            {data.notices.map(n => <Link key={n.id} to={n.job ? '/jobs/' + n.job + (n.thread ? '?chat=' + n.thread : '') : me?.admin ? '/admin' : '/work'}>{n.text}<small className="block">{appointment(n.date)}</small></Link>)}</>}
        </div></>}
    </div>
  </header>
}

function Login() {
  const { data, busy, auth } = useApp()
  const [signup, change] = useState(false)
  const { pathname } = useLocation()
  return <div className="login page wrap">
    <div className="panel stack">
      <h1>{signup ? 'Create an account' : pathname === '/login' ? 'Welcome back' : 'Log in to continue'}</h1>
      <form className="stack" onSubmit={e => {
        e.preventDefault()
        auth(signup ? 'signup' : 'login', Object.fromEntries(new FormData(e.currentTarget)))
      }}>
        {signup && <label>Full name<input name="name" autoComplete="name" maxLength={80} required /></label>}
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} placeholder="At least 8 characters" required minLength={8} maxLength={128} /></label>
        <button className="btn orange" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</button>
      </form>
      <button className="line" onClick={() => change(!signup)}>{signup ? 'Already registered? Log in' : 'New to FixNearby? Create an account'}</button>
    </div>
    {data.demo && <section className="panel stack mt-4"><h3>Explore the demo</h3>
      <p>Choose a role for instant access. Use fictional information only.</p>
      {demos.map(d => <button key={d.id} className="btn outline !justify-between" disabled={busy} onClick={() => auth('login', { email: d.email, password: demoPassword })}>{d.role} <ArrowRight size={17} /></button>)}
    </section>}
  </div>
}

function App() {
  const [data, setData] = useState<View>()
  const [point, setLocation] = useState<Point>(() => {
    try { return JSON.parse(sessionStorage.getItem('fix-point') || 'null') || areas[0] } catch { return areas[0] }
  })
  const [picking, pick] = useState(false)
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const [toast, setToast] = useState('')
  const nav = useNavigate()
  const loc = useLocation()
  const timer = useRef(0)
  const generation = useRef(0)
  function notify(message: string) {
    setToast(message)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 5000)
  }
  function setPoint(p: Point) {
    setLocation(p)
    try { sessionStorage.setItem('fix-point', JSON.stringify(p)) } catch { }
  }
  async function refresh() {
    // Ignore an older fetch that finishes after a more recent account or job change.
    const version = ++generation.current
    try {
      const view = await getView()
      if (version === generation.current) { setData(view); fail('') }
      return view
    } catch (e) {
      if (version === generation.current) fail((e as Error).message)
    }
  }
  useEffect(() => { refresh() }, [])
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden && !busy) refresh() }, 5000)
    return () => clearInterval(t)
  }, [busy])
  const loaded = !!data
  useEffect(() => {
    if (loc.pathname === '/how') document.getElementById('how')?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [loc, loaded])
  async function run(a: Action, message?: string) {
    if (busy) return null
    wait(true)
    try {
      const result = await call('action', a)
      await refresh()
      if (message) notify(message)
      return result.result || 'ok'
    } catch (e) { notify((e as Error).message); return null }
    finally { wait(false) }
  }
  async function auth(path: string, body?: object) {
    if (busy) return false
    wait(true)
    try {
      const result = await call(path, body)
      if (result.confirm) { notify('Check your email to confirm your account, then log in.'); return false }
      const latest = await refresh()
      if (!latest) return false
      if (path !== 'logout' && loc.pathname === '/login') {
        const next = new URLSearchParams(loc.search).get('next') || ''
        const pro = latest.pros.some(p => p.id === latest.me?.id)
        nav(/^\/pro\/[a-z0-9-]+$/i.test(next) ? next : latest.me?.admin ? '/admin' : pro ? '/work' : '/jobs', { replace: true })
      }
      return true
    } catch (e) { notify((e as Error).message); return false }
    finally { wait(false) }
  }
  if (!data) return <div className="wrap page"><h2>{error || 'Loading FixNearby…'}</h2>{error && <button className="btn navy" onClick={refresh}>Retry</button>}</div>
  const protect = (page: ReactNode) => data.me ? page : <Login />
  return <Context.Provider value={{ data, point, setPoint, run, auth, busy, notify, location: () => pick(true) }}>
    <Header />
    {error && <p className="warning text-center" role="alert">{error} <button className="underline" onClick={refresh}>Retry</button></p>}
    <main key={data.me?.id || 'guest'}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/how" element={<Home />} />
        <Route path="/find" element={<Find key={loc.search} />} />
        <Route path="/pro/:id" element={<Profile key={loc.pathname} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/request" element={protect(<RequestForm key={loc.search} />)} />
        <Route path="/jobs" element={protect(<Jobs />)} />
        <Route path="/jobs/:id" element={protect(<JobDetails key={loc.key} />)} />
        <Route path="/work" element={protect(<Work />)} />
        <Route path="/admin" element={protect(data.me?.admin ? <Admin /> : <Blank>Administrator access required.</Blank>)} />
        <Route path="*" element={<Blank>Page not found. <Link to="/">Return home</Link></Blank>} />
      </Routes>
    </main>
    <footer><div className="wrap split"><Logo /><p>Local skills. Fair choices for every household.</p>
      {data.demo ? <Link className="line" to="/login">{portable ? 'Browser demo' : 'Local demo'} · Switch role</Link> : <Link className="line" to="/work">Join as a professional</Link>}
    </div></footer>
    {picking && <LocationPicker current={point} onPick={setPoint} close={() => pick(false)} />}
    {toast && <button className="toast" role="status" onClick={() => setToast('')}>{toast}</button>}
  </Context.Provider>
}
const Router = portable ? HashRouter : BrowserRouter
createRoot(document.getElementById('root')!).render(<Router><App /></Router>)
