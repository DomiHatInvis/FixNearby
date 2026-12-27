import { build } from 'esbuild'
import { mkdirSync, cpSync, readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
mkdirSync('Demo', { recursive: true })
await build({
  entryPoints: ['server/start.js'], outfile: 'Demo/run.mjs', platform: 'node', format: 'esm',
  bundle: true, external: ['vite'], target: 'node24',
  banner: { js: "import {createRequire} from 'node:module'; const require=createRequire(import.meta.url);" }
})
cpSync('dist', 'Demo/dist', { recursive: true })
let notes = 'FixNearby classroom build. Demo images and identities are fictional.\n'
function licenses(path) {
  if (!existsSync(path)) return
  for (const d of readdirSync(path, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith('.')) continue
    const folder = path + '/' + d.name
    if (d.name.startsWith('@')) { licenses(folder); continue }
    const file = readdirSync(folder).find(f => /^licen[cs]e(\.md|\.txt)?$/i.test(f))
    if (file) notes += '\n' + folder + '\n' + readFileSync(folder + '/' + file, 'utf8') + '\n'
    licenses(folder + '/node_modules')
  }
}
licenses('node_modules')
writeFileSync('Demo/NOTICE.txt', notes)
