import { clear } from '../maps/city.js'
import { model } from '../engine/graphics.js'
import { warningArc, rock, glow, shadow } from './models.js'
import { bomber, bombRadius, fuseTime, safeRadius, meteorRadius, warningTime } from '../balance/events.js'
import { flames } from './fire.js'

const rim = warningArc(false, 0xff8219)
const crater = model(b => {
  b.hull(0,0,0,[[.065,1,1],[.17,.92,.92],[.08,.77,.77],[.074,0,0]],
    [0x251a20,0x542624,0x451b12],18)
})
const impactRing = warningArc(false, 0xff242e)
const crate = model(b => {
  b(0,.44,0,1.28,.86,.96,0x425248)
  b(0,.9,0,1.34,.13,1.02,0x7e906e)
  for (const s of [-1,1]) {
    b(s*.43,.5,0,.12,1,1.05,0x202f39)
    b(0,.46,s*.50,.58,.1,.05,0x6fffd2,1)
    b(0,.46,s*.50,.1,.52,.05,0x6fffd2,1)
  }
})
const canopy = model(b => {
  b.hull(0,0,0,[[2.7,1.5,1.5],[3.2,1.16,1.16],[3.45,.42,.42],[3.5,0,0]],0x66e4bf,12)
  for (const a of [-1,1]) for(const c of [-1,1]) b(a*.54,1.75,c*.41,.035,2,.035,0xe1fff6)
})
export function drawCrate(draw,o) {
  const y = (o.fall || 0) * 5
  draw(shadow,o.x,.08,o.z,0,1.4)
  draw(crate,o.x,y,o.z,.3)
  if (y>0) draw(canopy,o.x,y,o.z,.3)
  else draw(glow,o.x,1.4,o.z,.3,1.7)
}
export function drawMeteor(draw,m) {
  if (m.left <= 0) {
    draw(crater,m.x,0,m.z,0,meteorRadius,false,0,1)
    draw(rim,m.x,.12,m.z,0,meteorRadius,false,0,1)
    flames(draw,m,meteorRadius)
    return
  }
  const t = m.left / warningTime
  const y = 1 + 17*t
  draw(impactRing,m.x,0,m.z,0,meteorRadius,false,0,1)
  draw(impactRing,m.x,.01,m.z,0,meteorRadius*(1-t),false,0,1)
  draw(rock,m.x,y,m.z,8*t,1.15)
}

const border = model(b => {
  b.hull(0,0,0,[[.1,.99,.99],[.1,1,1],[.18,1,1],[.18,.99,.99]],0xbfff46,96,true)
  for (let i=0;i<64;i++) {
    const a = i*Math.PI/32
    b(Math.sin(a),.65,Math.cos(a),.005,1,.005,0x9cfa38,1)
  }
})
const eyes = model(b => {
  for (const s of [-1,1]) b(.093*s,0,0,.114,.047,.06,0xff4928,1)
})
const beacon = model(b => b.gem(0,0,0,.19,.36,.19,0xffdb35,6,true))
const paint = { jackpot: new WeakMap(), kamikaze: new WeakMap() }
function colored(mesh,event) {
  const cache = paint[event]
  if (cache.has(mesh)) return cache.get(mesh)
  const data = (mesh.triangles || mesh).slice()
  for (let i=3;i<data.length;i+=6) {
    const light = Math.min(255,65+.64*data[i]+.72*data[i+1]+.36*data[i+2])
    data[i] = light
    data[i+1] = light*(event === 'jackpot' ? .74 : .1)
    data[i+2] = light*.06
  }
  const result = mesh.triangles ? {triangles:data} : data
  cache.set(mesh,result)
  return result
}
export function drawBorder(draw,zone,time) {
  draw(border,zone.x,0,zone.z,0,safeRadius(zone,time),false,0,1)
}
export function eventActor(draw,actor,e,yaw,event,time) {
  if (event === 'blackout') {
    const h = e.type === 1 ? 0 : 1.74
    const x = e.x+.42*Math.sin(yaw), z = e.z+.42*Math.cos(yaw)
    draw(eyes,x,e.y+h,z,yaw)
    draw.fireHalo?.(x,e.y+h,z,.42,'#ff5421',.74,clear)
  }
  const gold = event === 'jackpot' && e.id === 1
  const red = event === 'kamikaze' && bomber(e.id)
  if (!gold && !red) return actor(draw,e,yaw)
  if (gold) draw(beacon,e.x,2.55+.1*Math.sin(time*5),e.z,time*3)
  if (e.state === 'fuse') {
    draw(impactRing,e.x,0,e.z,0,bombRadius,false,0,1)
    draw(rim,e.x,.02,e.z,0,bombRadius*Math.max(.01,e.time/fuseTime),false,0,1)
  }
  const tint = (mesh,...args) => draw(mesh === shadow ? mesh : colored(mesh,event),...args)
  tint.inView = draw.inView
  actor(tint,e,gold ? yaw+Math.PI : yaw)
}
