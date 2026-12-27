import { areas, type State, type Pro, type Job, type User } from './model.ts'

export const categories = ['Plumbing', 'Electrical services', 'Carpentry', 'Painting', 'Appliance repair', 'Home renovation', 'Heating and air conditioning', 'Furniture assembly', 'Locksmith services', 'General handyman services']
export const demos = [
  { id: 'customer', name: 'Lejla Hadžić', email: 'customer@fixnearby.test', role: 'Customer' },
  { id: 'p0', name: 'Adnan Kovač', email: 'pro@fixnearby.test', role: 'Professional' },
  { id: 'admin', name: 'Dina Selimović', email: 'admin@fixnearby.test', role: 'Administrator' }
]
export const demoPassword = 'Nearby2026!'
export const user = (id: string, name: string, admin = false): User => ({ id, name, admin, blocked: false })
export function empty(): State {
  return { users: [], pros: [], categories: categories.map((name, i) => ({ id: 's' + i, name, active: true })), jobs: [], notices: [], messages: [], reports: [], reviews: [] }
}
export function seed(): State {
  const s = empty()
  s.users = [user('customer', demos[0].name), user('admin', demos[2].name, true), user('applicant', 'Haris Alić')]
  const data: [string, string, number[], number, number, number, string][] = [
    ['Adnan Kovač', 'Plumber', [0, 6, 9], 32, 14, 0, 'Leak detection, bathroom repairs and tap installation. I explain the repair and confirm parts costs before starting.'],
    ['Marko Petrović', 'Electrician', [1, 4, 5], 38, 9, 1, 'Home lighting, sockets and appliance connections. I work on both small repairs and renovation projects.'],
    ['Amina Delić', 'Painter & decorator', [3, 5, 9], 25, 10, 2, 'Interior painting, plaster touch-ups and colour matching. I bring protective covers and clean up afterwards.'],
    ['Emir Hodžić', 'Carpenter', [2, 7, 5], 35, 21, 3, 'Custom shelving, cabinet repairs and flat-pack furniture assembly.'],
    ['Faris Begić', 'Appliance technician', [4, 1, 6], 42, 8, 4, 'Washer diagnostics, appliance repairs and seasonal air conditioning maintenance.'],
    ['Sara Babić', 'Renovation specialist', [5, 3, 7], 40, 12, 2, 'Small-space makeovers, painting and fitted storage.'],
    ['Ivan Marić', 'Handyman', [9, 7, 2, 8], 24, 7, 3, 'Furniture assembly, lock replacement, mounting and everyday repairs.'],
    ['Amar Jusić', 'Plumber & heating engineer', [0, 6], 36, 16, 5, 'Pipe repairs, radiator checks and heating systems.'],
    ['Milan Nikolić', 'Locksmith', [8, 2, 9], 30, 18, 3, 'Door fittings, replacement locks and cabinet hardware.'],
    ['Tarik Šarić', 'Plumber', [0, 4], 28, 10, 0, 'Kitchen plumbing, drainage and washing machine installation.'],
    ['Kenan Savić', 'HVAC technician', [6, 1, 4], 45, 17, 5, 'Heating, ventilation and home cooling equipment service.'],
    ['Ena Čolić', 'Furniture installer', [7, 9, 3], 27, 6, 3, 'Wardrobes, wall shelves and finishing touches for new apartments.']
  ]
  const names = ['Amila K.', 'Dino M.', 'Nina T.', 'Selma H.', 'Vedran P.', 'Filip L.']
  const quotes = ['The leak was fixed that afternoon. The final bill matched the quote.', 'He fitted our kitchen lights and left the counters spotless.', 'Amina matched the paint perfectly. Even the small marks by the door are gone.', 'The shelves fit our awkward hallway beautifully.', 'My washing machine works again and the repair cost less than I expected.', 'The room looks so much brighter. The edges are very neat.', 'The wardrobe was ready before lunch.', 'Our radiators are finally heating evenly.', 'The new lock works smoothly and the door closes properly.', 'He found the loose connection and stopped the drip.', 'The cooling system is quiet again.', 'Our new desk is sturdy and perfectly level.']
  const feedback = ['The estimate was clear and the work was finished on time.', 'Quick replies and a tidy result.', 'Very helpful and careful with our furniture.', 'I appreciated the explanation of the different options.', 'Exactly what we agreed on.', 'Good communication throughout.']
  names.forEach((n, i) => s.users.push(user('r' + i, n)))
  const now = Date.now()
  data.forEach(([name, title, skills, rate, years, work, bio], i) => {
    const id = 'p' + i
    s.users.push(user(id, name))
    const point = {
      lat: areas[0].lat + [.004, -.008, .012, .017, -.018, .025, -.015, .008, .032, -.029, .012, -.035][i],
      lng: areas[0].lng + [.006, -.007, .009, -.021, -.032, -.037, .027, -.046, -.045, -.071, -.09, -.017][i], label: 'Sarajevo'
    }
    const pro: Pro = {
      id, name, title, bio, years, rate, point, skills: skills.map(k => 's' + k), radius: 25, available: i !== 8,
      photo: 'p' + i, portfolio: ['w' + work, 'w' + [4, 5, 3, 2, 0, 1, 2, 0, 1, 4, 4, 2][i]], status: 'Approved', verified: i !== 9,
      open: 8, close: 19, days: [0, 1, 2, 3, 4, 5, 6]
    }
    s.pros.push(pro)
    for (let k = 0; k < 12 + i; k++) {
      const date = new Date(now - (k + 2) * 86400000).toISOString()
      const customer = i === 0 && k === 5 ? 'customer' : 'r' + ((i + k) % names.length)
      const job: Job = {
        id: 'done' + i + '-' + k, when: date, point: areas[2], customer, service: pro.skills[0], description: title + ' home service', photos: [],
        selected: id, status: 'Completed', offers: [{ pro: id, status: 'Accepted', price: rate * 2, note: 'Labour and standard parts' }]
      }
      s.jobs.push(job)
      if (k < 5) s.reviews.push({ id: job.id, customer, name: names[(i + k) % names.length], pro: id, stars: k === 4 && i % 3 !== 0 ? 4 : 5, text: k === 0 ? quotes[i] : feedback[(k + i) % 6], date })
    }
  })
  s.pros.push({ ...s.pros[6], id: 'applicant', name: 'Haris Alić', photo: '', verified: false, status: 'Pending' })
  const upcoming = (days: number) => { const d = new Date(now + days * 86400000); d.setUTCHours(10, 0, 0, 0); return d.toISOString() }
  const pending: Job = {
    id: 'demo1', customer: 'customer', service: 's0', when: upcoming(2), point: areas[2], photos: [], description: 'Kitchen tap dripping under the sink. Please check the supply hose and fittings.', selected: '', status: 'Pending',
    offers: [{ pro: 'p0', status: 'Invited', price: 0, note: '' }, { pro: 'p7', status: 'Quoted', price: 85, note: 'Includes inspection and standard fittings.' }, { pro: 'p9', status: 'Quoted', price: 65, note: 'Labour included. Replacement hose billed separately.' }]
  }
  s.jobs.unshift(pending, { ...pending, id: 'demo2', description: 'Fit a new basin tap in the guest bathroom.', when: upcoming(1), selected: 'p0', status: 'Accepted', offers: [{ pro: 'p0', status: 'Accepted', price: 90, note: 'Tap supplied by customer.' }] })
  s.messages.push({ id: 'msg1', job: 'demo1', pro: 'p0', from: 'customer', text: 'Hi Adnan, would you be able to take a look at the leak?', date: new Date(now).toISOString() })
  s.notices.push({ id: 'notice1', user: 'p0', text: 'New plumbing request from Lejla', job: 'demo1', read: false, date: new Date(now).toISOString() })
  s.reports.push({ id: 'report1', by: 'r1', target: 'p9', reason: 'The public hourly rate differs from the first estimate. Please check.', resolved: false })
  return s
}
