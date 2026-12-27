import { play } from './audio.js'
import { bodyScale } from '../balance/events.js'
import { radius } from '../balance/enemies.js'
import { shockHit } from '../bosses/chinazavr.js'
import { enemyTick } from '../enemies/ai.js'
import { field } from '../enemies/navigation.js'
import { cycle, finishWave } from '../enemies/waves.js'
import { worldTick } from '../upgrades/legendary.js'
import { supportTick } from '../upgrades/support.js'
import { tickFields } from '../upgrades/epic.js'
import { statusTick } from '../upgrades/elements.js'
import { harm, passiveHit } from './damage.js'
import { clamp, hypot, max, min } from './math.js'
import { paint } from './scene.js'
import { over } from './session.js'
import { game } from './state.js'
import { move } from '../maps/city.js'
import { rescueTick } from '../multiplayer/rescue.js'
import { predict } from '../multiplayer/prediction.js'
import { asPartner, guest, team } from '../multiplayer/team.js'
import { localMotion } from '../player/motion.js'
import { collect } from '../player/pickups.js'
import { updatePerformance } from '../ui/hud.js'
import { grenadeTick } from '../weapons/grenades.js'
import { weaponTick } from '../weapons/guns.js'
import { updateBullet } from '../weapons/projectiles.js'

export function advance(dt) {
  if (game.friend && game.hero.hp <= 0 && game.friend.hp <= 0) return over()
  field(game.p)
  cycle(dt)
  if (game.intro > 0 || game.mode !== 'play') return
  const timeScale = game.rest ? 1 : worldTick(dt)
  const freeze = !game.rest && game.freeze
  const bossScale = freeze ? Math.min(.5, timeScale) : timeScale
  if (!game.rest) { tickFields(dt); supportTick(dt) }
  // A status tick or reflected attack can remove its source during this loop.
  for (let e of [...game.enemies]) {
    const actionTime = statusTick(e, dt, passiveHit)
    if (e.hp <= 0 || !actionTime || (freeze && e.type < 3)) continue
    if (
      game.friend &&
      (game.hero.hp <= 0 ||
        (game.friend.hp > 0 &&
          hypot(e.x - game.friend.x, e.z - game.friend.z) < hypot(e.x - game.hero.x, e.z - game.hero.z)))
    )
      game.p = game.friend
    if (game.friend) {
      field(game.p)
      const h = (e.history ??= [])
      if (!h.length || game.elapsed - h[h.length - 1].t >= 0.015)
        h.push({ x: e.x, y: e.y, z: e.z, t: game.elapsed })
      if (h.length > 20) h.shift()
    }
    enemyTick(e, actionTime * (e.type > 2 ? bossScale : timeScale), game.haste && !game.rest ? 1.25 : 1)
    if (e.type !== 1 && e.state === 'walk') {
      const a = e.x - game.p.x,
        b = e.z - game.p.z,
        d = hypot(a, b),
        minD = bodyScale(game.event,e.type) * radius[e.type] + 0.86
      if (d > 0 && d < minD) move(e, (a * (minD - d)) / d, (b * (minD - d)) / d, radius[e.type])
    }
    game.p = game.hero
    if (e.state !== 'walk') continue
    const size = bodyScale(game.event, e.type)
    for (let o of game.enemies) {
      if (o === e || (o.type === 1) !== (e.type === 1)) continue
      const a = e.x - o.x, b = e.z - o.z
      const gap = size * (radius[e.type] + radius[o.type]) + 0.44
      if (a*a + b*b >= gap*gap) continue
      const d = hypot(a, b)
      if (d > 0.001)
        move(e, (a * (gap - d) * 0.38) / d, (b * (gap - d) * 0.38) / d, radius[e.type])
    }
  }
  if (team().every((v) => v.hp <= 0)) {
    over()
    return
  }
  game.bullets = game.bullets.filter(b => {
    if (freeze && b.enemy && !b.bossShot && !b.stone) return true
    return updateBullet(b, b.enemy || b.stone ? dt * bossScale : dt)
  })
  game.bombs = game.bombs.filter((q) => grenadeTick(q, dt))
  game.rings = game.rings.filter((q) => {
    q.radius += dt * bossScale * 1.2 * (q.high ? 9 : 7.7)
    team().forEach((v, i) => {
      if (!(q.hit & (1 << i)) && shockHit(q, v)) {
        harm(q.power, v, q.sourceId)
        q.hit |= 1 << i
      }
    })
    return q.radius < 20
  })
  if (team().every((v) => v.hp <= 0)) {
    over()
    return
  }
  if (game.friend) rescueTick(dt)
  game.particles = game.particles.filter((q) => {
    q.x += dt * q.vx
    q.y += dt * q.vy
    q.z += dt * q.vz
    q.vy -= 12 * dt
    q.life -= dt
    return q.life > 0 && q.y > 0
  })
  for (const item of game.loot) if (item.fall > 0) item.fall = max(0, item.fall - dt)
  const hostAmmo = game.ammo
  game.loot = game.loot.filter((o) =>
    game.hero.hp <= 0 ? o.home != null || (o.life -= dt) > 0 : collect(o, dt, game.gear?.ammo),
  )
  if (game.friend && game.friend.hp > 0)
    asPartner(() => {
      game.loot = game.loot.filter((o) => collect(o, 0, hostAmmo))
    })
  game.stains = game.stains.filter((q) => (q.life -= dt) > 0)
  if (game.event !== 'horde' && !game.rest && !game.enemies.length && !game.waiting.length && !game.chain?.length) finishWave()
}
export function tick(dt) {
  if (game.event === 'kamikaze' && !game.rest && game.intro <= 0) {
    const fuses = game.enemies.filter(e => e.state === 'fuse' && hypot(e.x-game.p.x,e.z-game.p.z) < 14)
    if (fuses.length && !(game.beepWait > 0)) {
      const left = Math.min(...fuses.map(e=>e.time))
      play(left < .5 ? 1180 : 820,.09,.056,'square',660)
      game.beepWait = left < .5 ? .12 : .28
    }
    game.beepWait = (game.beepWait || 0) - dt
  }
  if (game.intro > 0) {
    if (!guest()) game.intro = max(0, game.intro - dt)
    game.trigger = game.queued = false
    return
  }
  game.elapsed += dt
  game.shake = max(0, game.shake - dt)
  game.siren -= dt
  localMotion(dt)
  game.hurt = max(0, game.hurt - dt)
  game.hit -= dt
  game.info -= dt
  if (guest()) {
    predict(dt)
    return
  }
  weaponTick(dt)
  if (game.friend)
    asPartner(() => {
      if (performance.now() - game.room.lastRemote > 550) game.trigger = false
      weaponTick(dt)
    })
  advance(dt)
}
export function frame(now) {
  if (game.mode === 'play' && (!guest() || game.stage)) {
    let delta = clamp((now - game.last) * 0.001, 0, 0.18)
    game.last = now
    while (delta > 0 && game.mode === 'play') {
      const step = min(0.02, delta)
      tick(step)
      delta -= step
    }
    paint()
    updatePerformance(now)
  }
  requestAnimationFrame(frame)
}
