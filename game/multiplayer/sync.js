import { recentMarks, readMarks } from '../engine/wall-marks.js'
import { packImpacts, readImpacts, resetImpacts } from '../engine/impacts.js'
import { crawlSpeed, downTime } from '../balance/duo.js'
import { marker, placeMark, kinds } from './markers.js'
import { labels, briefing, meteorStorm } from '../balance/events.js'
import { observe } from '../upgrades/collection.js'
import { readVisuals, visuals } from '../upgrades/support.js'
import { guns } from '../balance/weapons.js'
import { level, loadTime, perks } from '../balance/perks.js'
import { names, plan } from '../balance/enemies.js'
import { confirmHit } from '../engine/feedback.js'
import { crunch } from '../engine/audio.js'
import { abs, clamp, hypot, max, min } from '../engine/math.js'
import { over, resume, start, stop } from '../engine/session.js'
import { game } from '../engine/state.js'
import { blocked, clear, move } from '../maps/city.js'
import { packScene, unpackScene } from './link.js'
import { smoothActor, trackInterval } from './prediction.js'
import { asPartner, guest } from './team.js'
import { $, hide, modal, note } from '../ui/dom.js'
import { menu } from '../ui/menu.js'
import { receiveChoice, showDeal } from '../upgrades/choices.js'
import { toss } from '../weapons/grenades.js'
import { reload, swap } from '../weapons/guns.js'

function teamState(p) {
  return { down: p.down, progress: p.progress, marker: marker(p) }
}
function readTeam(p, data) {
  p.down = Number.isFinite(data.down) ? clamp(data.down, 0, downTime) : undefined
  p.progress = Number.isFinite(data.progress) ? clamp(data.progress, 0, 1) : 0
  const m = data.marker
  p.ping = m && Number.isInteger(m.kind) && kinds[m.kind] &&
    Number.isFinite(m.x) && Number.isFinite(m.z) ? m : undefined
}

// Do not send cooldowns, random-offer counters or other host-only combat state.
function partnerState(p, syncLevels) {
  const { hp, max, damage, rate, speed, vamp, armor, grenades, velocity, x, y, z, vy, kx, kz, sync } = p
  return { ...teamState(p), hp, max, damage, rate, speed, vamp, armor, grenades, velocity, x, y, z, vy, kx, kz, sync,
    freeTime: p.freeTime || undefined, rushTime: p.rushTime || undefined, levels: syncLevels ? p.levels : undefined }
}

