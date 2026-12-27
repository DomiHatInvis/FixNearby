import { type State, type Action, type View, type Point, type Pro, type Job, type User, rank, distance, slots, free } from './model.ts'

function check(ok: unknown, msg: string): asserts ok { if (!ok) throw new Error(msg) }
function text(v: unknown, max = 1000, min = 1) {
  check(typeof v === 'string' && v.trim().length >= min && v.trim().length <= max, 'Check the text fields and lengths.')
  return v.trim()
}
function num(v: unknown, min: number, max: number) {
  check(typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max, 'Number outside the allowed range.')
  return v
}
function location(v: unknown): Point {
  const p = v as Point
  check(p && Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Number.isFinite(p.lng) && Math.abs(p.lng) <= 180, 'Select a valid location.')
  return { lat: p.lat, lng: p.lng, label: text(p.label, 200) }
}
const uid = () => crypto.randomUUID()
const date = () => new Date().toISOString()
const active = (s: State, id: string) => s.users.some(u => u.id === id && !u.blocked)
function notice(s: State, id: string, msg: string, job = '', thread = '') {
  s.notices.unshift({ id: uid(), user: id, text: msg, job, thread, date: date(), read: false })
}
// Construct a separate response for each participant. Other professionals' bids stay private.
export function view(s: State, id: string, demo: boolean): View {
  const me = s.users.find(u => u.id === id && !u.blocked) || null
  const admin = !!me?.admin
  const mine = (key: string) => !!me && key === id
  const jobs = s.jobs.filter(j => mine(j.customer) || j.offers.some(o => mine(o.pro)))
    .map(j => mine(j.customer) ? j : { ...j, offers: j.offers.filter(o => mine(o.pro)) })
  const names = new Set(jobs.map(j => j.customer))
  return {
    me, demo, jobs, busySlots: slots(s.jobs),
    users: s.users.filter(u => admin || mine(u.id) || names.has(u.id)),
    categories: s.categories, reviews: s.reviews,
    pros: s.pros.filter(p => admin || mine(p.id) || (active(s, p.id) && p.status === 'Approved')),
    messages: s.messages.filter(m => mine(m.pro) || jobs.some(j => mine(j.customer) && m.job === j.id)),
    notices: s.notices.filter(n => mine(n.user)), reports: admin ? s.reports : [],
    stats: admin ? { jobs: s.jobs.length, completed: s.jobs.filter(j => j.status === 'Completed').length } : undefined,
    counts: Object.fromEntries(s.pros.filter(p => p.status === 'Approved').map(p => [p.id, s.jobs.filter(j => j.selected === p.id && j.status === 'Completed').length]))
  }
}

function profile(s: State, u: User, a: Action) {
  const old = s.pros.find(p => p.id === u.id)
  const approved = old?.status === 'Approved'
  check(Array.isArray(a.skills) && a.skills.length > 0 && a.skills.every(id => s.categories.some(c => c.id === id && c.active)), 'Select active services.')
  check(Array.isArray(a.days) && a.days.length > 0, 'Select working days.')
  const open = num(a.open, 0, 23), close = num(a.close, 1, 24)
  check(open < close, 'Closing time must follow opening time.')
  check(Array.isArray(a.portfolio) && a.portfolio.length <= 6, 'Maximum six portfolio photos.')
  const p: Pro = {
    id: u.id, name: text(a.name, 80), bio: text(a.bio, 900), title: text(a.title, 80),
    photo: text(a.photo, 1700000, 0), portfolio: a.portfolio.map(x => text(x, 1700000)), skills: a.skills, days: a.days.map(d => num(d, 0, 6)),
    open, close, point: location(a.point), years: num(a.years, 0, 80), rate: num(a.rate, 1, 10000), radius: num(a.radius, 1, 250),
    available: a.available === true, status: approved ? 'Approved' : 'Pending', verified: approved && !!old.verified && a.name === old.name
  }
  if (old) Object.assign(old, p)
  else s.pros.push(p)
  if (!approved) s.users.filter(x => x.admin).forEach(x => notice(s, x.id, p.name + ' applied to offer services.'))
}

