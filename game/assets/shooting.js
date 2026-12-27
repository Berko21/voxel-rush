import { handling, heatPulse } from './handling.js'
import { grenade } from './models.js'
import { aim, at, compose, drawPose, frame, mix, point, pose, rotation } from '../engine/rig.js'
import { step } from './operator.js'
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
  heatPulse()
  game.shotPhase = ((game.shotPhase || 0)+1)%4
  if (quality.level === 'low') return
  const shells = game.shells ??= []
  if (shells.length >= 5) shells.shift()
  shells.push({time:game.elapsed,phase:game.shotPhase,slot:game.slot})
}

const weight = [1.13,.78,1.48,.73]
// Bound to the magazine timer. The bolt and trigger can also cycle outside reload.
export function akPose(rig,t,kick=0) { return handPose(rig,t,kick,false) }

function handPose(rig,t,kick,frost) {
  const lift=step(t,0,.21)-step(t,.8,1)
  const reach=step(t,.08,.29)-step(t,.73,.94)
  const pull=step(t,.3,.48)-step(t,.52,.72)
  const rock=step(t,.28,.4)-step(t,.59,.73)
  const seat=sin(PI*step(t,.69,.79))
  const open=sin(PI*reach)
  const ch={
    Receiver:[0,0,-.11*lift],
    Mag:[-.22*rock,0,.1*rock,-.155*pull,-.62*pull+.014*seat,.04*pull],
    Palm:[-.19*rock,.1*open,.13*open,-.026*reach-.155*pull,
      -.12*reach-.62*pull+.014*seat,.04*pull-.205*reach],
    Thumb:[.14*open,-.4*open,.17*open],
    ThumbTip:[.3*open,-.08*open,0],
    Bolt:[0,0,0,0,0,-.106*sin(PI*kick)],
    Index:[.23*kick,0,.12*kick],
  }
  for (let i=0;i<4;i++) ch['Finger'+i]=[0,(i-1.5)*.075*open,-open*(.54+i*.055)]
  if (frost) {
    // Frost has a straighter, springy cassette motion and a soft return beat.
    // Keep its grasp and cassette on the same path while they travel together.
    const slide=step(t,.29,.48)-step(t,.54,.71)
    const settle=sin(PI*step(t,.68,.79))
    const shift=[-.085*slide,-.54*slide+.032*settle,.026*slide]
    ch.Receiver=[0,0,-.075*lift]
    ch.Mag=[-.045*slide,0,.025*slide,...shift]
    ch.Palm=[-.06*slide,.13*open,.1*open,-.035*reach+shift[0],
      -.116*reach+shift[1],-.215*reach+shift[2]]
    ch.Bolt=[0,0,0,0,0,-.048*sin(PI*kick)]
  }
  const m=pose(rig,ch),p=rig.pivots
  // Keep the cuff attached to the wrist while the elbow stays below the camera.
  const wrist=point(m.Palm,p.Palm)
  m.Sleeve=aim(p.Palm,p.Sleeve,wrist,point(m.Receiver,p.Sleeve))
  return m
}

export function reloadAK(draw,parts,t,x,y,z,yaw,tilt,kick=0) {
  return reloadRifle(draw,parts,t,x,y,z,yaw,tilt,kick,false)
}
export function reloadRifle(draw,parts,t,x,y,z,yaw,tilt,kick=0,frost=false) {
  const raise=step(t,0,.23)-step(t,.78,1)
  const seat=sin(PI*step(t,.69,.79))
  const root=frost ? frame(x+.031*raise,y+.177*raise+.025*seat,z+.089*raise,
    yaw-.52*raise,tilt+.13*raise) : frame(x+.047*raise,y+.206*raise+.019*seat,z+.105*raise,
    yaw-.63*raise,tilt+.16*raise)
  drawPose(draw,parts,handPose(parts.rig,t,kick,frost),root,true)
}

