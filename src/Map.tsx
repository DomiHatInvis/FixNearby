import { useState, useRef, useEffect } from 'react'
import { MapPin, LocateFixed, Search, X } from 'lucide-react'
import { areas, type Point, type Pro } from '../shared/model'
import { portable } from './client'

let loading: Promise<any> | undefined
function leaflet() {
  if (!loading) loading = new Promise((resolve, reject) => {
    const css = document.createElement('link')
    css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
    css.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='; css.crossOrigin = 'anonymous'
    document.head.append(css)
    const js = document.createElement('script')
    js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    js.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='; js.crossOrigin = 'anonymous'
    let cssReady = false
    css.onload = () => { cssReady = true; if ((window as any).L) resolve((window as any).L) }
    css.onerror = reject
    js.onload = () => { if (cssReady) resolve((window as any).L) }
    js.onerror = reject
    document.head.append(js)
  })
  return loading
}
type Props = { point: Point; pros: Pro[]; select?: (p: Pro) => void; pin?: (p: Point) => void }
export function MapView({ point, pros, select, pin }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(1)
  const signature = JSON.stringify([point, ...pros.map(p => [p.id, p.name, p.rate, p.point])])
  useEffect(() => {
    let disposed = false, map: any
    setReady(false); setFailed(false)
    leaflet().then(L => {
      if (disposed || !root.current) return
      map = L.map(root.current, { scrollWheelZoom: false }).setView([point.lat, point.lng], 13)
      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map)
      let seen = false, errors = 0
      tiles.on('tileload', () => { seen = true; if (!disposed) setReady(true) })
      tiles.on('tileerror', () => { if (!seen && ++errors > 3 && !disposed) setFailed(true) })
      const center = [point.lat, point.lng]
      L.circleMarker(center, { color: '#fff', fillColor: '#135dd1', fillOpacity: 1, radius: 10 }).addTo(map).bindTooltip('Your location')
      if (pin) map.on('click', (event: any) => pin({ label: 'Dropped pin', lat: event.latlng.lat, lng: event.latlng.lng }))
      const bounds = [center]
      pros.forEach((p, i) => {
        const xy = [p.point.lat, p.point.lng]
        bounds.push(xy)
        const icon = L.divIcon({ className: 'pin', html: String(i + 1), iconSize: [34, 34] })
        const label = document.createElement('span')
        label.textContent = p.name + ' · ' + p.rate + ' KM/h'
        L.marker(xy, { icon, title: p.name }).addTo(map).bindTooltip(label).on('click', () => select?.(p))
      })
      if (pros.length) map.fitBounds(bounds, { padding: [38, 38], maxZoom: 15 })
    }).catch(() => { if (!disposed) setFailed(true) })
    return () => { disposed = true; map?.remove() }
  }, [signature])
  const scale = Math.max(.02, ...pros.map(p => Math.max(Math.abs(point.lat - p.point.lat) * 1.4, Math.abs(point.lng - p.point.lng)))) / zoom
  return <div className="mapbox">
    <div className="mapcanvas" ref={root} style={{ visibility: ready && !failed ? 'visible' : 'hidden' }} />
    {(!ready || failed) && <div className="diagram" onClick={e => {
      if (!pin || e.target !== e.currentTarget) return
      const r = e.currentTarget.getBoundingClientRect()
      pin({ lat: point.lat + (0.5 - (e.clientY - r.top) / r.height) * scale / 0.56, lng: point.lng + ((e.clientX - r.left) / r.width - 0.5) * scale / 0.4, label: 'Dropped pin' })
    }}>
      <span className="caption">Distance view · North ↑ {failed ? '· Map offline' : ''}</span>
      <div className="mapzoom"><button type="button" onClick={() => setZoom(zoom * 1.4)}>+</button><button type="button" onClick={() => setZoom(zoom / 1.4)}>−</button></div>
      <span className="you">You</span>
      {pros.map((p, i) => <button type="button" title={p.name} key={p.id} className="pin absolute" onClick={() => select?.(p)}
        style={{ left: 50 + (p.point.lng - point.lng) / scale * 40 + '%', top: 50 - (p.point.lat - point.lat) / scale * 56 + '%', transform: 'translate(-50%,-50%)' }}>{i + 1}</button>)}
    </div>}
  </div>
}

export function LocationPicker({ current, onPick, close }: { current: Point; onPick: (p: Point) => void; close: () => void }) {
  const [input, setInput] = useState('')
  const [options, setOptions] = useState<Point[]>([])
  const [p, set] = useState(current)
  const [msg, setMsg] = useState('')
  const [pending, wait] = useState(false)
  async function search() {
    if (!input.trim() || pending) return
    const local = areas.filter(a => a.label.toLowerCase().includes(input.trim().toLowerCase()))
    if (local.length) { setOptions(local); set(local[0]); setMsg(''); return }
    wait(true); setMsg(''); setOptions([])
    try {
      const path = portable ? 'https://nominatim.openstreetmap.org/search?format=json&limit=4&q=' : '/api/geocode?q='
      const resp = await fetch(path + encodeURIComponent(input.trim()), { signal: AbortSignal.timeout(8000) })
      if (!resp.ok) throw Error()
      const found = await resp.json()
      const matches = portable ? found.map((v: any) => ({ label: v.display_name.slice(0, 180), lat: +v.lat, lng: +v.lon })) : found
      setOptions(matches)
      if (matches.length) set(matches[0])
      else setMsg('No results. Select an area or place a pin.')
    } catch { setMsg('Address search unavailable. Select an area or drop a pin.') }
    finally { setTimeout(() => wait(false), 1100) }
  }
  function gps() {
    if (!navigator.geolocation) { setMsg('Location unavailable. Choose an area.'); return }
    setMsg('Waiting for your location…')
    navigator.geolocation.getCurrentPosition(pos => {
      set({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'Current location' }); setMsg('')
    }, () => setMsg('Location unavailable. Enter an address instead.'), { timeout: 9000 })
  }
  return <div className="overlay"><section role="dialog" aria-modal="true" aria-label="Choose location" className="dialog">
    <div className="split"><h2>Choose location</h2><button type="button" onClick={close} aria-label="Close"><X /></button></div>
    <div className="flex gap-2 my-3"><input aria-label="Address" placeholder="Street, area or city" value={input} onChange={e => setInput(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); search() } }} /><button type="button" aria-label="Find address" disabled={pending} onClick={search} className="btn navy"><Search size={18} /></button></div>
    <small>Address search uses OpenStreetMap. Use a public landmark or pin for privacy.</small>
    <button type="button" className="line my-3" onClick={gps}><LocateFixed size={17} /> Use my location</button>
    <select aria-label="Sarajevo area" value={areas.find(a => a.label === p.label)?.label || ''} onChange={e => set(areas.find(a => a.label === e.target.value)!)}>
      <option disabled value="">Quick pick in Sarajevo</option>{areas.map(a => <option key={a.label}>{a.label}</option>)}
    </select>
    {options.map(o => <button type="button" key={o.label} className="text-left block my-2 underline" onClick={() => set(o)}>{o.label}</button>)}
    {msg && <p role="status">{msg}</p>}
    <div className="my-3"><MapView point={p} pros={[]} pin={set} /></div>
    <p className="mb-3 text-sm">{p.label} · {p.lat.toFixed(4)}, {p.lng.toFixed(4)} · Tap map to adjust</p>
    <button className="btn orange w-full" type="button" onClick={() => { onPick(p); close() }}><MapPin size={18} />Use this location</button>
  </section></div>
}
