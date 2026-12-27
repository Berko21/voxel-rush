import { bomber, bombRadius, jackpotTime, outside, meteorRadius, meteorStorm as storm, survival, warningTime } from '../balance/events.js'
import { explosion } from '../engine/impacts.js'
import { area, burst, harm, passiveHit } from '../engine/damage.js'
import { game } from '../engine/state.js'
import { blocked, clear } from '../maps/city.js'
import { team } from '../multiplayer/team.js'
import { note } from '../ui/dom.js'
import { spawnPoint } from './navigation.js'

export function startEvent() {
  game.eventTime = 0
  game.jackpotWon = false
  game.zone = null
  game.chain = []
  game.beepWait = 0
  if (game.event === 'moon') game.waiting.length = Math.ceil(game.waiting.length / 2)
  if (game.event === 'blackout') game.waiting.push(...game.waiting.slice(0,Math.round(game.waiting.length*.2)))
  if (game.event === 'kamikaze') game.waiting = game.waiting.map((type,i) => bomber(i+1) ? 0 : type)
  if (game.event === 'jackpot') game.waiting.unshift(0)
  if (game.event === 'radiation') {
    const {x,z} = game.hero
    const start = Math.max(34,...team().map(p => Math.hypot(p.x-x,p.z-z)+8))
    game.zone = {x,z,start}
  }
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

function shower() {
  const players = team().filter(p => p.hp > 0)
  if (!players.length) return
  const total = players.length > 1 ? storm.duo : storm.solo
  const first = Math.floor(Math.random() * players.length)
  const angle = Math.random() * 2 * Math.PI
  for (let i = 0; i < total; i++) {
    const p = players[(first + i) % players.length]
    for (let j = 0; j < 20; j++) {
      // One close strike, then spread the others across the approaches.
      const a = angle + i * 2.4 + j * 1.7 + Math.random()
      const d = i === 0 && !j ? Math.random() * 2 : storm.near + Math.random() * (storm.far - storm.near)
      const x = +(p.x + Math.cos(a)*d).toFixed(2), z = +(p.z + Math.sin(a)*d).toFixed(2)
      if (blocked(x,z,.45) || game.meteors.some(m => Math.hypot(m.x-x,m.z-z) < meteorRadius*1.8)) continue
      game.meteors.push({x,z,left:warningTime})
      break
    }
  }
}

// Positive time warns, negative time is a live crater. Only the host deals damage.
function advanceMeteor(mark, dt) {
  const {x, z, left} = mark
  mark.left -= dt
  if (mark.left > 0) return true
  if (left > 0) impact(mark)
  const ticks = t => Math.floor(Math.min(storm.duration, Math.max(0, -t) + 1e-8) / storm.tick)
  for (let i = ticks(left); i < ticks(mark.left); i++) {
    area(x, z, meteorRadius, storm.playerDamage)
    for (const e of [...game.enemies]) {
      if (Math.hypot(e.x-x,e.z-z) > meteorRadius || !clear(x,z,e.x,e.z,.03,.8,1+e.y)) continue
      e.scorchedUntil = game.eventTime + storm.tick
      passiveHit(e, storm.enemyDamage, false)
    }
  }
  return mark.left > -storm.duration + 1e-8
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
  const before = game.eventTime
  game.eventTime += dt
  if (game.event === 'radiation' && Math.floor(game.eventTime+1e-8) > Math.floor(before+1e-8)) {
    for (const p of team()) if (outside(game.zone,game.eventTime,p)) harm(5,p)
  }
  if (game.event === 'jackpot' && game.eventTime >= jackpotTime && !game.jackpotWon) {
    const index = game.enemies.findIndex(e => e.id === 1)
    if (index >= 0) {
      game.enemies.splice(index,1)
      game.total--
      note('Золотой бегун сбежал')
    }
  }
  if (game.event === 'kamikaze') {
    for (const e of [...game.enemies]) {
      if (e.state !== 'fuse' || (e.time -= dt) > 1e-8) continue
      game.enemies.splice(game.enemies.indexOf(e),1)
      game.chain.push({...e,byGuest:false})
    }
    // Remove each bomber before applying splash. Newly killed bombers join the same queue.
    for (const e of game.chain) {
      explosion(e,bombRadius,true)
      area(e.x,e.z,bombRadius,25)
      for (const other of [...game.enemies]) {
        if (Math.hypot(e.x-other.x,e.z-other.z) <= bombRadius && clear(e.x,e.z,other.x,other.z,.03,1,other.y+1))
          passiveHit(other,e.max*1.5,e.byGuest,e.source)
      }
    }
    game.chain.length = 0
  }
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
    game.meteors = game.meteors.filter(mark => advanceMeteor(mark, dt))
    if (game.eventTime >= game.nextEvent) {
      shower()
      game.nextEvent += storm.interval
    }
  }
  return false
}
