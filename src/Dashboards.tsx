import { useState } from 'react'
import { Link } from 'react-router-dom'
import { type Pro, type User, rating } from '../shared/model'
import { useApp, useNames, Upload, Blank, Avatar } from './ui'
import { week } from './Booking'
import { Reviews } from './Discover'
import { image } from './client'
import { LocationPicker } from './Map'
import { JobList } from './Jobs'

function Application({ pro, done }: { pro?: Pro; done: () => void }) {
  const { data, run, busy, point } = useApp()
  const [photo, setPhoto] = useState(pro?.photo ? [pro.photo] : [])
  const [works, portfolio] = useState(pro?.portfolio || [])
  const [base, setBase] = useState(pro?.point || point)
  const [map, show] = useState(false)
  const edit = pro?.status === 'Approved'
  return <div className="narrow">
    <h1>{edit ? 'Edit professional profile' : 'Become a professional'}</h1>
    <p className="my-4">{edit ? 'Manage your rates, expertise and appointments.' : 'Offer your skills to local households. An administrator reviews every application.'}</p>
    <form className="panel stack" onSubmit={async e => {
      e.preventDefault()
      const f = new FormData(e.currentTarget)
      const ok = await run({
        type: 'profile', name: f.get('name'), title: f.get('title'), bio: f.get('bio'), point: base,
        photo: photo[0] || '', portfolio: works, skills: f.getAll('skills'), days: f.getAll('days').map(Number),
        open: Number(f.get('open')), close: Number(f.get('close')), years: Number(f.get('years')),
        radius: Number(f.get('radius')), rate: Number(f.get('rate')), available: f.has('available')
      }, edit ? 'Profile updated.' : 'Application submitted.')
      if (ok) done()
    }}>
      <b>Profile photo</b><Upload max={1} value={photo} set={setPhoto} />
      <label>Full name<input name="name" maxLength={80} required defaultValue={pro?.name || data.me!.name} /></label>
      <label>Specialization<input required maxLength={80} name="title" placeholder="e.g. Residential plumber" defaultValue={pro?.title} /></label>
      <label>About your work<textarea required name="bio" maxLength={900} rows={3} defaultValue={pro?.bio} /></label>
      <fieldset><legend>Services</legend><div className="choices">
        {data.categories.filter(c => c.active).map(c => <label className="check" key={c.id}><input name="skills" value={c.id} type="checkbox" defaultChecked={pro?.skills.includes(c.id)} />{c.name}</label>)}
      </div></fieldset>
      <div className="pair">
        <label>Experience (years)<input type="number" name="years" min={0} max={80} required defaultValue={pro?.years} /></label>
        <label>Hourly rate (KM)<input type="number" name="rate" min={1} max={10000} required defaultValue={pro?.rate} /></label>
      </div>
      <b>Portfolio · up to 6 images</b><Upload max={6} value={works} set={portfolio} />
      <h3>Service area and hours</h3>
      <button className="btn outline" type="button" onClick={() => show(true)}>Public base · {base.label} · Change</button>
      <small>Your base is public. Use a nearby landmark instead of your home.</small>
      <label>Travel radius (km)<input type="number" name="radius" min={1} max={250} required defaultValue={pro?.radius || 20} /></label>
      <div className="pair">
        <label>Start hour (0–23)<input type="number" required name="open" min={0} max={23} defaultValue={pro?.open ?? 8} /></label>
        <label>End hour (1–24)<input type="number" required name="close" min={1} max={24} defaultValue={pro?.close || 18} /></label>
      </div>
      <fieldset><legend>Working days · Sarajevo time</legend><div className="flex gap-3 flex-wrap">{week.map((d, i) =>
        <label className="check" key={d}><input type="checkbox" name="days" value={i} defaultChecked={pro ? pro.days.includes(i) : i > 0 && i < 6} />{d}</label>)}</div></fieldset>
      <label className="check"><input type="checkbox" name="available" defaultChecked={pro?.available ?? true} />Accept new requests</label>
      <button disabled={busy} className="btn orange">{edit ? 'Save profile' : 'Submit application'}</button>
      {pro && <button type="button" className="btn outline" onClick={done}>Cancel</button>}
    </form>
    {map && <LocationPicker current={base} onPick={setBase} close={() => show(false)} />}
  </div>
}