// Swing the support hand forward independently of the lowered rifle.
function throwRifle(draw,parts,t,x,y,z,yaw,tilt) {
  const off=step(t,0,.16)-step(t,.64,1)
  const thrust=step(t,.04,.28)-step(t,.38,.78)
  const root=frame(x+.16*off,y-.19*off,z,yaw+.17*off,tilt-.35*off)
  const p=parts.rig.pivots
  const open=step(t,.12,.24)-step(t,.58,.86)
  const hand=mix(point(root,p.Palm),[-.285+.15*thrust,-.235+.27*thrust,.56+.38*thrust],off)
  const palm=at(rotation(.32*thrust,.1,-.36*off),p.Palm,hand)
  const sleeve=aim(p.Palm,p.Sleeve,hand,point(root,p.Sleeve))
  const held=point(palm,[-.017,-.042,.38])
  for (const [name,bone] of parts.rig.bindings) {
    let mat
    if (bone==='Sleeve') mat=sleeve
    else if (bone==='Palm' || bone==='Thumb') mat=palm
    else if (bone==='ThumbTip')
      mat=compose(palm,at(rotation(.3*open,-.08*open),p.ThumbTip,p.ThumbTip))
    else if (bone.startsWith('Finger'))
      mat=compose(palm,at(rotation(0,.12*open,-open*.9),p[bone],p[bone]))
    else mat=root
    draw(parts[name],mat[9],mat[10],mat[11],0,1,true,0,1,mat)
  }
  if (t<.2) draw(grenade,...held,.4,.31,true,.25)
}

export function drawGun(draw,weapon,dip,reloadTime,motion=handling()) {
  const {visible:slot,look,turn,drop}=motion
  const kick = game.weaponDelay>0 ? 0 : game.kick, phase = game.shotPhase || 0
  const recoil = weight[slot]*kick*kick
  const gx = min(.251,.21*innerWidth/innerHeight)+motion.x+.064*drop
  const gy = (weapon.triangles ? -.238 : -.274)+motion.y-dip-.72*drop
  const gz = (weapon.triangles ? .66 : .61)-recoil*.074
  const rot = -.16 + motion.yaw + (phase%2 ? .014 : -.009)*recoil+.2*drop
  const tilt = .08 + motion.tilt + recoil*.056 - dip*.68-.4*drop
  if (look>0 && weapon.reload) {
    const m=at(rotation(tilt+look*(.09-.21*turn),rot-look*(.94+.22*turn),look*(.11-.44*turn)),
      [0,0,.19],mix(point(frame(gx,gy,gz,rot,tilt),[0,0,.19]),
        [.06+.065*turn,-.057+.016*turn,.84+.04*turn],look))
    // Grip follows the rifle, elbows stay below the near edge of the view.
    const rig=weapon.reload.rig
    for (const [name] of rig.bindings) {
      let part=m
      if (name==='Sleeve' || name==='RearCuff') {
        const left=name==='Sleeve'
        const wrist=left ? rig.pivots.Palm : rig.pivots.Trigger
        const elbow=left ? rig.pivots.Sleeve : [.33,-.345,-.48]
        const target=mix(point(m,elbow),[left ? -.48 : .58,-.76,.16],look)
        part=aim(wrist,elbow,point(m,wrist),target)
      }
      draw(weapon.reload[name],part[9],part[10],part[11],0,1,true,0,1,part)
    }
    return
  }
  if (weapon.reload && motion.throwing)
    return throwRifle(draw,weapon.reload,max(0,1-game.throwWait/.65),gx,gy,gz,rot,tilt)
  if (reloadTime != null && weapon.reload) return reloadRifle(draw,weapon.reload,reloadTime,gx,gy,gz,rot,tilt,0,slot===1)
  if (weapon.reload && kick>0) reloadRifle(draw,weapon.reload,0,gx,gy,gz,rot,tilt,kick,slot===1)
  else draw(weapon,gx,gy,gz,rot,1,true,tilt)
  const heat=slot===1 ? game.frostHeat : game.barrelHeat
  if (slot<2 && !drop && heat>=4 && quality.level!=='low' && draw.wisp) {
    const age=game.elapsed-(slot===1 ? game.frostShot : game.hotShot)
    const opacity=(1-step(age,.17,.92))*min(1,heat/8)
    if (opacity>0) {
      const muzzle=point(frame(gx,gy,gz,rot,tilt),[0,.018,.94])
      draw.wisp(...muzzle,game.elapsed,opacity)
    }
  }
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
