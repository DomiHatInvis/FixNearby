import { createContext, useContext, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Star, BadgeCheck, Camera, X, ArrowRight } from 'lucide-react'
import { distance, rating, type View, type Action, type Pro, type Point, type Job } from '../shared/model'
import { image, upload } from './client'

type AppData = {
  data: View; point: Point; setPoint: (p: Point) => void; run: (a: Action, msg?: string) => Promise<string | null>;
  auth: (path: string, body?: object) => Promise<boolean>; busy: boolean; notify: (s: string) => void; location: () => void
}
export const Context = createContext<AppData>(null!)
export const useApp = () => useContext(Context)
export function useNames() {
  const { data } = useApp()
  return {
    category: (id: string) => data.categories.find(c => c.id === id)?.name || 'Service',
    person: (id: string) => data.pros.find(p => p.id === id)?.name || data.users.find(u => u.id === id)?.name || 'Member'
  }
}
export function Blank({ children }: { children: ReactNode }) { return <div className="blank">{children}</div> }
export function Avatar({ pro }: { pro: Pro }) { return pro.photo ? <img className="avatar" src={image(pro.photo)} alt={pro.name} /> : <span className="avatar initials">{pro.name.charAt(0)}</span> }
export function Stars({ pro }: { pro: string }) {
  const { data } = useApp()
  const count = data.reviews.filter(r => r.pro === pro).length
  return <span className="inline-flex items-center gap-1"><Star fill="#ffa125" color="#ffa125" size={17} /><b>{count ? rating(data.reviews, pro).toFixed(1) : 'New'}</b> <small>({count})</small></span>
}
export function Verified({ pro }: { pro: Pro }) {
  return pro.verified ? <span title="Verified professional" aria-label="Verified professional"><BadgeCheck size={19} fill="#2473cf" color="white" /></span> : null
}
export function ProCard({ p }: { p: Pro }) {
  const { point, data } = useApp()
  return <Link className="procard" to={'/pro/' + p.id}>
    <div className="flex gap-3 items-center"><Avatar pro={p} /><div><h3>{p.name} <Verified pro={p} /></h3><p>{p.title}</p><Stars pro={p.id} /></div></div>
    <div className="flex gap-3 items-center mt-4 flex-wrap text-sm"><span className="icontext"><MapPin size={15} />{distance(point, p.point).toFixed(1)} km</span><span>{data.counts[p.id] || 0} jobs</span><span className={p.available ? 'green' : 'muted'}>{p.available ? '● Available' : 'Away'}</span></div>
    <div className="split border-t border-slate-200 mt-4 pt-3"><span>From <b>{p.rate} KM/h</b></span><span className="icontext font-bold">Profile <ArrowRight size={16} /></span></div>
  </Link>
}
export function Status({ job }: { job: Job }) { return <span className={'status ' + job.status.split(' ')[0]}>{job.status}</span> }
export function Upload({ value, set, max }: { value: string[]; set: (urls: string[]) => void; max: number }) {
  const [working, setWorking] = useState(false)
  const { notify } = useApp()
  return <div className="my-2 flex items-center flex-wrap gap-3">
    {value.map((src, i) => <div key={i} className="relative"><img className="thumb" src={image(src)} alt="Upload preview" /><button type="button" className="remove" aria-label="Remove image" onClick={() => set(value.filter((_, k) => k !== i))}><X size={15} /></button></div>)}
    {value.length < max && <label className="btn outline cursor-pointer"><Camera size={18} />{working ? 'Uploading…' : 'Add photo'}
      <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={working} multiple={max > 1}
        onChange={async e => {
          const input = e.currentTarget
          const files = Array.from(input.files || []).slice(0, max - value.length)
          setWorking(true)
          try { set([...value, ...await Promise.all(files.map(upload))]) }
          catch (err) { notify((err as Error).message) }
          finally { setWorking(false); input.value = '' }
        }} /></label>}
    {working && <input aria-label="Wait for upload" className="sr-only" required value="" readOnly={false} onChange={() => { }} />}
  </div>
}
export function ReportForm({ target }: { target: string }) {
  const { run, busy, data } = useApp()
  if (!data.me || data.me.id === target) return null
  return <details className="mt-4"><summary>Report account</summary><form className="mt-3" onSubmit={async e => {
    e.preventDefault(); const f = e.currentTarget
    if (await run({ type: 'report', target, reason: new FormData(f).get('reason') }, 'Report sent for review.')) { f.reset(); f.closest('details')!.open = false }
  }}><textarea required name="reason" maxLength={800} aria-label="Reason for report" placeholder="What happened?" /><button disabled={busy} className="btn outline">Submit report</button></form></details>
}
