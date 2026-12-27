import { shotPulse } from '../assets/shooting.js'
import { bodyScale } from '../balance/events.js'
import { dragonWave } from '../upgrades/legendary.js'
import { armShot, center, targets } from '../upgrades/epic.js'
import { tuning as t } from '../balance/epic.js'
import { active } from '../balance/builds.js'
import { bonus, level, loadTime, magazine } from '../balance/perks.js'
import { combatTick, shotDamage } from '../upgrades/effects.js'
import { guns } from '../balance/weapons.js'
import { bang, play } from '../engine/audio.js'
import { atan2, clamp, cos, hypot, max, min, sin } from '../engine/math.js'
import { game } from '../engine/state.js'
import { clear } from '../maps/city.js'
import { eye } from '../multiplayer/rescue.js'
import { sidearm } from '../balance/duo.js'
import { guest } from '../multiplayer/team.js'
import { note } from '../ui/dom.js'
import { pastPosition } from './projectiles.js'

export function swap(i) {
  if (game.p.hp <= 0 || game.p.down || (i !== 0 && i !== 1)) return
  if (guest()) {
    if (game.slot !== i) {
      game.room.actions.slot = i
      game.slot = i
      game.weaponDelay = 0.2
      game.cool = 0.19
      game.reloading = 0
      play(340)
      game.room.link.wake()
    }
    return
  }
  if (i === game.slot) return
  game.slot = i
  game.reloading = 0
  game.cool = 0.19
  game.weaponDelay = 0.2
  play(340)
}
const overdrive = () => game.event === 'overdrive' && !game.rest
export function reload() {
  if (overdrive()) return
  if (guest()) {
    if (!game.reloading && game.ammo[game.slot][0] < magazine(game.p, guns[game.slot]) && game.ammo[game.slot][1]) {
      game.room.actions.reload++
      game.reloading = loadTime(game.p, guns[game.slot])
      play(170, 0.12)
      game.room.link.wake()
    }
    return
  }
  const a = game.ammo[game.slot],
    g = guns[game.slot]
  if (game.reloading || a[0] >= magazine(game.p, g)) return
  if (!a[1]) {
    note('Нет патронов. Смени оружие')
    return
  }
  game.reloading = loadTime(game.p, g)
  play(170, 0.12)
}
export function fire() {
  const g = guns[game.slot],
    a = game.ammo[game.slot]
  const endless = overdrive() || level(game.p, 'cursed') || game.p.freeTime > 0
  if (endless && !a[0]) a[0] = 1
  if (!a[0]) {
    reload()
    game.cool = 0.28
    return
  }
  const p = game.p
  const roulette = level(p, 'roulette') && (p.rouletteCount = (p.rouletteCount || 0) + 1) % 6 === 0
  if (roulette && Math.random() < .1) {
    p.hp = max(0, p.hp - Math.ceil(p.max / 5))
    game.cool = g.delay / p.rate / (overdrive() ? 2 : 1)
    return
  }
  const shot = armShot(p, game.slot, a[0] === 1)
  const damage = (roulette ? 20 : 1) * g.damage * shotDamage(p, a[0] === 1, shot) * (shot.power ? 2 : 1)
  const free = active(p, 'master') && (p.freeCounter = (p.freeCounter || 0) + 1) % 5 === 0
  if (!endless && !free && (!level(p, 'save') || Math.random() >= bonus(p, 'save') / 100)) a[0]--
  game.cool = g.delay / game.p.rate / (overdrive() ? 2 : 1) / (p.freeTime > 0 && active(p, 'frenzy') ? 1.5 : 1)
  game.kick = 1
  shotPulse()
  bang()
  const delay = game.p === game.friend ? clamp(game.room.viewDelay || 0, 0, 0.22) : 0
  let u = game.p.yaw,
    v = game.p.pitch
  if (game.p === game.friend ? game.room.peer.touch : game.touch) {
    let best = 0.21
    for (const live of game.enemies) {
      const e = delay ? { ...live, ...pastPosition(live, game.elapsed - delay) } : live
      const x = e.x - game.p.x,
        z = e.z - game.p.z,
        size = bodyScale(game.event, e.type),
        d = hypot(x, z),
        dy =
          atan2(
            e.y + size * (e.type === 1 ? 0 : e.type >= 3 ? 2.1 : e.type === 2 ? 1.65 : 1.29) - game.p.y - eye(p),
            d,
          ) - game.p.pitch
      const ang = atan2(x, z) - game.p.yaw,
        dx = atan2(sin(ang), cos(ang)),
        dif = hypot(dx, dy)
      if (
        dif < best &&
        clear(game.p.x, game.p.z, e.x, e.z, 0, eye(p) + game.p.y, e.y + size * (e.type === 1 ? 0 : 1.45))
      ) {
        best = dif
        u = game.p.yaw + dx
        v = game.p.pitch + dy
      }
    }
  }
  if (shot.seek) {
    const target = targets({ x: p.x, y: p.y + eye(p), z: p.z }, t.seekRange)[0]
    if (target) {
      const to = center(target)
      u = atan2(to.x - p.x, to.z - p.z)
      v = atan2(to.y - p.y - eye(p), hypot(to.x - p.x, to.z - p.z))
    }
  }
  if (level(p, 'dragon') && (p.dragonCount = (p.dragonCount || 0) + 1) % 10 === 0) dragonWave(p, u)
  const anti = level(p, 'anti') && (p.antiCount = (p.antiCount || 0) + 1) % 20 === 0
  let speed = min(220, g.spd * game.p.velocity)
  const bullet = {
    slot: game.slot, crit: shot.crit, x0: p.x, z0: p.z, pierce: level(p, 'single') ? Infinity : level(p, 'pierce'),
    x: game.p.x,
    y: game.p.y + eye(p),
    z: game.p.z,
    vx: sin(u) * cos(v) * speed,
    vz: cos(u) * cos(v) * speed,
    vy: sin(v) * speed,
    damage: damage * (level(p, 'twins') ? .75 : 1),
    age: 0,
    enemy: false,
    delay,
    byGuest: game.p === game.friend,
    angle: u,
  }
  game.bullets.push({ ...bullet, anti, cursed: !!level(p, 'cursed'), explosive: shot.explosive, jackpot: shot.jackpot, elements: shot.elements })
  if (level(p, 'twins')) game.bullets.push({ ...bullet })
  if (level(p, 'double') && Math.random() < bonus(p, 'double') / 100)
    game.bullets.push({ ...bullet })
}
export function weaponTick(dt) {
  if (game.p.hp > 0) combatTick(game.p, dt, !game.rest)
  if (game.p.hp <= 0 && !game.p.down) return
  if (active(game.p, 'gunner')) {
    const idle = game.p.idle ??= [0, 0, 0, 0]
    game.ammo.forEach((a, i) => {
      if (i === game.slot) idle[i] = 0
      else if ((idle[i] += dt) >= 5) {
        const n = min(a[1], max(0, magazine(game.p, guns[i]) - a[0]))
        a[0] += n
        a[1] -= n
        idle[i] = 0
      }
    })
  }
  game.throwWait -= dt
  game.kick = max(0, game.kick - dt * 8)
  game.cool -= dt
  game.weaponDelay = max(0, game.weaponDelay - dt)
  game.p.immune -= dt
  if (overdrive() || level(game.p, 'cursed') || game.p.freeTime > 0) {
    game.reloading = 0
    if (!game.ammo[game.slot][0]) game.ammo[game.slot][0] = 1
  }
  if (game.reloading > 0) {
    game.reloading = max(0, game.reloading - dt)
    if (game.reloading === 0) {
      let a = game.ammo[game.slot],
        n = min(a[1], magazine(game.p, guns[game.slot]) - a[0])
      a[1] -= n
      a[0] += n
      const overload = level(game.p, 'overload')
      if (overload && n > 0) (game.p.overload ??= [0, 0, 0, 0])[game.slot] = t.overloadShots[overload - 1]
      play(380)
    }
  }
  if (game.p.down ? !game.ammo[sidearm].some(Boolean) : !game.ammo[0].some(Boolean) && !game.ammo[1].some(Boolean)) {
    game.p.reserve += dt
    if (game.p.reserve >= 5) {
      const slot = game.p.down ? sidearm : game.slot
      game.ammo[slot][1] = magazine(game.p, guns[slot])
      reload()
      note('Аварийный магазин · ' + guns[slot].name)
      game.p.reserve = 0
    }
  } else game.p.reserve = 0
  if (!game.reloading && game.cool <= 0) {
    if ((game.trigger || game.queued) && game.mode === 'play') {
      fire()
      game.queued = false
    } else if (!game.ammo[game.slot][0] && game.ammo[game.slot][1]) reload()
  }
}
