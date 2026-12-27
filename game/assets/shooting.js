import { model } from '../engine/graphics.js'
import { quality } from '../engine/quality.js'
import { game } from '../engine/state.js'

const { sin, cos, min, max, hypot, atan2, PI } = Math
const brass = model(b => {
  b.hull(0,0,0,[[-.023,0,0],[-.023,.007,.007],[.01,.007,.007],[.018,.005,.005],[.018,0,0]],
    [0xaf702c,0xffc458,0xe6a13b,0x53301d],6)
  b(0,-.02,0,.016,.004,.016,0xffdf80)
})
const flashes = Array.from({length:4},(_,j) => model(b => {
  const n = 5 + j%2
  for (let i=0;i<n;i++) {
    const a = i*2*PI/n + j*.86
    const r = .105 + .048*sin(i*8+j*2)
    const x = cos(a)*r, y = sin(a)*r
    b.hull(0,0,0,[[0,0,0],[y*.42,.033,.07,x*.42,.065],[y,0,0,x,.12+.06*cos(i+j)]],
      [0xffbf27,0xff7614],4,true)
  }
  b(0,0,.088,.075,.07,.29,0xffef86,1)
  b(0,0,.06,.105,.09,.15,0xfffbe0,1)
}))
const streak = model(b => {
  b.hull(0,0,0,[[-1,0,0],[-.33,1,1],[-.085,1.1,1.1],[0,0,0]],
    [0xf47c21,0xffcf54,0xfffbd3],4,true)
})

// The tip stays at the simulated bullet. Only the tail converges from the barrel.
export function tracer(draw,b) {
  const d = hypot(b.x-game.p.x,b.z-game.p.z)
  if (d < .8 || draw.inView && !draw.inView(b.x,b.y,b.z,3)) return
  const f = min(.031, (d-.55)/max(1,hypot(b.vx,b.vy,b.vz)))
  const offset = max(0,1-d/16)*.16
  const x = b.vx*f-offset*cos(b.angle || 0), y = b.vy*f+offset, z = b.vz*f+offset*sin(b.angle || 0)
  draw(streak,b.x,b.y,b.z,atan2(x,z),min(.047,.014+d*.001),false,-atan2(hypot(x,z),y),hypot(x,y,z))
}

export function chip(draw,q) {
  const {x,y,z,vx,vy,vz,life} = q
  draw(streak,x,y,z,atan2(vx,vz),.015,false,-atan2(hypot(vx,vz),vy),min(.23,life*1.3))
}

// One recoil pulse per local shot. Casings never enter the network or physics scene.
export function shotPulse() {
  if (game.p === game.friend) return
  game.shotPhase = ((game.shotPhase || 0)+1)%4
  if (quality.level === 'low') return
  const shells = game.shells ??= []
  if (shells.length >= 5) shells.shift()
  shells.push({time:game.elapsed,phase:game.shotPhase,slot:game.slot})
}

const weight = [1.13,.78,1.48,.73]
function ease(t, a, b) {
  const x = min(1,max(0,(t-a)/(b-a)))
  return x*x*(3-2*x)
}

// Normalized animation clock follows the actual magazine timer, including perks.
export function reloadAK(draw, parts, t, x, y, z, yaw, tilt) {
  const raise = ease(t,0,.23) - ease(t,.78,1)
  const reach = ease(t,.09,.29) - ease(t,.72,.92)
  const pull = ease(t,.29,.48) - ease(t,.51,.72)
  const seat = sin(PI*ease(t,.69,.79))
  x += .047*raise
  y += .206*raise + .019*seat
  z += .105*raise
  yaw -= .63*raise
  tilt += .16*raise
  const place = (mesh,dx,dy,dz) => {
    const forward = dz*cos(tilt)-dy*sin(tilt)
    draw(mesh,x+dx*cos(yaw)+forward*sin(yaw),y+dy*cos(tilt)+dz*sin(tilt),
      z-dx*sin(yaw)+forward*cos(yaw),yaw,1,true,tilt)
  }
  place(parts.body,0,0,0)
  // Swap below the viewport. Both the glove and the magazine follow the same path.
  const dx = -.16*pull, dy = -.62*pull, dz = .05*pull
  place(parts.mag,dx,dy,dz)
  place(parts.arm,dx-.024*reach,dy-.121*reach,dz-.204*reach)
}

export function drawGun(draw,weapon,dip,reloadTime = null) {
  const slot = game.slot, kick = game.kick, phase = game.shotPhase || 0
  const recoil = weight[slot]*kick*kick
  const gx = min(.251,.21*innerWidth/innerHeight)+sin(game.bob)*.012
  const gy = (weapon.triangles ? -.249 : -.285)+Math.abs(cos(game.bob))*.012-dip
  const gz = (weapon.triangles ? .66 : .61)-recoil*.074
  const rot = -.16 + (phase%2 ? .014 : -.009)*recoil
  const tilt = .08 + recoil*.056 - dip*.68
  if (reloadTime != null) return reloadAK(draw,weapon.reload,reloadTime,gx,gy,gz,rot,tilt)
  draw(weapon,gx,gy,gz,rot,1,true,tilt)
  if (kick > .55) {
    const len = slot < 2 ? .94 : .37
    const size = (.38 + (kick-.55)*1.35)*min(1.15,weight[slot])
    draw(flashes[phase],gx+sin(rot)*len*cos(tilt),gy+sin(tilt)*len+.024,
      gz+cos(rot)*len*cos(tilt),rot,size,true,tilt)
  }
  if (quality.level === 'low') return
  for (const shell of game.shells || []) {
    const t = game.elapsed-shell.time
    if (t < 0 || t > .32) continue
    const n = shell.phase
    draw(brass,gx+.09+t*(1.6+n*.14),gy+.08+t*(2.2+n*.1)-8*t*t,
      .7-t*.5,n+t*26,shell.slot<2 ? 1 : .74,true,t*33)
  }
}
