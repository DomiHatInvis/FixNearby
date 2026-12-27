import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const read = path => readFileSync('preview/' + path, 'utf8')
const files = readdirSync('preview/assets')
const css = read('assets/' + files.find(f => f.endsWith('.css')))
const js = read('assets/' + files.find(f => f.endsWith('.js')))
const images = {}
for (const f of readdirSync('preview/images')) {
  images[f.split('.')[0]] = 'data:image/webp;base64,' + readFileSync('preview/images/' + f).toString('base64')
}
const source = js.replaceAll('</script', '<' + String.fromCharCode(92) + '/script')
const html = read('index.html')
  .replace(/<link rel="stylesheet"[^>]+>/, () => '<style>' + css + '</style>')
  .replace(/<script type="module"[^>]+><\/script>/, () => '<script>window.fixImages=' + JSON.stringify(images) + '</script><script type="module">' + source + '</script>')
if (html.includes('src="/assets/') || !html.includes('window.fixImages')) throw Error('Check generated HTML')
writeFileSync('../FixNearby.html', html)
console.log('Standalone demo written to ../FixNearby.html')