export function Work() {
  const { data } = useApp()
  const p = data.pros.find(x => x.id === data.me!.id)
  const [editing, edit] = useState(false)
  const [tab, set] = useState('Requests')
  if (!p || editing) return <Application pro={p} done={() => edit(false)} />
  if (p.status !== 'Approved') return <div className="narrow panel stack"><h2>Application · {p.status}</h2><p>{p.status === 'Pending' ? 'Your profile is awaiting administrator review.' : 'Your application was declined. Update the details before submitting again.'}</p><button className="btn navy" onClick={() => edit(true)}>Update application</button></div>
  const jobs = data.jobs.filter(j => j.offers.some(o => o.pro === p.id))
  const completed = jobs.filter(j => j.selected === p.id && j.status === 'Completed')
  const earnings = completed.reduce((n, j) => n + j.offers.find(o => o.pro === p.id)!.price, 0)
  const upcoming = jobs.filter(j => j.selected === p.id && (j.status === 'Accepted' || j.status === 'In Progress')).sort((a, b) => a.when.localeCompare(b.when))
  const requests = jobs.filter(j => j.status === 'Pending' && !['Rejected', 'Declined'].includes(j.offers.find(o => o.pro === p.id)!.status))
  const reviews = data.reviews.filter(r => r.pro === p.id)
  return <div className="wrap page">
    <div className="split"><div className="person"><Avatar pro={p} /><div><h1>{p.name}</h1><p>{p.title} · {p.available ? 'Taking requests' : 'Away'}</p></div></div>
      <div className="flex gap-2 flex-wrap"><Link className="btn outline" to={'/pro/' + p.id}>Public profile</Link><button className="btn navy" onClick={() => edit(true)}>Edit profile</button></div></div>
    <div className="metrics"><div>Appointments<b>{upcoming.length}</b></div><div>Completed<b>{completed.length}</b></div><div>Gross earnings<b>{earnings} KM</b></div><div>Average rating<b>{rating(reviews, p.id).toFixed(1)} / 5</b></div></div>
    <p className="text-sm">Gross earnings reflect accepted quotes for completed work, before costs. All times are local to Sarajevo.</p>
    <div className="tabs">{['Requests', 'Appointments', 'Completed', 'Reviews', 'History'].map(t => <button key={t} className={tab === t ? 'active' : ''} onClick={() => set(t)}>{t} {t === 'Requests' && '(' + requests.length + ')'}</button>)}</div>
    {tab === 'Reviews' ? (reviews.length ? <Reviews rows={reviews} /> : <Blank>No reviews yet.</Blank>) : <JobList jobs={tab === 'Requests' ? requests : tab === 'Appointments' ? upcoming : tab === 'Completed' ? completed : jobs} />}
  </div>
}

function Account({ user }: { user: User }) {
  const { run, busy, data } = useApp()
  const pro = data.pros.find(p => p.id === user.id)
  return <div className="split"><div><b>{user.name}</b><p>{user.admin ? 'Admin' : pro?.status === 'Approved' ? 'Professional' : 'Customer'} · {user.blocked ? 'Suspended' : 'Active'}</p></div>
    <div className="flex gap-2 flex-wrap">
      {pro?.status === 'Approved' && <button disabled={busy} className="btn outline" onClick={() => run({ type: 'admin.application', id: user.id, decision: 'verify' }, 'Verification updated.')}>{pro.verified ? 'Remove verification' : 'Verify'}</button>}
      {!user.admin && <button disabled={busy} className="btn outline" onClick={() => { if (confirm('Change access for ' + user.name + '?')) run({ type: 'admin.block', id: user.id }, 'Account updated.') }}>{user.blocked ? 'Restore access' : 'Suspend'}</button>}
    </div></div>
}

