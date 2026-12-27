export type Point = { lat: number; lng: number; label: string }
export type User = { id: string; name: string; admin: boolean; blocked: boolean }
export type Category = { id: string; name: string; active: boolean }
export type Pro = {
  id: string; name: string; title: string; photo: string; bio: string; portfolio: string[]
  skills: string[]; rate: number; years: number; radius: number; point: Point
  open: number; close: number; days: number[]; available: boolean
  status: 'Pending' | 'Approved' | 'Rejected'; verified: boolean
}
export type Offer = { pro: string; status: 'Invited' | 'Interested' | 'Quoted' | 'Declined' | 'Rejected' | 'Accepted'; price: number; note: string }
export type Job = {
  id: string; customer: string; service: string; description: string; photos: string[]
  point: Point; when: string; offers: Offer[]; selected: string
  status: 'Pending' | 'Accepted' | 'In Progress' | 'Completed' | 'Cancelled'
}
export type Review = { id: string; pro: string; customer: string; name: string; stars: number; text: string; date: string }
export type Message = { id: string; job: string; pro: string; from: string; text: string; date: string }
export type Notice = { id: string; user: string; text: string; job: string; read: boolean; date: string; thread?: string }
export type Report = { id: string; by: string; target: string; reason: string; resolved: boolean }
export type State = {
  users: User[]; categories: Category[]; pros: Pro[]; jobs: Job[]; reviews: Review[]
  messages: Message[]; notices: Notice[]; reports: Report[]
}
export type View = State & { me: User | null; demo: boolean; busySlots: { pro: string; when: string }[]; counts: Record<string, number>; stats?: { jobs: number; completed: number } }
export type Action = { type: string;[key: string]: unknown }

export const areas: Point[] = [
  { label: 'Sarajevo, BiH', lat: 43.8563, lng: 18.4131 },
  { label: 'Baščaršija', lat: 43.8595, lng: 18.4313 },
  { label: 'Marijin Dvor', lat: 43.8562, lng: 18.4042 },
  { label: 'Grbavica', lat: 43.849, lng: 18.391 },
  { label: 'Hrasno', lat: 43.849, lng: 18.378 },
  { label: 'Otoka', lat: 43.847, lng: 18.365 },
  { label: 'Alipašino Polje', lat: 43.842, lng: 18.345 },
  { label: 'Ilidža', lat: 43.83, lng: 18.307 },
  { label: 'IUS Campus', lat: 43.818, lng: 18.31 },
  { label: 'Dobrinja', lat: 43.829, lng: 18.356 },
  { label: 'Vogošća', lat: 43.9, lng: 18.345 }
]
// Haversine distance in kilometres, using the Earth's mean radius of 6371 km.
export function distance(a: Point, b: Point) {
  const rad = Math.PI / 180
  const h = Math.sin((a.lat - b.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((a.lng - b.lng) * rad / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)))
}
export function rating(reviews: Review[], id: string) {
  const rows = reviews.filter(r => r.pro === id)
  return rows.length ? rows.reduce((sum, r) => sum + r.stars, 0) / rows.length : 0
}
export function slots(jobs: Job[]) {
  return jobs.filter(j => j.status === 'Accepted' || j.status === 'In Progress').map(j => ({ pro: j.selected, when: j.when }))
}
// The client sends an ISO timestamp. Compare working hours in Sarajevo, regardless of browser zone.
export function schedule(when: string) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sarajevo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(when))
  const part = (key: string) => parts.find(p => p.type === key)!.value
  return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(part('weekday')), hour: Number(part('hour')) + Number(part('minute')) / 60 }
}
export function free(p: Pro, when: string, busy: { pro: string; when: string }[]) {
  const { day, hour } = schedule(when)
  return p.available && p.days.includes(day) && hour >= p.open && hour + 1 <= p.close &&
    !busy.some(s => s.pro === p.id && Math.abs(Date.parse(s.when) - Date.parse(when)) < 3600000)
}
export function rank(pros: Pro[], reviews: Review[], point: Point, category: string) {
  const score = (p: Pro) => rating(reviews, p.id) * 2 - distance(p.point, point)
  return pros.filter(p => p.status === 'Approved' && (!category || p.skills.includes(category)))
    .sort((a, b) => Number(b.available) - Number(a.available) || score(b) - score(a) || a.rate - b.rate)
}
export function appointment(when: string) {
  return new Date(when).toLocaleString('en-GB', { timeZone: 'Europe/Sarajevo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
