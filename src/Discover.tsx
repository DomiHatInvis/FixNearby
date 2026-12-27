import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Search, MapPin, ArrowRight, ChevronDown, Star, ShieldCheck, BadgeCheck, Clock3, Map as MapIcon, List, CheckCircle2,
  Droplets, Zap, Hammer, PaintRoller, WashingMachine, House, AirVent, Armchair, KeyRound, Wrench, ClipboardList, MessagesSquare, CalendarCheck
} from 'lucide-react'
import { rank, distance, rating, type Pro, type Review } from '../shared/model'
import { image } from './client'
import { categories as standardNames } from '../shared/seed'
import { ProCard, Blank, useApp, Avatar } from './ui'
import { MapView } from './Map'

const icons = [Droplets, Zap, Hammer, PaintRoller, WashingMachine, House, AirVent, Armchair, KeyRound, Wrench]
const labels = ['Plumbing', 'Electrical', 'Carpentry', 'Painting', 'Appliances', 'Renovation', 'Heating & AC', 'Assembly', 'Locksmith', 'Handyman']
const aliases = ['plumber tap drain pipes leak water', 'electrician socket wiring light power', 'carpenter wood', 'painter paint wall', 'washer dishwasher fridge', 'remodel builder', 'heating cooling hvac air conditioner', 'furniture ikea wardrobe', 'key lock door', 'handyman fix']
export function Reviews({ rows }: { rows: Review[] }) {
  const { data } = useApp()
  return <div className="cards">{rows.map(r => {
    const pro = data.pros.find(p => p.id === r.pro)
    return <div className="panel" key={r.id}>
      <div className="flex gap-1 mb-3">{[1, 2, 3, 4, 5].map(i => <Star key={i} size={17} color="#ed9221" fill={i <= r.stars ? '#ffa72e' : 'none'} />)}</div>
      <p>“{r.text}”</p>
      <b className="mt-4 block">{r.name}</b><small className="icontext"><BadgeCheck size={15} />Verified customer</small>
      {pro && <Link className="block mt-2 text-sm underline" to={'/pro/' + r.pro}>{pro.name}</Link>}
    </div>
  })}</div>
}

export function Home() {
  const { data, point, location } = useApp()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const cats = data.categories.filter(c => c.active)
  const pros = rank(data.pros, data.reviews, point, '').filter(p => p.available && distance(p.point, point) <= p.radius && cats.some(c => p.skills.includes(c.id))).slice(0, 3)
  const reviews = data.reviews.filter((r, i, all) => all.findIndex(other => other.pro === r.pro) === i).slice(0, 3)
  return <>
    <section className="hero" style={{ backgroundImage: 'url(' + image('hero') + ')' }}>
      <div className="wrap relative z-10">
        <h1>Find trusted <br />professionals <span>near you.</span></h1>
        <p>From quick fixes to full renovations, connect with skilled local pros.</p>
        <form className="homeSearch" onSubmit={e => { e.preventDefault(); navigate('/find?q=' + encodeURIComponent(q)) }}>
          <label><Search size={22} /><input aria-label="Search services" placeholder="What service do you need?" value={q} onChange={e => setQ(e.target.value)} /></label>
          <button className="place" type="button" onClick={location}><MapPin size={20} /><span>{point.label}</span><ChevronDown size={16} /></button>
          <button className="btn orange">Search</button>
        </form>
        <div className="assurances"><span><ShieldCheck />Verified profiles</span><span><MessagesSquare />Free quotes</span><span><CheckCircle2 />Your choice of pro</span></div>
      </div>
    </section>
    <div className="wrap home">
      <div className="sectionHead"><h2>Popular services</h2><Link className="line" to="/find">All services <ArrowRight size={17} /></Link></div>
      <div className="services">{cats.slice(0, 10).map(c => {
        const i = Number(c.id.slice(1)), Icon = icons[i] || Wrench
        return <Link key={c.id} title={c.name} to={'/find?service=' + c.id}><Icon />{standardNames[i] === c.name ? labels[i] : c.name}</Link>
      })}</div>
      <div className="sectionHead"><h2>Nearby professionals</h2><Link className="line" to="/find">View all <ArrowRight size={17} /></Link></div>
      {pros.length ? <div className="cards">{pros.map(p => <ProCard key={p.id} p={p} />)}</div> : <Blank>No professionals cover this area yet. <button className="line" onClick={location}>Change location</button></Blank>}
      <section id="how">
        <div className="sectionHead"><h2>How it works</h2></div>
        <div className="cards steps">
          <div><ClipboardList /><h3>1. Describe the job</h3><p>Add a photo, your location and a preferred appointment.</p></div>
          <div><MessagesSquare /><h3>2. Compare quotes</h3><p>Pick a professional yourself or ask up to three nearby pros.</p></div>
          <div><CalendarCheck /><h3>3. Book and review</h3><p>Accept a quote, track the work and rate your completed job.</p></div>
        </div>
      </section>
      <div className="sectionHead"><h2>What customers say</h2></div>
      {reviews.length ? <Reviews rows={reviews} /> : <Blank>Reviews will appear after the first completed jobs.</Blank>}
      <div className="cta"><div><h2>Put your skills to work.</h2><p>Reach local customers without paying for ads.</p></div><Link className="btn orange" to="/work">Join as a professional <ArrowRight size={17} /></Link></div>
    </div>
  </>
}