function moderate(s: State, u: User, a: Action) {
  check(u.admin, 'Administrator access required.')
  if (a.type === 'admin.category') {
    const old = s.categories.find(c => c.id === a.id)
    const name = text(a.name, 60)
    check(!s.categories.some(c => c.id !== old?.id && c.name.toLowerCase() === name.toLowerCase()), 'Category already exists.')
    if (old) { old.name = name; old.active = !!a.active }
    else s.categories.push({ id: uid(), name, active: true })
  } else if (a.type === 'admin.block') {
    const target = s.users.find(x => x.id === a.id)
    check(target && !target.admin, 'Select a non-admin account.')
    target.blocked = !target.blocked
  } else if (a.type === 'admin.resolve') {
    const report = s.reports.find(r => r.id === a.id)
    check(report && !report.resolved, 'This report is already closed.')
    report.resolved = true
    notice(s, report.by, 'Your report has been reviewed.')
  } else if (a.type === 'admin.application') {
    const p = s.pros.find(x => x.id === a.id)
    check(p && p.id !== u.id, 'You cannot moderate your own profile.')
    if (a.decision === 'verify') {
      check(p.status === 'Approved', 'Profile not approved.')
      p.verified = !p.verified
    } else {
      check(p.status === 'Pending' && (a.decision === 'Approved' || a.decision === 'Rejected'), 'Application not pending.')
      p.status = a.decision
      p.verified = p.status === 'Approved'
    }
    notice(s, p.id, 'Professional profile updated: ' + p.status + (p.verified ? ' · verified' : ''))
  } else throw new Error('Unknown administrator action.')
}

