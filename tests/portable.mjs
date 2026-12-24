import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createClient } from './client.mjs'

const file = readFileSync('work/portable/Voxel-Rush.html', 'utf8')
assert(!file.includes('src="/') && !file.includes('url(/'))
for (const name of readdirSync('public/models').filter(n => n.endsWith('.glb'))) {
  assert(file.includes(readFileSync('public/models/' + name).toString('base64')), name)
}
const { document } = await createClient()
const noop = () => {}
let frame, image
const db = new Map()
const root = document.getElementById('screen')
root.replaceChildren = noop
document.getElementById('models').textContent = file.match(/type="application\/json">([^<]+)</)[1]
document.documentElement = {dataset:{}}
const ctx = {
  createImageData:(width,height) => ({data:new Uint8ClampedArray(width*height*4)}),
  putImageData:img => { image = img.data },
  createRadialGradient:() => ({addColorStop:noop}),
}
const pen = new Proxy(ctx,{ get:(o,k) => o[k] ?? noop })
document.createElement = () => ({style:{},getContext:type=>type==='webgl'?null:pen})
const errors = []
runInNewContext(file.match(/<script>([\s\S]*?)<\/script>/)[1], {
  document, innerWidth:1024, innerHeight:576, performance, window:{addEventListener:noop},
  Response, atob, TextDecoder, AbortSignal, URLSearchParams, location:{search:'',protocol:'file:'},
  localStorage:{getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)},
  requestAnimationFrame:f=>{ frame=f }, addEventListener:noop, matchMedia:()=>({matches:false}),
  console:{warn:(...args)=>errors.push(args),error:(...args)=>errors.push(args)},
}, {filename:'Voxel-Rush.html'})
await new Promise(resolve=>setImmediate(resolve))
const el=id=>document.getElementById(id)
el('nick').value='Берко'
el('start').onclick()
frame(performance.now()+16)
assert.match(el('stats').innerHTML,/Волна 1/)
assert(image?.some(byte=>byte>0))
el('pause').onclick()
el('resume').onclick()
frame(performance.now()+32)
assert.deepEqual(errors,[])
console.log('Portable HTML: all embedded GLBs, offline first wave, renderer and resume OK')
el('pause').onclick()
el('exit').onclick()
assert.equal(el('share').textContent, 'Полигон')
el('share').onclick()
el('practice').onclick()
frame(performance.now()+16)
el('pause').onclick()
assert.match(el('modal').innerHTML, /Мои примочки · 7/)
assert.match(el('modal').innerHTML, /✓ Автоматизация/)
for (const [button, combo] of [['legend', 'Рой'], ['space', 'Конец света']]) {
  el('exit').onclick()
  el('share').onclick()
  el(button).onclick()
  frame(performance.now()+16)
  el('pause').onclick()
  assert.ok(el('modal').innerHTML.includes('✓ ' + combo))
}
for (const [button, name] of [['court','Король мертвецов'], ['lab','Безумный учёный']]) {
  el('exit').onclick()
  el('share').onclick()
  el(button).onclick()
  frame(performance.now()+16)
  el('pause').onclick()
  assert.ok(el('modal').innerHTML.includes(name))
}
el('exit').onclick()
el('start').onclick()
el('pause').onclick()
assert.match(el('modal').innerHTML, /Мои примочки · 0/)
assert.deepEqual(errors,[])
console.log('Offline practice helpers, first frame, combo UI and clean solo restart OK')
