import { drawMarks } from './wall-marks.js'
import { locomotion } from '../assets/operator.js'
import { guest } from '../multiplayer/team.js'
import { drawHero } from '../assets/hero.js'
import { drawImpacts } from '../assets/impacts.js'
import { chip, drawGun, tracer } from '../assets/shooting.js'
import { drawElements } from '../assets/elements.js'
import { drawBorder, eventActor, drawCrate, drawMeteor } from '../assets/events.js'
import { bodyScale } from '../balance/events.js'
import { encounter } from './encounter.js'
import { flames } from '../assets/fire.js'
import { drawSupport } from '../assets/support.js'
import { statusFlags } from '../upgrades/elements.js'
import { loadTime } from '../balance/perks.js'
import { drawNPC } from '../assets/npcs.js'
import { quality } from './quality.js'
import {
  arms,
  blood,
  bots,
  champions,
  circles,
  drops,
  fist,
  glow,
  grenade,
  jet,
  leg,
  line,
  muscle,
  pipe,
  rain,
  rock,
  rotor,
  safeZone,
  sector,
  shadow,
  spark,
  stripe,
  target,
  telegraph,
} from '../assets/models.js'
import { handling } from '../assets/handling.js'
import { viewModel } from '../assets/viewmodel.js'
import { blast, landing, scale, sweep } from '../balance/enemies.js'
import { guns } from '../balance/weapons.js'
import { PI, abs, atan2, clamp, cos, hypot, max, sin } from './math.js'
import { game } from './state.js'
import { city, houses } from '../maps/city.js'
import { eye } from '../multiplayer/rescue.js'
import { drawHud } from '../ui/hud.js'