export function Find() {
  const { data, point, location } = useApp()
  const [params] = useSearchParams()
  const [q, query] = useState(params.get('q') || '')
  const [service, category] = useState(params.get('service') || '')
  const [km, range] = useState(''), [price, cost] = useState(''), [stars, min] = useState(''), [available, only] = useState(false)
  const [sort, order] = useState('Recommended'), [map, show] = useState(false)
  const [selected, select] = useState<Pro>()
  const dist = (p: Pro) => distance(point, p.point)
  const score = (p: Pro) => rating(data.reviews, p.id)
  const results = rank(data.pros, data.reviews, point, service).filter(p => {
    const terms = p.skills.map(id => data.categories.find(c => c.id === id && c.active)?.name + ' ' + (aliases[Number(id.slice(1))] || ''))
    return (p.name + ' ' + p.title + ' ' + p.bio + ' ' + terms.join(' ')).toLowerCase().includes(q.trim().toLowerCase())
      && (!km || dist(p) <= Number(km)) && (!price || p.rate <= Number(price)) && score(p) >= Number(stars)
      && (!available || p.available) && p.skills.some(id => data.categories.some(c => c.id === id && c.active))
  })
  if (sort === 'Distance') results.sort((a, b) => dist(a) - dist(b))
  if (sort === 'Price') results.sort((a, b) => a.rate - b.rate)
  if (sort === 'Rating') results.sort((a, b) => score(b) - score(a))
  if (sort === 'Availability') results.sort((a, b) => Number(b.available) - Number(a.available))
  const chosen = results.find(p => p.id === selected?.id)
  return <div className="wrap page">
    <div className="split mb-6"><div><h1>Find professionals</h1><button className="line" onClick={location}><MapPin size={17} />{point.label}</button></div>
      <Link to={'/request?service=' + service} className="btn orange">Request quotes</Link></div>
    <div className="filters panel">
      <label>Search<input type="search" placeholder="Name or service" value={q} onChange={e => query(e.target.value)} /></label>
      <label>Service<select value={service} onChange={e => category(e.target.value)}><option value="">All services</option>{data.categories.filter(c => c.active).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label>Distance<select value={km} onChange={e => range(e.target.value)}><option value="">Any distance</option>{[2, 5, 10, 25, 50].map(n => <option key={n} value={n}>{n} km</option>)}</select></label>
      <label>Rating<select value={stars} onChange={e => min(e.target.value)}><option value="">All ratings</option>{[3, 4, 4.5, 5].map(n => <option key={n} value={n}>{n}+ stars</option>)}</select></label>
      <label>Max KM/h<input type="number" min="1" value={price} placeholder="Any price" onChange={e => cost(e.target.value)} /></label>
      <label className="check"><input type="checkbox" checked={available} onChange={e => only(e.target.checked)} />Available</label>
      <button className="line" onClick={() => { category(''); query(''); range(''); cost(''); min(''); only(false); order('Recommended') }}>Reset</button>
    </div>
    <div className="split my-6"><h2>{results.length} professionals</h2>
      <div className="flex gap-2 flex-wrap"><select className="!w-auto" aria-label="Sort professionals" value={sort} onChange={e => order(e.target.value)}>{['Recommended', 'Distance', 'Rating', 'Price', 'Availability'].map(v => <option key={v}>{v}</option>)}</select>
        <button className="btn outline" onClick={() => show(!map)}>{map ? <><List size={17} />List</> : <><MapIcon size={17} />Map</>}</button></div>
    </div>
    {map && <div className="mb-6"><MapView pros={results} point={point} select={select} />
      {chosen ? <Link to={'/pro/' + chosen.id} className="panel flex items-center gap-3"><Avatar pro={chosen} /><b>{chosen.name}</b> · {chosen.rate} KM/h <ArrowRight /></Link> : <p>Choose a numbered pin to open a profile. Locations show service bases.</p>}
    </div>}
    {results.length ? <div className="cards">{results.map((p, i) => <div key={p.id}>{map && <b>#{i + 1}</b>}<ProCard p={p} /></div>)}</div> : <Blank>No matches. Try a different area or fewer filters.</Blank>}
    <p className="mt-5 text-sm">Ranking considers availability, rating and distance. Check the exact time and coverage before booking.</p>
  </div>
}
