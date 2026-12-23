import { build, transform } from 'esbuild'
import { readFileSync, readdirSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const read = name => readFileSync(name, 'utf8')
const b64 = name => readFileSync('public/' + name).toString('base64')
const dest = 'work/portable'
mkdirSync(dest, { recursive: true })

// Render the same menu and HUD as the web app, without shipping React.
const page = await transform(read('app/page.tsx'), { loader:'tsx', jsx:'automatic', format:'cjs' })
const pageModule = { exports:{} }
new Function('module','require', page.code)(pageModule, createRequire(import.meta.url))
const body = renderToStaticMarkup(createElement(pageModule.exports.default))
  .replaceAll('/logo.svg', 'data:image/svg+xml;base64,' + b64('logo.svg'))
const css = read('app/globals.css').replace(/url\(\/([^)]*)\)/g, (_,file) =>
  'url(data:' + (file.endsWith('.woff2') ? 'font/woff2' : 'image/png') + ';base64,' + b64(file) + ')')
const models = Object.fromEntries(readdirSync('public/models').filter(n => n.endsWith('.glb')).sort()
  .map(n => ['/models/' + n, b64('models/' + n)]))
const result = await build({
  entryPoints:['scripts/portable/client.mjs'], bundle:true, write:false,
  inject:['./scripts/portable/resources.mjs'], format:'iife', target:'es2020', minify:true,
  plugins:[{
    name:'offline-copy',
    setup(ctx) {
      ctx.onLoad({filter:/leaderboard\.js$/}, ({path}) => ({
        contents: read(path).replace('Ночной сезон · Лучший одиночный результат каждого ника.',
          'Местный топ · Лучший одиночный результат каждого ника.'),
      }))
      ctx.onLoad({filter:/multiplayer[\\/]link\.js$/}, ({path}) => ({
        contents:read(path).replace("[{ urls: 'stun:stun.cloudflare.com:3478' }]", '[]'),
      }))
    },
  }],
})
const html = `<!doctype html><html lang="ru" data-lan="0"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#101225"><title>Voxel Rush | Ночной город</title>
<link rel="icon" href="data:image/svg+xml;base64,${b64('favicon.svg')}">
<style>${css}</style></head><body>${body}
<script id="models" type="application/json">${JSON.stringify(models)}</script>
<script>${result.outputFiles[0].text}</script>
<!-- ${read('public/font-license.txt').replaceAll('--','- -')} -->
</body></html>`
writeFileSync(dest + '/Voxel-Rush.html', html)
console.log('Portable game:', Buffer.byteLength(html), 'bytes,', Object.keys(models).length,'models')

const lan = dest + '/LAN'
mkdirSync(lan, {recursive:true})
copyFileSync(dest+'/Voxel-Rush.html',lan+'/Voxel-Rush.html')
await build({
  entryPoints:['scripts/portable/lan.mjs'], platform:'node', format:'esm', bundle:true,
  outfile:lan+'/server.mjs', target:'node22', loader:{'.sql':'text'},
  alias:{'cloudflare:workers':'./scripts/portable/database.mjs'},
})
for (const name of ['START.cmd','README.txt']) {
  writeFileSync(lan+'/'+name,read('scripts/portable/'+name).replace(/\r?\n/g,'\r\n'))
}