export function Admin() {
  const { data, run, busy } = useApp()
  const { person, category } = useNames()
  const [tab, set] = useState('Applications')
  const [search, query] = useState('')
  const waiting = data.pros.filter(p => p.status === 'Pending')
  return <div className="wrap page"><h1>Platform administration</h1>
    <div className="metrics"><div>Accounts<b>{data.users.length}</b></div><div>Approved pros<b>{data.pros.filter(p => p.status === 'Approved').length}</b></div><div>Requests<b>{data.stats?.jobs}</b></div><div>Completed<b>{data.stats?.completed}</b></div></div>
    <div className="tabs">{['Applications', 'Users', 'Categories', 'Reports'].map(t => <button key={t} onClick={() => set(t)} className={tab === t ? 'active' : ''}>{t}{t === 'Applications' ? ' (' + waiting.length + ')' : t === 'Reports' ? ' (' + data.reports.filter(r => !r.resolved).length + ')' : ''}</button>)}</div>
    <div className="stack">
      {tab === 'Applications' && (waiting.length ? waiting.map(p => <div key={p.id} className="panel stack">
        <div className="person"><Avatar pro={p} /><div><h3>{p.name}</h3>{p.title} · {p.years} years · {p.rate} KM/h</div></div>
        <p>{p.bio}</p><p>{p.skills.map(category).join(', ')} · {p.point.label} · {p.radius} km</p>
        <div className="flex gap-3">{p.portfolio.map((x, i) => <img key={i} className="thumb" src={image(x)} alt="Work sample" />)}</div>
        <div className="flex gap-2">{['Approved', 'Rejected'].map(decision => <button key={decision} disabled={busy} className={'btn ' + (decision === 'Approved' ? 'navy' : 'outline')} onClick={() => run({ type: 'admin.application', id: p.id, decision }, 'Application updated.')}>{decision === 'Approved' ? 'Approve' : 'Reject'}</button>)}</div>
      </div>) : <Blank>No pending applications.</Blank>)}
      {tab === 'Users' && <><input type="search" placeholder="Search accounts" value={search} onChange={e => query(e.target.value)} />
        {data.users.filter(u => u.name.toLowerCase().includes(search.toLowerCase())).map(u => <div key={u.id} className="panel"><Account user={u} /></div>)}</>}
      {tab === 'Categories' && <>
        <form className="flex gap-2" onSubmit={async e => {
          e.preventDefault(); const f = e.currentTarget
          if (await run({ type: 'admin.category', name: new FormData(f).get('name') }, 'Category created.')) f.reset()
        }}><input name="name" maxLength={60} placeholder="New service name" required /><button className="btn navy" disabled={busy}>Add category</button></form>
        {data.categories.map(c => <form className="panel catrow" key={c.id} onSubmit={e => {
          e.preventDefault(); const f = new FormData(e.currentTarget)
          run({ type: 'admin.category', id: c.id, name: f.get('name'), active: f.has('active') }, 'Category saved.')
        }}><input name="name" required maxLength={60} defaultValue={c.name} /><label className="check"><input name="active" type="checkbox" defaultChecked={c.active} />Active</label><button className="btn outline" disabled={busy}>Save</button></form>)}
      </>}
      {tab === 'Reports' && (data.reports.length ? data.reports.map(r => <div className="panel stack" key={r.id}>
        <p>Reported by {person(r.by)} · {r.resolved ? 'Resolved' : 'Open'}</p><p>{r.reason}</p>
        <Account user={data.users.find(u => u.id === r.target)!} />
        {!r.resolved && <button className="btn navy" disabled={busy} onClick={() => run({ type: 'admin.resolve', id: r.id }, 'Report resolved.')}>Mark reviewed</button>}
      </div>) : <Blank>No reports.</Blank>)}
    </div></div>
}
