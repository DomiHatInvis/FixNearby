import express from 'express'
import { resolve } from 'node:path'
import { api } from './api.js'
import { demo } from './store.js'

const app = express()
app.disable('x-powered-by')
app.use('/api', api)
if (process.argv.includes('--dev')) {
  const { createServer } = await import('vite')
  const vite = await createServer({ server: { middlewareMode: true } })
  app.use(vite.middlewares)
} else {
  app.use(express.static('dist'))
  app.get('/{*path}', (req, res) => res.sendFile(resolve('dist/index.html')))
}
const port = Number(process.env.PORT || 3080)
app.listen(port, '127.0.0.1', () => {
  console.log('FixNearby — ' + (demo ? 'Local demo' : 'Supabase') + ' — http://127.0.0.1:' + port)
  if (process.argv.includes('--open') && process.platform === 'win32') {
    import('node:child_process').then(({ spawn }) => spawn('explorer.exe', ['http://127.0.0.1:' + port], { windowsHide: true }).on('error', () => { }))
  }
})
