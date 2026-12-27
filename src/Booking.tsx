import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, MapPin } from 'lucide-react'
import { distance, rank, free, appointment, type Pro } from '../shared/model'
import { useApp, Upload, Blank, Stars, Verified, Avatar, ReportForm, useNames } from './ui'
import { image } from './client'
import { Reviews } from './Discover'
import { MapView } from './Map'

export const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export function Profile() {
  const { id } = useParams()
  const { data, point } = useApp()
  const { category } = useNames()
  const pro = data.pros.find(p => p.id === id && p.status === 'Approved')
  if (!pro) return <Blank>Profile unavailable. <Link to="/find">Browse professionals</Link></Blank>
  const km = distance(point, pro.point)
  const reviews = data.reviews.filter(r => r.pro === id)
  return <div className="wrap page">
    <Link className="line mb-5" to="/find">← Find professionals</Link>
    <div className="columns">
      <section className="panel">
        <div className="flex gap-4 items-center flex-wrap"><Avatar pro={pro} /><div><h1>{pro.name} <Verified pro={pro} /></h1><p>{pro.title} · {pro.years} years of experience</p><Stars pro={pro.id} /></div></div>
        <p className="my-5">{pro.bio}</p>
        <div className="flex gap-2 flex-wrap">{pro.skills.map(id => <span key={id} className="pill">{category(id)}</span>)}</div>
        <h3 className="mt-7 mb-3">Previous work</h3>
        <Gallery urls={pro.portfolio} />
        {!pro.portfolio.length && <p>No photos yet.</p>}
        <ReportForm target={pro.id} />
        {!data.me && <Link className="line mt-4" to={'/login?next=/pro/' + pro.id}>Sign in to report this account</Link>}
      </section>
      <aside className="panel stack">
        <h2>From {pro.rate} KM/h</h2>
        <span className={pro.available ? 'green' : 'muted'}>{pro.available ? '● Taking requests' : 'Unavailable'}</span>
        <p>{pro.verified ? 'Verified professional' : 'Identity not verified'} · {data.counts[pro.id]} jobs completed</p>
        <p>{km.toFixed(1)} km away · Serves within {pro.radius} km</p>
        <p>{pro.days.map(n => week[n]).join(', ')}<br />{pro.open}:00 – {pro.close}:00 Sarajevo time</p>
        {km > pro.radius && <p className="warning">Your current location is outside this service area.</p>}
        {data.me?.id === id ? <Link to="/work" className="btn outline">Manage profile</Link> : <Link to={'/request?pro=' + id} className="btn orange">Request a quote <ArrowRight size={18} /></Link>}
        <MapView point={point} pros={[pro]} />
      </aside>
    </div>
    <h2 className="my-6">Verified reviews</h2>
    {reviews.length ? <Reviews rows={reviews} /> : <Blank>No reviews yet.</Blank>}
  </div>
}

export function Gallery({ urls }: { urls: string[] }) {
  const [large, set] = useState('')
  return <div className="gallery">{urls.map((url, i) => <button key={i} type="button" onClick={() => set(image(url))}><img src={image(url)} alt={'Photo ' + (i + 1)} /></button>)}
    {large && <button className="overlay" aria-label="Close photo" onClick={() => set('')}><img className="max-h-[80vh] max-w-[90vw]" src={large} alt="Full size" /></button>}
  </div>
}

function nextTime() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  d.setHours(14, 0, 0, 0)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function RequestForm() {
  const { data, point, location, busy, run } = useApp()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const initial = data.pros.find(p => p.id === params.get('pro'))
  const cats = data.categories.filter(c => c.active)
  const [service, setService] = useState(params.get('service') || initial?.skills.find(s => cats.some(c => c.id === s)) || cats[0]?.id || '')
  const [selected, choose] = useState(initial?.id || '')
  const [when, time] = useState(nextTime)
  const [photos, setPhotos] = useState<string[]>([])
  const pros = rank(data.pros, data.reviews, point, service).filter(p => p.id !== data.me?.id)
  function eligible(p: Pro) { return !!when && free(p, when, data.busySlots) && distance(point, p.point) <= p.radius }
  const possible = pros.filter(eligible)
  const matches = selected ? possible.filter(p => p.id === selected) : possible.slice(0, 3)
  return <div className="wrap page">
    <h1>Request a service</h1><p className="mb-6">Compare free quotes before committing. Each appointment reserves one hour.</p>
    <form className="columns" onSubmit={async e => {
      e.preventDefault()
      const result = await run({ type: 'request', description: new FormData(e.currentTarget).get('description'), photos, point, service, pro: selected, when: new Date(when).toISOString() }, 'Your request has been sent.')
      if (result) nav('/jobs/' + result)
    }}>
      <div className="panel stack">
        <h3>1. Describe the job</h3>
        <label>Service category<select required value={service} onChange={e => { setService(e.target.value); choose('') }}>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>What needs fixing?<textarea name="description" required minLength={5} maxLength={1500} rows={4} placeholder="Describe the problem, including any parts or materials needed." /></label>
        <div><b>Problem photos</b> <small>Optional · up to 3</small><Upload value={photos} set={setPhotos} max={3} /></div>
        <h3>2. Where and when?</h3>
        <button type="button" className="btn outline" onClick={location}><MapPin size={18} />{point.label} · Change</button>
        <small>Your pin and photos are shared with invited pros. Send private entry instructions only after booking.</small>
        <label>Preferred time (your device time)<input required type="datetime-local" value={when} onChange={e => time(e.target.value)} /></label>
        {when && <small>Local appointment · {appointment(when)} Sarajevo</small>}
      </div>
      <aside className="panel stack">
        <h3>3. Choose professionals</h3>
        <label>Matching<select value={selected} onChange={e => choose(e.target.value)}>
          <option value="">Automatic · up to 3 quotes</option>
          {pros.map(p => <option key={p.id} value={p.id}>{p.name} {!eligible(p) ? '· unavailable' : ''}</option>)}
        </select></label>
        {matches.map(p => <div className="person" key={p.id}><Avatar pro={p} /><div><b>{p.name}</b><p>{p.rate} KM/h · {distance(point, p.point).toFixed(1)} km</p><Stars pro={p.id} /></div></div>)}
        {!matches.length && <p className="warning">No match at this location and time. Try another professional, time or area.</p>}
        <button className="btn orange" disabled={busy || !matches.length}>Send request</button>
      </aside>
    </form>
  </div>
}