export function drawActor(draw, e, u) {
  const t = e.type,
    k = scale[t] * bodyScale(game.event, t),
    arm = t === 3 ? 0.881 : t === 4 ? 0.54 : t === 6 ? 0.93 : 0.631
  if (e.state !== 'walk' && e.state !== 'recover') u = e.aim
  if(draw.shadowCaster) draw.shadowCaster(e.x,e.y,e.z,1.76*k,.72*k,u,e.state==='walk'?game.elapsed*9+(e.phase||0):0,t===1)
  else draw(shadow, e.x, 0.07, e.z, u, k)
  if (e.state === 'aim' || e.state === 'jetWarn' || e.state === 'jet') {
    draw(line, e.x, 0, e.z, u, max(0.3, hypot(e.tx - e.x, e.tz - e.z)), false, 0, 1)
    draw(
      telegraph,
      e.x + sin(u) * 1.34 * bodyScale(game.event,t),
      1.15 * bodyScale(game.event,t),
      e.z + cos(u) * 1.34 * bodyScale(game.event,t),
      game.elapsed * 8,
      0.96 + 0.46 * sin(game.elapsed * 25),
    )
  }
  if (e.state === 'swing' && t === 4) draw(sector, e.x, 0, e.z, u, sweep, false, 0, 1)
  if (e.state === 'leap') draw(target, e.tx, 0, e.tz, u, landing, false, 0, 1)
  const lifting = e.state === 'lift'
  const lift = lifting ? clamp((1.35 - e.time) / 0.88, 0, 1) : 0
  const stoneY = 0.5 + 3.49 * lift, stoneZ = 1.54 - 0.38 * lift
  if (lifting) {
    draw(rock, e.x + sin(u) * stoneZ, stoneY, e.z + cos(u) * stoneZ, u)
    draw(target, e.tx, 0, e.tz, u, blast, false, 0, 1)
  }
  if (e.state === 'dashWarn') draw(stripe, e.x, 0, e.z, e.aim, 11.3, false, 0, 1)
  const stone = lifting ? { y: stoneY, z: stoneZ, lift } : null
  if (e.state === 'jump' && e.cycle === 2) draw(safeZone, e.x, 0, e.z, e.aim)
  if (!(game.event === 'echo' && e.id === 2) && drawNPC(draw, e, u, k, game.elapsed, stone)) return
  if (t !== 1) {
    let stride = e.state === 'walk' ? sin(game.elapsed * 10 + e.phase) * 0.16 * k : 0
    for (let f of [-1, 1])
      draw(
        leg,
        e.x + f * (cos(u) * 0.19 * k + sin(u) * stride),
        e.y + max(0, f * stride * 0.36),
        e.z + f * (-sin(u) * 0.19 * k + cos(u) * stride),
        u,
        k,
      )
  } else
    for (let f of [-1, 1])
      draw(rotor, e.x + f * 0.99 * cos(u), e.y + 0.44, e.z - f * 0.99 * sin(u), game.elapsed * 25)
  if (t < 3) {
    draw(bots[t], e.x, e.y + max(0, e.blink), e.z, u, k)
    return
  }
  draw(champions[t - 3], e.x, e.y + max(0, e.blink), e.z, u, k, false, lifting ? -0.34 * (1 - lift) : 0)
  for (let f of [-1, 1]) {
    const punch = f === 1 && e.swing > 0 ? sin((e.swing / 0.31) * PI) : 0
    let ahead = 0.12 + punch * 0.77 + (e.state === 'dash' ? 0.4 : 0)
    const x = e.x + k * (cos(u) * arm * f + sin(u) * ahead),
      z = e.z + k * (-sin(u) * arm * f + cos(u) * ahead)
    let y =
      e.y +
      k * (1.48 + 0.06 * sin(game.elapsed * 7 + f) + (e.state === 'swing' ? 0.27 : 0) + punch * 0.12)
    if (lifting) {
      const shoulderX = e.x + k * cos(u) * arm * f,
        shoulderZ = e.z - k * sin(u) * arm * f
      const handX = e.x + sin(u) * stoneZ + cos(u) * f * 0.84,
        handZ = e.z + cos(u) * stoneZ - sin(u) * f * 0.84
      const dx = handX - shoulderX,
        dz = handZ - shoulderZ,
        dy = stoneY - 2.28
      draw(
        muscle,
        shoulderX,
        2.28,
        shoulderZ,
        atan2(dx, dz),
        1,
        false,
        atan2(dy, hypot(dx, dz)) - PI / 2,
        hypot(dx, dz, dy),
      )
      draw(fist, handX, stoneY - 0.14, handZ, u)
    } else draw(arms[t - 3], x, y, z, u, k)
    if (t === 4 && f === 1) {
      const a = e.state === 'swing' ? 1.1 : e.swing > 0 ? (e.swing / 0.31) * 1.97 - 0.96 : 0.45
      draw(
        pipe,
        x + sin(u) * 0.42,
        y - 0.55,
        z + cos(u) * 0.42,
        u + a,
        1.45,
        false,
        e.state === 'swing' ? 0.69 : e.swing > 0 ? -0.22 : 0.33,
      )
    }
  }
}
export function paint() {
  if (encounter()) return
  const { draw } = game.render
  game.render.begin(
    game.p.x,
    game.p.y + eye(game.p),
    game.p.z,
    game.p.yaw,
    game.p.pitch + game.kick * 0.007 + game.shake * sin(game.elapsed * 80) * 0.044,
    game.event === 'fog' && !game.rest,
    game.event === 'blackout' && !game.rest,
    { time:game.elapsed,moon:game.event==='moon'&&!game.rest,actor:game.p,kick:game.kick,
      partner:game.friend,otherKick:guest()?game.friend?.kick:game.gear?.kick },
  )
  game.render.background((d) => city(d, game.p))
  drawMarks(draw)
  draw.shadowCaster?.(game.p.x,game.p.y,game.p.z,game.p.down ? .5 : 1.74,.63,game.p.yaw,game.bob||0)
  if (quality.level !== 'low' && !houses.some((h) => abs(h.x - game.p.x) < h.w && abs(h.z - game.p.z) < h.d))
    draw(rain, game.p.x, -((game.elapsed * 7) % 3), game.p.z)
  if (game.friend && (game.friend.hp > 0 || game.friend.down)) {
    const v = game.friend
    const gait=locomotion(game.hero,'friend',game.elapsed,v.x,v.y,v.z,v.yaw,v.down)
    if(draw.shadowCaster)draw.shadowCaster(v.x,v.y,v.z,v.down ? .5 : 1.74,.63,v.yaw,gait.speed>.2?gait.phase:0)
    else draw(shadow, v.x, 0.07, v.z)
    const gear = guest() ? v : game.gear
    const slot = gear?.slot
    const reload = slot < 2 && gear.reloading > 0 ?
      max(0,1 - gear.reloading / (guest() ? gear.duration || guns[slot].load : loadTime(v,guns[slot]))) : 0
    drawHero(draw, v.skin, v.x, v.y, v.z, v.yaw, v.down, {
      ...gait,
      pitch:v.pitch, kick:gear?.kick, reload,
      toss:gear?.throwWait>0 ? max(0,1-gear.throwWait/.65) : 0,
      help:game.hero.progress>0 ? 1 : 0,
    })
    if (!v.down) draw(glow, v.x, v.y + 2.21, v.z, game.elapsed * 3, 1.45)
  }
  let copy = 0
  for (const u of game.helpers || []) {
    if (u.kind < 2 || u.kind > 5) continue
    const { x, y, z, yaw } = u
    if (u.kind === 2) {
      if(draw.shadowCaster)draw.shadowCaster(x,y-1.3,z,1.74,.63,yaw,game.elapsed*8)
      else draw(shadow, x, .07, z)
      drawHero(draw, u.skin, x, y - 1.3, z, yaw, false, {
        ...locomotion(game.hero,copy++,game.elapsed,x,y-1.3,z,yaw,false),
        kick:u.flash ? .82 : 0,
      })
    } else {
      drawActor(draw, { x, y: u.kind === 4 ? y : 0, z, type: u.kind - 3, state: 'walk',
        phase: x, blink: 0, swing: u.flash ? .1 : 0 }, yaw)
    }
    draw(glow, x, y + 1.12, z, game.elapsed * 3, 1.5)
    draw(glow, x, y + 1.42, z, game.elapsed * 3, .8)
  }
  if (game.event === 'radiation' && game.zone && !game.rest) drawBorder(draw,game.zone,game.eventTime)
  drawSupport(draw)
  drawImpacts(draw,drawActor)
  for (let q of game.stains) draw(blood[q.k], q.x, 0.069, q.z, q.angle, q.size)
  for (let q of game.rings)
    draw(circles[+q.high], q.x, 0.07, q.z, q.angle, max(0.1, q.radius), false, 0, q.high ? 2.37 : 0.48)
  let nearest = Infinity,
    angle = 0
  for (let e of game.enemies) {
    const dx = game.p.x - e.x,
      dz = game.p.z - e.z,
      u = atan2(dx, dz),
      d = hypot(dx, dz)
    if (d < nearest) {
      nearest = d
      angle = u + PI - game.p.yaw
    }
    if (game.event === 'elite' && e.id % 3 === 1)
      draw(spark[0], e.x, e.y + (e.type === 1 ? .88 : 2.42), e.z, game.elapsed * 3, .33)
    const flags = e.status ?? statusFlags(e)
    if (flags && d < 32) {
      const size = scale[e.type] * bodyScale(game.event, e.type)
      if (flags & 1) flames(draw, e.type === 1 ? { ...e, y: e.y - .4 } : e, size, true)
      if (flags & 14) drawElements(draw, e, flags, size, d)
    }
    if (game.event === 'bounty' && e.id === 1) {
      draw(glow,e.x,2.48,e.z,game.elapsed*4,2)
      draw(glow,e.x,2.92,e.z,game.elapsed*4,1.3)
    }
    if (d < 62)
      eventActor(
        draw,drawActor,
        e,
        e.state === 'walk' &&
          game.friend &&
          game.friend.hp > 0 &&
          (game.p.hp <= 0 || hypot(game.friend.x - e.x, game.friend.z - e.z) < d)
          ? atan2(game.friend.x - e.x, game.friend.z - e.z)
          : u,
        game.event,game.elapsed,
      )
  }
  for (const m of game.meteors || []) drawMeteor(draw,m)
  for (let q of game.loot) {
    if (q.k === 3) { drawCrate(draw,q); continue }
    if (q.k === 0 && game.event === 'vampire' && !game.rest) continue
    draw(shadow, q.x, 0.07, q.z, 0, 0.61)
    draw(
      q.k === 2 ? grenade : drops[q.k],
      q.x,
      0.53 + 0.1 * sin(game.elapsed * 4 + q.x),
      q.z,
      game.elapsed * 1.8,
    )
    draw(glow, q.x, 1.21 + 0.1 * sin(game.elapsed * 4 + q.x), q.z, game.elapsed * 2, 0.57)
  }
  for (let b of game.bullets) {
    if (b.stone) {
      draw(rock, b.x, b.y, b.z, b.age * 7, 1, false, b.age * 5)
      draw(target, b.tx, 0, b.tz, 0, blast, false, 0, 1)
      continue
    }
    if (b.water) {
      draw(jet, b.x, b.y, b.z, b.angle)
      continue
    }
    if (!b.enemy) {
      tracer(draw,b)
      continue
    }
    draw(spark[3], b.x, b.y, b.z, b.angle || 0, .32)
    draw(spark[1], b.x, b.y, b.z, game.elapsed * 8, 0.28)
  }
  const motion=handling()
  const weapon=viewModel(motion.visible,game.p.skin)
  const inHand=weapon.reload && motion.throwing && game.throwWait>.52
  for (let b of game.bombs) {
    if (inHand && (guest() ? b.localLaunch : !b.byGuest && b.life>1.08)) continue
    draw(grenade, b.x, b.y, b.z, game.elapsed * 9, 0.89)
    draw(telegraph, b.x, b.y + 0.31, b.z, 0, 0.47)
  }
  for (let q of game.particles) {
    if (q.k === 10) {
      chip(draw,q)
      continue
    }
    draw(spark[q.k], q.x, q.y, q.z, q.life * 9, q.life * (q.k > 5 ? 0.68 : q.k >= 4 ? 0.31 : 0.22))
  }
  draw.shafts?.()
  game.render.weapon()
  const remaining = game.reloading / loadTime(game.p, guns[game.slot])
  const articulated = remaining > 0 && weapon.reload?.Mag && motion.visible===game.slot
  const dip =
    (articulated ? 0 : sin(PI * remaining) * 0.35) +
    (weapon.reload ? 0 : max(0, game.throwWait - 0.37))
  drawGun(draw,weapon,dip,articulated ? 1 - remaining : null,motion)
  game.render.end()
  drawHud(nearest, angle)
}