// The server supplies id from its session. Never trust an id or role sent in the action.
export function apply(s: State, id: string, a: Action) {
  const u = s.users.find(x => x.id === id && !x.blocked)
  check(u, 'Sign in with an active account.')
  check(a && typeof a.type === 'string', 'Specify an action.')
  if (a.type.startsWith('admin.')) { moderate(s, u, a); return }
  if (a.type === 'profile') { profile(s, u, a); return }
  if (a.type === 'read') { s.notices.filter(n => n.user === id).forEach(n => n.read = true); return }
  if (a.type === 'report') {
    check(typeof a.target === 'string' && a.target !== id && s.users.some(x => x.id === a.target), 'Invalid account.')
    s.reports.unshift({ id: uid(), target: a.target, by: id, reason: text(a.reason, 800), resolved: false })
    s.users.filter(x => x.admin).forEach(x => notice(s, x.id, 'A new account report needs review.'))
    return
  }
  if (a.type === 'request') {
    const service = s.categories.find(c => c.active && c.id === a.service)
    check(service, 'Select an active category.')
    const when = text(a.when, 40), point = location(a.point)
    check(Date.parse(when) > Date.now(), 'Select a future appointment.')
    const busy = slots(s.jobs)
    const matches = rank(s.pros, s.reviews, point, service.id).filter(p => p.id !== id && active(s, p.id) &&
      distance(p.point, point) <= p.radius && free(p, when, busy))
    const invite = a.pro ? matches.filter(p => p.id === a.pro) : matches.slice(0, 3)
    check(invite.length, 'No matching professional is free then. Change the time, location or professional.')
    check(Array.isArray(a.photos) && a.photos.length <= 3, 'Maximum three problem photos.')
    const job: Job = {
      id: uid(), customer: id, service: service.id, description: text(a.description, 1500, 5),
      when: new Date(when).toISOString(), point, photos: a.photos.map(x => text(x, 1700000)), status: 'Pending', selected: '',
      offers: invite.map(p => ({ pro: p.id, status: 'Invited', price: 0, note: '' }))
    }
    s.jobs.unshift(job)
    invite.forEach(p => notice(s, p.id, 'New request: ' + service.name, job.id))
    return job.id
  }
  const j = s.jobs.find(x => x.id === a.job)
  check(j, 'Request not found.')
  const owner = j.customer === id
  const offer = j.offers.find(o => o.pro === (owner ? a.pro : id))
  check(owner || offer, 'Only request participants can do that.')
  const pending = j.status === 'Pending'
  if (a.type === 'message') {
    check(offer && (!j.selected || j.selected === offer.pro) && !['Rejected', 'Declined'].includes(offer.status)
      && j.status !== 'Cancelled', 'This conversation is closed.')
    const other = owner ? offer.pro : j.customer
    check(active(s, other), 'This account is unavailable.')
    s.messages.push({ id: uid(), job: j.id, pro: offer.pro, from: id, text: text(a.text, 1200), date: date() })
    notice(s, other, 'New message from ' + u.name, j.id, offer.pro)
  } else if (a.type === 'cancel') {
    check(owner && (pending || j.status === 'Accepted'), 'You cannot cancel at this stage.')
    j.status = 'Cancelled'
    j.offers.forEach(o => notice(s, o.pro, 'A request was cancelled.', j.id))
  } else if (a.type === 'review') {
    check(owner && j.status === 'Completed' && !s.reviews.some(r => r.id === j.id), 'Only one review per completed booking is allowed.')
    s.reviews.unshift({ id: j.id, pro: j.selected, name: u.name, customer: id, stars: num(a.stars, 1, 5), text: text(a.text, 900), date: date() })
    notice(s, j.selected, 'You received a verified review.', j.id)
  } else if (a.type === 'start' || a.type === 'finish') {
    check(id === j.selected && j.status === (a.type === 'start' ? 'Accepted' : 'In Progress'), 'Invalid job status.')
    j.status = a.type === 'start' ? 'In Progress' : 'Completed'
    notice(s, j.customer, 'Job status: ' + j.status, j.id)
  } else {
    check(pending && offer, 'This request is no longer pending.')
    const p = s.pros.find(x => x.id === offer.pro && x.status === 'Approved')
    check(p, 'Professional not found.')
    if (owner) {
      check(offer.status === 'Quoted' && (a.type === 'accept' || a.type === 'reject'), 'Select an open quotation.')
      if (a.type === 'reject') {
        offer.status = 'Rejected'
        notice(s, p.id, 'Your quote was declined.', j.id)
      } else {
        check(a.price === offer.price, 'The price changed. Please review the latest quote.')
        check(active(s, p.id) && Date.parse(j.when) > Date.now() && free(p, j.when, slots(s.jobs)), 'This time is no longer available.')
        j.selected = p.id; j.status = 'Accepted'; offer.status = 'Accepted'
        j.offers.forEach(o => {
          if (o !== offer && o.status !== 'Declined') o.status = 'Rejected'
          notice(s, o.pro, o === offer ? 'Booking accepted.' : 'The customer chose another professional.', j.id)
        })
        notice(s, id, 'Booked with ' + p.name, j.id)
      }
    } else {
      check(['Invited', 'Interested', 'Quoted'].includes(offer.status), 'This offer is closed.')
      if (a.type === 'decline') offer.status = 'Declined'
      else if (a.type === 'interested' && offer.status === 'Invited') offer.status = 'Interested'
      else if (a.type === 'quote') {
        check(Date.parse(j.when) > Date.now() && free(p, j.when, slots(s.jobs)), 'That time is unavailable.')
        offer.price = num(a.price, 1, 100000); offer.note = text(a.note, 500); offer.status = 'Quoted'
      } else throw new Error('Invalid offer action.')
      notice(s, j.customer, p.name + (offer.status === 'Quoted' ? ' sent a quote for ' + offer.price + ' KM.' : offer.status === 'Declined' ? ' declined your request.' : ' accepted your enquiry.'), j.id)
    }
    if (j.offers.every(o => o.status === 'Rejected' || o.status === 'Declined')) {
      j.status = 'Cancelled'; notice(s, j.customer, 'No offers remain. You can submit a new request.', j.id)
    }
  }
}
