import { model } from '../engine/graphics.js'
import { warningArc, rock, glow, shadow } from './models.js'
import { meteorRadius, warningTime } from '../balance/events.js'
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
