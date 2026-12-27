import { useState, useRef, useEffect } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { appointment, type Job, type Offer } from '../shared/model'
import { useNames, useApp, Status, Blank, ReportForm } from './ui'
import { Gallery } from './Booking'

export function JobList({ jobs }: { jobs: Job[] }) {
  const { category, person } = useNames()
  return jobs.length ? <div className="stack">{jobs.map(job =>
    <Link key={job.id} className="panel jobrow" to={'/jobs/' + job.id}>
      <div><h3>{category(job.service)}</h3><p>{job.description}</p><small>{appointment(job.when)} · {job.point.label}</small></div>
      <div><Status job={job} /><p className="mt-2">{job.selected ? person(job.selected) : job.offers.filter(o => o.status === 'Quoted').length + ' quotes'}</p></div>
    </Link>)}</div> : <Blank>Nothing here yet.</Blank>
}

export function Jobs() {
  const { data } = useApp()
  const [status, set] = useState('All')
  const mine = data.jobs.filter(j => j.customer === data.me!.id)
  return <div className="wrap page"><div className="split"><h1>My requests</h1><Link className="btn orange" to="/request">New request</Link></div>
    <div className="tabs">{['All', 'Pending', 'Accepted', 'In Progress', 'Completed', 'Cancelled'].map(s =>
      <button key={s} className={status === s ? 'active' : ''} onClick={() => set(s)}>{s}</button>)}</div>
    <JobList jobs={mine.filter(j => status === 'All' || status === j.status)} />
  </div>
}

function Conversation({ job, offer }: { job: Job; offer: Offer }) {
  const { data, run, busy } = useApp()
  const { person } = useNames()
  const other = job.customer === data.me!.id ? offer.pro : job.customer
  const messages = data.messages.filter(m => m.job === job.id && m.pro === offer.pro)
  const chat = useRef<HTMLDivElement>(null)
  useEffect(() => { if (chat.current) chat.current.scrollTop = chat.current.scrollHeight }, [messages.length])
  const closed = ['Declined', 'Rejected'].includes(offer.status) || job.status === 'Cancelled'
  return <div className="panel mt-4">
    <h3>Messages with {person(other)}</h3>
    <div className="chat" ref={chat}>{messages.map(m => <div className={m.from === data.me!.id ? 'mine' : ''} key={m.id}>
      <small>{person(m.from)} · {appointment(m.date)}</small><p>{m.text}</p>
    </div>)}{!messages.length && <p>No messages yet.</p>}</div>
    {closed ? <small>Conversation closed.</small> : <form className="flex gap-2" onSubmit={async e => {
      e.preventDefault(); const f = e.currentTarget
      if (await run({ type: 'message', job: job.id, pro: offer.pro, text: new FormData(f).get('text') })) f.reset()
    }}><input aria-label="Message" name="text" maxLength={1200} required placeholder="Write a message…" /><button disabled={busy} className="btn navy">Send</button></form>}
    <ReportForm target={other} />
  </div>
}

