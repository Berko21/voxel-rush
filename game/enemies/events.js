import { meteorRadius, survival, warningTime } from '../balance/events.js'
import { area, burst, passiveHit } from '../engine/damage.js'
import { game } from '../engine/state.js'
import { clear } from '../maps/city.js'
import { team } from '../multiplayer/team.js'
import { note } from '../ui/dom.js'
import { spawnPoint } from './navigation.js'

export function startEvent() {
  game.eventTime = 0
  game.meteors = []
  game.nextEvent = game.event === 'anomaly' ? 10 : .5
  if (game.event === 'council') game.waiting = [3,4,5,6]
  if (game.event === 'bounty') game.waiting.unshift(2)
  if (game.event !== 'supply') return
  const crates = []
  for (let i = 0; i < 12 && crates.length < 3; i++) {
    const pos = spawnPoint(game.p, crates, 0, Math.random, game.bearing + i * 2.094, team())
    if (pos) crates.push({ ...pos, k: 3, fall: 2 + crates.length * .5, life: 60 })
  }
  game.loot.push(...crates)
}

export function impact(mark) {
  const { x, z } = mark
  burst(x, .6, z, 6, 22)
  area(x, z, meteorRadius, 30)
  for (const e of [...game.enemies]) {
    if (Math.hypot(e.x-x,e.z-z) <= meteorRadius && clear(x,z,e.x,e.z,.03,.8,1+e.y))
      passiveHit(e, 140 + game.stage * 6, false)
  }
}

export function relocate(enemies) {
  if (enemies.length < 2) return
  const places = enemies.map(e => [e.x, e.z])
  const offset = 1 + Math.floor(Math.random() * (places.length - 1))
  enemies.forEach((e,i) => {
    const [x,z] = places[(i + offset) % places.length]
    Object.assign(e, { x, z, history: [], state: 'walk', wait: Math.max(.55,e.wait), time: 0 })
    burst(x, 1, z, 8, 4)
  })
  note('Аномалия · Враги переместились')
}

// Only the host advances the event clock. Never let the horde end on a short lull.
export function eventTick(dt) {
  if (!game.event || game.rest) return false
  game.eventTime += dt
  if (game.event === 'horde') {
    if (game.eventTime >= survival - 1e-8) {
      game.enemies = []
      game.waiting = []
      return true
    }
    if (!game.waiting.length) {
      game.waiting.push([0,1,0,2][game.spawned % 4])
      game.total++
    }
  }
  if (game.event === 'anomaly' && game.eventTime >= game.nextEvent) {
    relocate(game.enemies)
    game.nextEvent += 10
  }
  if (game.event === 'meteor') {
    game.meteors = game.meteors.filter(mark => {
      mark.left -= dt
      if (mark.left > 0) return true
      impact(mark)
      return false
    })
    if (game.eventTime >= game.nextEvent) {
      const targets = [...team().filter(p=>p.hp>0)]
      if (game.enemies.length) targets.push(game.enemies[Math.floor(Math.random()*game.enemies.length)])
      for (const {x,z} of targets) game.meteors.push({x,z,left:warningTime})
      game.nextEvent += 3.1
    }
  }
  return false
}
