import { resetImpacts } from '../engine/impacts.js'
import { recover } from '../multiplayer/rescue.js'
import { startEvent, eventTick } from './events.js'
import { applyEvent, briefing, rollEvent } from '../balance/events.js'
import { note } from '../ui/dom.js'
import { clearVisuals } from '../upgrades/support.js'
import { afterWave } from '../upgrades/effects.js'
import { teamWave } from '../upgrades/team.js'
import { level, magazine } from '../balance/perks.js'
import { names, plan, stats } from '../balance/enemies.js'
import { guns } from '../balance/weapons.js'
import { field, spawnPoint } from './navigation.js'
import { play } from '../engine/audio.js'
import { floor, max, min, r } from '../engine/math.js'
import { game } from '../engine/state.js'
import { houses } from '../maps/city.js'
import { supply } from '../maps/supply.js'
import { team } from '../multiplayer/team.js'
import { upgrade } from '../upgrades/choices.js'

export function wave(n, random = Math.random) {
  resetImpacts()
  if (n === 1 || !game.eventHistory) game.eventHistory = {}
  game.event = rollEvent(n, n === 1 ? '' : game.event, random, game.eventHistory)
  if (game.event) game.eventHistory[game.event] = n
  game.intro = briefing(game.event)
  game.bearing = random() * Math.PI * 2
  supply(game.loot, houses, n)
  game.stage = n
  game.waiting = plan(n)
  if (game.event === 'echo') game.waiting.splice(1, 0, game.waiting[0])
  field(game.p)
  startEvent()
  game.total = game.waiting.length
  game.spawned = 0
  game.rest = 0
  game.spawnIn = 0
  game.warning = ''
  for (let i = 0; i < min(game.total, 4); i++) if (!spawn()) break
  game.spawnIn = 0.56
  note('Волна ' + n + ' · Целей ' + game.total, 1.4)
}
export function spawn() {
  const focus =
    game.friend && (game.p.hp <= 0 || (game.friend.hp > 0 && game.spawned % 2)) ? game.friend : game.p
  field(focus)
  const t = game.waiting[0],
    where = spawnPoint(
      focus,
      game.enemies,
      t,
      r,
      game.bearing + game.spawned * 2.399963,
      team(),
      game.event === 'jackpot' && game.spawned === 0,
    )
  if (!where) return false
  game.waiting.shift()
  game.spawned++
  const power = stats(t, game.stage)
  applyEvent(power, game.event, game.spawned)
  game.enemies.push({
    id: game.spawned,
    ...where,
    ...power,
    max: power.hp,
    type: t,
    y: t === 1 ? 3.2 : 0,
    phase: r() * 6.28,
    wait: t > 2 ? 1.25 : (t === 2 ? .7 : .95) + r(),
    blink: 0,
    state: 'walk',
    time: 0,
    cycle: 0,
    aim: 0,
    swing: 0,
  })
  return true
}
export function finishWave() {
  if (game.rest > 0 || game.mode !== 'play') return
  clearVisuals()
  game.rest = 5
  game.meteors = []
  game.bullets = []
  game.rings = []
  game.bombs = []
  if (game.friend) {
    for (let v of team())
      if (v.hp <= 0) {
        const other = v === game.hero ? game.friend : game.hero
        Object.assign(v, { x: other.x, z: other.z, y: 0, vy: 0, kx: 0, kz: 0 })
        recover(v, { health: .5, immune: 2 })
      }
    refill(game.friend, game.gear.ammo)
  }
  refill(game.hero, game.ammo)
  play(410, 0.27, 0.08, 'triangle', 880)
  for (const player of team()) {
    afterWave(player, game.stage)
    if (player.lost) {
      const ammo = player === game.hero ? game.ammo : game.gear.ammo
      ammo.forEach((a, i) => {
        const extra = max(0, a[0] - magazine(player, guns[i]))
        a[0] -= extra
        a[1] += extra
      })
    }
    teamWave(player, game.stage)
    for (let i = 0; i < level(player, 'smuggle'); i++) {
      const items = [1]
      if (!level(player, 'contract') && game.loot.filter(o => o.k === 0).length < 4) items.push(0)
      if (player.grenades < 4) items.push(2)
      game.loot.push({ x: player.x, z: player.z, k: items[floor(r() * items.length)], life: 30 })
    }
  }
  upgrade()
}
export function cycle(dt) {
  if (game.rest > 0) {
    game.rest = max(0, game.rest - dt)
    if (game.rest <= 0) {
      wave(game.stage + 1)
      return
    }
    if ((game.stage + 1) % 10 === 0) {
      let bosses = plan(game.stage + 1).filter((t) => t >= 3)
      game.warning = bosses.map((t) => names[t]).join(' · ')
      if (game.siren <= 0) {
        play(320, 0.52, 0.07, 'sawtooth', 640)
        game.siren = 1.1
      }
    }
    return
  }
  if (eventTick(dt)) {
    finishWave()
    return
  }
  if (
    game.waiting.length &&
    (game.spawnIn -= dt) <= 0 &&
    game.enemies.length < min(32, 9 + game.stage)
  ) {
    const delay = game.event === 'horde' ? .32 : max(.18, .64 - game.stage * .025)
    game.spawnIn = spawn() ? delay : .2
  }
}

function refill(player, ammo) {
  ammo.forEach((a, i) => {
    const mag = magazine(player, guns[i])
    a[1] = max(a[1], min(mag * 8, a[1] + mag * (1 + floor(game.stage / 12))))
  })
}