export function JobDetails() {
  const { id } = useParams()
  const { data, busy, run } = useApp()
  const { category, person } = useNames()
  const j = data.jobs.find(x => x.id === id)
  const [params] = useSearchParams()
  const [thread, choose] = useState(params.get('chat') || '')
  if (!j) return <Blank>Request not available to this account. <Link to="/jobs">My requests</Link></Blank>
  const owner = j.customer === data.me!.id
  const o = j.offers.find(o => o.pro === (thread || j.selected)) || j.offers[0]
  const pending = j.status === 'Pending'
  const action = (type: string, pro?: string) => run({ type, job: id, pro, price: j.offers.find(b => b.pro === pro)?.price }, 'Request updated.')
  const feedback = data.reviews.find(r => r.id === j.id)
  return <div className="wrap page">
    <Link className="line mb-5" to={owner ? '/jobs' : '/work'}>← {owner ? 'My requests' : 'Professional dashboard'}</Link>
    <div className="split mb-5"><h1>{category(j.service)}</h1><Status job={j} /></div>
    <div className="columns">
      <div>
        <div className="panel stack">
          <h3>{appointment(j.when)} · Sarajevo time</h3>
          <p>{j.point.label} · <a className="underline" href={'https://www.openstreetmap.org/?mlat=' + j.point.lat + '&mlon=' + j.point.lng + '#map=17/' + j.point.lat + '/' + j.point.lng} target="_blank" rel="noreferrer">View location</a></p>
          <p>{j.description}</p><Gallery urls={j.photos} />
          {owner && (pending || j.status === 'Accepted') && <button disabled={busy} className="btn outline" onClick={() => { if (confirm('Cancel this service request?')) action('cancel') }}>Cancel request</button>}
          {!owner && j.selected === data.me!.id && j.status === 'Accepted' && <button className="btn orange" disabled={busy} onClick={() => action('start')}>Start job</button>}
          {!owner && j.selected === data.me!.id && j.status === 'In Progress' && <button className="btn orange" disabled={busy} onClick={() => { if (confirm('Confirm work is complete?')) action('finish') }}>Complete job</button>}
        </div>
        {owner && j.status === 'Completed' && !feedback && <form className="panel mt-4 stack" onSubmit={e => {
          e.preventDefault(); const f = new FormData(e.currentTarget)
          run({ type: 'review', job: id, stars: Number(f.get('stars')), text: f.get('review') }, 'Verified review published.')
        }}><h3>Rate your completed job</h3><select name="stars" aria-label="Rating">{[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} / 5</option>)}</select>
          <textarea name="review" required maxLength={900} placeholder="How was the work?" /><button className="btn orange" disabled={busy}>Publish review</button></form>}
        {feedback && <div className="panel mt-4"><h3>Verified review · {feedback.stars}/5</h3><p>{feedback.text}</p></div>}
        <Conversation key={o.pro} job={j} offer={o} />
      </div>
      <div className="panel stack">
        <h2>{owner ? 'Quotations' : 'Your response'}</h2>
        {j.offers.map(b => <div className="quote stack" key={b.pro}>
          <Link className="font-bold underline" to={'/pro/' + b.pro}>{person(b.pro)}</Link>
          <div className="split"><span>{b.status}</span>{b.price > 0 && <strong>{b.price} KM</strong>}</div>
          {b.note && <p>{b.note}</p>}
          {owner && pending && b.status === 'Quoted' && <div className="flex gap-2 flex-wrap">
            <button disabled={busy} className="btn orange" onClick={() => { if (confirm('Book for ' + b.price + ' KM? Other offers will close.')) { choose(b.pro); action('accept', b.pro) } }}>Accept quote</button>
            <button disabled={busy} className="btn outline" onClick={() => action('reject', b.pro)}>Reject</button></div>}
          {owner && <button className="line" onClick={() => choose(b.pro)}>{o.pro === b.pro ? 'Conversation open' : 'View messages'}</button>}
        </div>)}
        {!owner && pending && !['Rejected', 'Declined'].includes(o.status) && <>
          {o.status === 'Invited' && <button disabled={busy} className="btn outline" onClick={() => action('interested')}>Accept enquiry</button>}
          <form className="stack" onSubmit={e => {
            e.preventDefault(); const f = new FormData(e.currentTarget)
            run({ type: 'quote', job: id, price: Number(f.get('price')), note: f.get('note') }, 'Quote sent to customer.')
          }}>
            <label>Total quote (KM)<input required type="number" min="1" max="100000" name="price" defaultValue={o.price || ''} /></label>
            <label>What is included?<textarea required maxLength={500} name="note" defaultValue={o.note} /></label>
            <button className="btn orange" disabled={busy}>{o.price ? 'Update quote' : 'Send quote'}</button>
          </form>
          <button className="line" disabled={busy} onClick={() => action('decline')}>Decline request</button>
        </>}
        <small>Prices are quotes. Payment takes place directly between customer and professional.</small>
      </div>
    </div>
  </div>
}