export function packet(q) {
  const profile = q.me
  if (!q.active) return { profile }
  if (guest()) {
    if (game.queued) {
      q.actions.shot++
      game.queued = false
    }
    const { x, y, z, vy, kx, kz, yaw, pitch, sync } = game.p
    const viewed = (q.simulation || 0) + clamp((performance.now() - q.lastRemote) / 1000, 0, q.ahead ?? .145)
    return {
      profile,
      viewed,
      pick: q.pick,
      help: game.mode === 'play' && (game.keys.has('KeyE') || game.helpId != null) || undefined,
      learned: q.learned,
      pose: { x, y, z, vy, kx, kz, yaw, pitch, sync },
      actions: q.actions,
      trigger: game.trigger && game.mode === 'play',
    }
  }
  const { x, y, z, yaw, hp } = game.hero
  const { ammo, slot, reloading, throwWait } = game.gear
  return {
    profile,
    mode: game.mode,
    result: game.mode === 'dead' ? { levels: game.hero.levels, kills: game.hero.frags } : undefined,
    host: { x, y, z, yaw, hp, ...teamState(game.hero), pitch: game.hero.pitch,
      slot: game.slot, kick: game.kick || undefined,
      throwWait: game.throwWait > 0 ? game.throwWait : undefined,
      reloading: game.reloading || undefined,
      duration: game.reloading ? loadTime(game.hero,guns[game.slot]) : undefined },
    // Send the inventory until acknowledged, rather than on every movement packet.
    player: partnerState(game.friend, game.mode === 'dead' || q.inventoryWave !== q.learned),
    inventoryWave: q.inventoryWave,
    gear: { ammo, slot, reloading, throwWait },
    ack: q.ack,
    impacts: packImpacts(),
    wallFx: recentMarks(),
    hits: q.hits || 0,
    hitKind: q.hitKind || undefined,
    cards: q.deal?.guest,
    round: q.deal?.round,
    title: q.deal?.title || (q.deal && !q.deal.teamRound && !q.deal.round && game.friend.lost ? 'Утрачено · ' + game.friend.lost : undefined),
    teamRound: q.deal?.teamRound || undefined,
    picked: q.deal?.guestPick != null,
    reward: q.reward,
    event: game.event || undefined,
    safe: game.event === 'radiation' && game.zone ? [game.zone.x,game.zone.z,game.zone.start] : undefined,
    jackpotWon: game.event === 'jackpot' && game.jackpotWon || undefined,
    eventTime: game.event ? Math.round(game.eventTime * 100) / 100 : undefined,
    meteors: game.meteors?.length ? game.meteors.map(({x,z,left}) => ({x,z,left:+left.toFixed(3)})) : undefined,
    intro: game.intro || undefined,
    stage: game.stage,
    total: game.total,
    remaining: game.waiting.length,
    points: game.points,
    kills: game.kills,
    elapsed: game.elapsed,
    rest: game.rest,
    loot: game.loot,
    rings: game.rings,
    ...visuals(),
    ...packScene(game.enemies, game.bullets, game.bombs, game.particles, game.stains),
    notice: game.info > 0 && $('message').textContent !== q.hostReward ? $('message').textContent : '',
  }
}
export function readInput(q, s) {
  // The existing profile flag follows the guest's actual controller on hybrids;
  // their personal sensitivity is local and is never sent to the host.
  if (q.peer && typeof s.profile?.touch === 'boolean') q.peer.touch = s.profile.touch
  if (s.learned === q.inventoryWave) q.learned = s.learned
  if (game.mode === 'upgrade') {
    receiveChoice(q, s.pick)
    return
  }
  if (game.intro > 0 || game.mode !== 'play' || !s.pose || (game.friend.hp <= 0 && !game.friend.down)) return
  const { x, y, z, vy, kx, kz, yaw, pitch, sync } = s.pose,
    a = s.actions
  if (
    ![x, y, z, vy, kx, kz, yaw, pitch].every(Number.isFinite) ||
    max(abs(x), abs(z)) >= 84 ||
    abs(y) > (game.event === 'gravity' ? 3 : 1) * (level(game.friend, 'speedDemon') ? 6 : level(game.friend, 'air') ? 4.5 : 3) ||
    abs(pitch) > 1.23 ||
    !a
  )
    return
  if (![a.shot, a.grenade, a.reload].every(Number.isSafeInteger)) return
  const now = performance.now()
  const gap = clamp((now - (q.lastRemote ?? now)) / 1000, 0, .35)
  q.lastRemote = now
  q.help = s.help === true && game.hero.down > 0
  if (Number.isFinite(s.viewed)) q.viewDelay = clamp(game.elapsed - s.viewed, 0, 0.22)
  if (sync === game.friend.sync) {
    const crawling = game.friend.down > 0
    if (crawling && (y !== 0 || vy !== 0 || hypot(x - game.friend.x, z - game.friend.z) > crawlSpeed * gap + .35)) {
      game.friend.sync++
      return
    }
    if (!blocked(x, z, 0.339) && clear(game.friend.x, game.friend.z, x, z, 0.325)) {
      Object.assign(game.friend, { x, y, z, vy, kx, kz, yaw, pitch })
      const last = q.prevPose
      if (!crawling && last && last.sync === sync && s.t > last.t && s.t - last.t < 350) {
        const dx = x - last.x,
          dz = z - last.z,
          lead = min(85, (q.rtt || 0) * 0.5) / 1000
        const f = lead * min(1000 / (s.t - last.t), game.friend.speed / max(0.01, hypot(dx, dz)))
        move(game.friend, dx * f, dz * f, 0.34)
      }
      q.prevPose = { x, z, sync, t: s.t }
    } else game.friend.sync++
  }
  if (Number.isSafeInteger(a.mark) && a.mark > (q.lastMark || 0)) {
    q.lastMark = a.mark
    placeMark(game.friend)
    q.link.wake()
  }
  asPartner(() => {
    if (sync === game.friend.sync && [0, 1].includes(a.slot) && a.slot !== game.slot) swap(a.slot)
    game.trigger = !!s.trigger
    if (a.shot > q.ack.shot) game.queued = true
    if (a.grenade > q.ack.grenade) toss()
    if (a.reload > q.ack.reload) reload()
    q.ack = { shot: a.shot, grenade: a.grenade, reload: a.reload, slot: a.slot }
  })
}
export function readState(q, s) {
  if (!s.mode) return
  if (!q.active) {
    hide()
    start()
  }
  if (game.mode === 'dead') return
  if ((s.inventoryWave ?? 0) < (q.learned ?? 0) || s.stage < game.stage) return
  const next = s.player,
    g = s.gear
  if (
    !next ||
    !g ||
    !Array.isArray(g.ammo) ||
    g.ammo.length !== 4 ||
    g.ammo.some((a) => !Array.isArray(a) || a.length !== 2) ||
    (next.down != null ? g.slot !== 3 : ![0, 1].includes(g.slot)) ||
    ![
      next.hp,
      next.max,
      next.armor,
      next.grenades,
      s.points,
      s.kills,
      s.stage,
      s.total,
      s.elapsed,
      s.remaining,
      s.rest,
      ...g.ammo.flat(),
    ].every(Number.isFinite)
  )
    throw Error('state')
  if (next.hp < game.p.hp || next.armor < game.p.armor) {
    game.hurt = 0.42
    crunch(0.17, 0.22)
  }
  if (s.hits > (q.hits || 0)) {
    confirmHit(s.hitKind === 2 || s.hitKind === 1 ? s.hitKind : 0)
    q.hits = s.hits
  }
  for (const key of ['hp', 'max', 'damage', 'rate', 'speed', 'vamp', 'armor', 'grenades', 'velocity'])
    game.p[key] = next[key]
  game.p.freeTime = Number.isFinite(next.freeTime) ? next.freeTime : 0
  game.p.rushTime = Number.isFinite(next.rushTime) ? next.rushTime : 0
  if (next.levels) {
    const ranks = {}
    for (const [id, rank] of Object.entries(next.levels)) {
      const perk = perks[id]
      if (!perk || String(perk.id) !== id || !Number.isSafeInteger(rank) || rank < 1 || rank > perk.cap)
        throw Error('inventory')
      ranks[id] = rank
    }
    game.p.levels = ranks
    observe(game.p)
    q.learned = s.inventoryWave
  }
  const wasDown = game.p.down != null
  readTeam(game.p, next)
  if (wasDown !== (game.p.down != null)) {
    game.slot = q.actions.slot = g.slot
    game.trigger = game.queued = false
    game.cool = .2
    q.flash = false
  }
  if (next.sync !== game.p.sync)
    Object.assign(game.p, {
      sync: next.sync,
      x: next.x,
      y: next.y,
      z: next.z,
      kx: next.kx,
      kz: next.kz,
      vy: next.vy,
    })
  const oldStage = game.stage,
    interval = s.elapsed - (q.simulation ?? s.elapsed)
  trackInterval(q, interval)
  q.simulation = s.elapsed
  game.friend = smoothActor(s.host, game.friend, interval)
  readTeam(game.friend, s.host)
  game.friend.nick = q.peer.nick
  game.friend.skin = q.peer.skin
  game.ammo = g.ammo
  if (g.slot === q.actions.slot && s.ack?.reload === q.actions.reload) game.reloading = g.reloading
  if (s.ack?.grenade === q.actions.grenade) game.throwWait = g.throwWait
  const scene = unpackScene(s)
  game.event = Object.hasOwn(labels, s.event) ? s.event : ''
  game.intro = Number.isFinite(s.intro) ? clamp(s.intro, 0, briefing(game.event)) : 0
  game.jackpotWon = game.event === 'jackpot' && s.jackpotWon === true
  game.zone = game.event === 'radiation' && Array.isArray(s.safe) && s.safe.length === 3 &&
    s.safe.every(Number.isFinite) && abs(s.safe[0]) <= 84 && abs(s.safe[1]) <= 84
    ? {x:s.safe[0],z:s.safe[1],start:clamp(s.safe[2],34,250)} : null
  game.eventTime = Number.isFinite(s.eventTime) ? s.eventTime : 0
  game.meteors = game.event === 'meteor' && Array.isArray(s.meteors) ? s.meteors
    .slice(0, meteorStorm.limit).filter(m => m && Number.isFinite(m.x) && Number.isFinite(m.z) && Number.isFinite(m.left)) : []
  readVisuals(s)
  ;({
    stage: game.stage,
    total: game.total,
    points: game.points,
    kills: game.kills,
    elapsed: game.elapsed,
    rest: game.rest,
    loot: game.loot,
    rings: game.rings,
  } = s)
  ;({ bullets: game.bullets, bombs: game.bombs, stains: game.stains, particles: game.particles } = scene)
  if (oldStage !== game.stage) resetImpacts()
  readImpacts(s.impacts)
  readMarks(s.wallFx)
  game.waiting = { length: s.remaining }
  game.warning =
    game.rest && (game.stage + 1) % 10 === 0
      ? plan(game.stage + 1)
          .filter((t) => t > 2)
          .map((t) => names[t])
          .join(' · ')
      : ''
  if (s.notice && !q.deal) note(String(s.notice).slice(0, 90), 0.38)
  q.lastRemote = performance.now()
  const before = new Map(game.enemies.map((e) => [e.id, e]))
  game.enemies = scene.enemies.map((e) =>
    smoothActor(e, oldStage === game.stage && !(game.event === 'anomaly' && game.eventTime % 10 < interval) ? before.get(e.id) : null, interval),
  )
  if (s.mode === 'dead') {
    const n = s.result?.kills
    game.friend.frags = Number.isSafeInteger(n) ? clamp(n, 0, game.kills) : 0
    game.p.frags = game.kills - game.friend.frags
    game.friend.levels = {}
    for (const [id, rank] of Object.entries(s.result?.levels || {}))
      if (Number.isSafeInteger(rank) && rank > 0 && rank <= perks[id]?.cap) game.friend.levels[id] = rank
    over()
    return
  }
  if (s.mode === 'upgrade') {
    showDeal(q, s)
    return
  }
  if (q.deal) {
    q.deal = q.pick = null
    if (s.reward) note(String(s.reward).slice(0, 65))
  }
  if (s.mode === 'paused') {
    if (game.mode !== 'waiting') {
      stop('waiting')
      modal(
        '<h2>Пауза</h2><p>Ведущий приостановил бой</p><button id="ok">Выйти из комнаты</button>',
        menu,
      )
    }
  } else if (game.mode === 'waiting' || game.mode === 'upgrade') resume()
}
