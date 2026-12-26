import { drawOrbital } from './orbital.js'
import { model } from '../engine/graphics.js'
import { quality } from '../engine/quality.js'
import { game } from '../engine/state.js'
import { clear } from '../maps/city.js'
import { shadow } from './models.js'

const { sin,cos,PI,min,max,sqrt,atan2,hypot } = Math
const core = model(b => {
  b.gem(0,0,0,.73,.78,.73,[0xff6617,0xffc336,0xfff6b1,0xffad2c],7,true)
  for (let i=0;i<7;i++) {
    const a = i*2.4, r = .37+.13*sin(i*4)
    b.gem(.58*sin(a),.14+.42*cos(i*3),.58*cos(a),r,r*1.24,r,
      [0xb32d18,0xff7422,0xffc435,0xfff19e],5,true)
  }
  for (let i=0;i<9;i++) {
    const a = i*2.4, x = sin(a), z = cos(a)
    b.hull(0,0,0,[[0,.22,.22],[.28,.32,.32,x*.64,z*.64],
      [.68+.67*cos(3*a),0,0,x*1.59,z*1.59]],[0xffda5e,0xff5312],4,true)
  }
})
const ember = model(b => b.hull(0,0,0,[[-1,0,0],[-.15,1,1],[0,0,0]],
  [0xff7425,0xffe684],4,true))
const smoke = model(b => b.gem(0,0,0,1,.88,1,[0x412f30,0x403c45,0x565361,0x76717a],5))
const shard = model(b => {
  b(0,0,0,.07,.07,.21,0x44404b)
  b(0,0,.07,.055,.055,.12,0xffaa32,1)
})
const ripple = model(b => b.hull(0,0,0,[[0,1,1],[.025,.967,.967]],0xffb453,40,true))

function detonation(draw,e,t,detail,d) {
  const {x,y,z,value:radius} = e
  const grenade = e.kind === 4
  const size = min(1.18,radius*.21,d*.32)
  const p = min(1,t/.25)
  if (p < 1) {
    const f = (.3+.88*sin(PI*sqrt(p)))*(1-.5*p)
    draw(core,x,y+.36*size,z,e.id+p,size*f)
    if (detail) draw.fireHalo?.(x,y+.38,z,size*2.6,'#ff8424',.93*(1-p),clear)
  }
  // Grenades use spherical distance to the centre of an ordinary target.
  const reach = grenade ? sqrt(max(0,radius**2-(y-1)**2)) : radius
  if (t < .22 && reach) draw(ripple,x,.095,z,0,reach*(1-(1-t/.22)**3),false,0,1)
  for (let i=0;i<4+detail*4;i++) {
    const a = e.id+i*2.4, speed = 2.6+1.35*cos(i*5)
    const h = y+t*(3+2*sin(a))-9*t*t
    if (detail && t < .36) {
      const vy = 3+3*cos(i*3), v = 2*speed
      draw(ember,x+sin(a)*v*t,y+vy*t-5*t*t,z+cos(a)*v*t,a,.025*size,false,
        -atan2(v,vy-10*t),size*min(.6,t*hypot(v,vy))*(1-t/.36))
    }
    if (h > .04 && t < .55)
      draw(shard,x+sin(a)*speed*t,h,z+cos(a)*speed*t,a+t*14,size*(1-t),false,a+t*21)
  }
  if (t < .09 || d < 2) return
  for (let i=0;i<2+detail*2;i++) {
    const a = e.id+i*2.4, u = min(1,(t-.09)/(.53+.11*(i%3)))
    const r = size*(.48+u*.88)
    if (u < 1) draw(smoke,x+sin(a)*r,y+size*(.35+u*(1.1+.39*sin(i))),z+cos(a)*r,
      a+u,size*(.22+.16*cos(i*4))*sin(PI*sqrt(u)))
  }
}

function collapse(draw,e,t,actor) {
  const {x,y,z,value:yaw,kind:type} = e
  const drone = type === 1
  const p = min(1,t/.44)
  const tilt = drone ? t*6 : 1.48*p*p + (t>.44 ? -.12*sin(min(1,(t-.44)/.12)*PI) : 0)
  const shrink = min(1,max(0,(.72-t)/.19))
  const base = drone ? max(.24,y-14*t*t) : y+.25*sin(tilt)
  const u = drone ? yaw+t*8 : yaw
  const c = cos(u), s = sin(u)
  draw(shadow,x,.074,z,u,shrink)
  // Rotate each GLB part around the same ground pivot, retaining joint motion.
  function pose(mesh,px,py,pz,angle=0,k=1,hands=false,pitch=0) {
    if (mesh === shadow) return
    const lateral = (px-x)*c-(pz-z)*s
    const forward = (px-x)*s+(pz-z)*c
    const along = forward*cos(tilt)-(py-y)*sin(tilt)
    const h = (py-y)*cos(tilt)+forward*sin(tilt)
    draw(mesh,x+shrink*(lateral*c+along*s),base+shrink*h,z+shrink*(along*c-lateral*s),
      angle,k*shrink,hands,pitch+tilt)
  }
  actor(pose,{type,x,y,z,state:'recover',phase:0,blink:0,swing:0},u)
}

export function drawImpacts(draw,actor) {
  const list = game.impacts
  if (!list?.length) return
  while (list.length && game.elapsed-list[0].time >= .85) list.shift()
  const tier = quality.level === 'high' ? 2 : quality.level === 'medium' ? 1 : 0
  let bodies = 2+tier*2, blasts = 3+tier*2
  for (let i=list.length-1;i>=0;i--) {
    const e = list[i], t = max(0,game.elapsed-e.time)
    const d = Math.hypot(game.p.x-e.x,game.p.z-e.z)
    if (e.kind === 5) {
      if (t < .85 && (!draw.inView || draw.inView(e.x,3,e.z,7)))
        drawOrbital(draw,e,t,d>24 ? 0 : tier,d)
      continue
    }
    if (d>42 || (draw.inView && !draw.inView(e.x,e.y+1,e.z,e.kind<3 ? 2.5 : e.value))) continue
    if (e.kind < 3) {
      if (t < .72 && d<26 && bodies-- > 0) collapse(draw,e,t,actor)
    } else if (blasts-- > 0) detonation(draw,e,t,d>19 ? 0 : tier,d)
  }
}
