import { game } from '../engine/state.js'
import { step } from './operator.js'

const { min, max, sin, cos, hypot, exp } = Math
const limit = (x,b) => min(b,max(-b,x))
const ready = () => game.mode === 'play' && !game.intro && game.slot<2 &&
  !game.p.down && game.p.hp>0 && !game.trigger && !game.queued && !game.reloading &&
  game.throwWait<=0 && !game.weaponDelay && !game.kick

export function inspect() {
  if (!ready()) return false
  game.inspectStart = game.inspectStart == null ? game.elapsed : null
  return true
}

// Cosmetic only. No input, camera, inventory or projectile changes.
export function handling() {
  const {p,elapsed:time,slot}=game
  const m = game.handMotion ??= {
    time,yaw:p.yaw,pitch:p.pitch,x:p.x,z:p.z,y:p.y,speed:0,dx:0,dy:0,land:0,
  }
  const dt = min(.12,max(0,time-m.time))
  if (dt>0) {
    const decay=exp(-dt*12)
    const smooth=(1-decay)/(dt*12)
    m.dx=limit(m.dx*decay+limit(p.yaw-m.yaw,.24)*smooth,.16)
    m.dy=limit(m.dy*decay+limit(p.pitch-m.pitch,.24)*smooth,.14)
    const speed=p.y>.02 ? 0 : min(1.35,hypot(p.x-m.x,p.z-m.z)/(5.7*dt))
    m.speed+=(speed-m.speed)*(1-decay)
    m.land=m.y>.01 && p.y<=.01 ? 1 : max(0,m.land-5*dt)
    Object.assign(m,{time,yaw:p.yaw,pitch:p.pitch,x:p.x,z:p.z,y:p.y})
  }
  if (!ready() || time-game.inspectStart>=2.55) game.inspectStart=null
  const t=game.inspectStart==null ? 0 : time-game.inspectStart
  const look=step(t,0,.45)-step(t,2.05,2.55)
  const turn=step(t,.48,1.24)-step(t,1.52,2.17)
  // The slot has already changed for simulation. Draw the outgoing rifle first.
  const swap=slot<2 ? min(1,max(0,game.weaponDelay/.2)) : 0
  const drop=step(1-Math.abs(2*swap-1),0,1)
  const visible=swap>.5 ? 1-slot : slot
  // Interrupt a throw pose once, never re-enter it between successive shots.
  if (game.throwWait<=0 || game.throwWait>m.throwWait) m.interrupted=false
  m.throwWait=game.throwWait
  if (game.kick || game.weaponDelay || game.reloading || slot>=2) m.interrupted=true
  const throwing=game.throwWait>0 && !m.interrupted
  const swing=game.bob*.91
  const walk=m.speed
  const articulated=visible<2
  const weight=visible===1 ? .78 : 1
  return {
    visible,look,turn,drop,throwing,
    x:articulated ? weight*(.017*walk*sin(swing)-.22*m.dx) : sin(game.bob)*.012,
    y:articulated ? weight*(.005*sin(time*2.7)-.012*walk*cos(2*swing)-.16*m.dy-.023*sin(m.land*Math.PI)) : Math.abs(cos(game.bob))*.012,
    yaw:articulated ? weight*(-.24*m.dx+.009*walk*sin(swing)) : 0,
    tilt:articulated ? weight*(-.21*m.dy+.004*sin(time*2.7)) : 0,
  }
}

export function heatPulse() {
  game.inspectStart=null
  if (game.slot>=2) return
  const heat=game.slot===1 ? 'frostHeat' : 'barrelHeat'
  const last=game.slot===1 ? 'frostShot' : 'hotShot'
  const age=game.elapsed-(game[last] ?? -10)
  game[heat]=min(12,1+max(0,(game[heat] || 0)-age*3))
  game[last]=game.elapsed
}
