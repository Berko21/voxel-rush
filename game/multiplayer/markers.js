import { markRange, markTime } from '../balance/duo.js'
import { game } from '../engine/state.js'
import { blocked, clear } from '../maps/city.js'
import { eye } from './rescue.js'
import { guest } from './team.js'

export const kinds = ['Точка', 'Враг', 'Аптечка', 'Патроны']

export function requestMark() {
  if (!game.friend || game.mode !== 'play' || game.intro || game.p.hp <= 0 && !game.p.down) return
  if (guest()) game.room.actions.mark = (game.room.actions.mark || 0) + 1
  else placeMark(game.hero)
  game.room.link.wake()
}

// Resolve the reticle against the host's scene, never accept coordinates from a peer.
export function placeMark(p) {
  if (p.marker && p.marker.until - game.elapsed > markTime - .4) return
  const x = Math.sin(p.yaw), z = Math.cos(p.yaw), y = p.y + eye(p)
  let best = .085, pick
  function consider(o, height, kind) {
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz)
    if (d > markRange || dx * x + dz * z <= 0) return
    const score = Math.hypot(Math.atan2(dx * z - dz * x, dx * x + dz * z),
      Math.atan2(height - y, d) - p.pitch)
    if (score >= best || !clear(p.x, p.z, o.x, o.z, 0, y, height)) return
    best = score
    pick = { kind, target: o }
  }
  for (const e of game.enemies) consider(e, e.y + (e.type === 1 ? 0 : e.type > 2 ? 2 : 1.25), 1)
  for (const o of game.loot) if (o.k < 2 && !(o.k === 0 && game.event === 'vampire' && !game.rest))
    consider(o, .5 + (o.fall || 0), o.k + 2)
  if (!pick) {
    let d = 0
    while (d < markRange && y + Math.tan(p.pitch) * d > 0 &&
      !blocked(p.x + x * d, p.z + z * d, 0, y + Math.tan(p.pitch) * d)) d += .25
    pick = { kind: 0, target: { x: p.x + x * d, z: p.z + z * d } }
  }
  p.marker = { ...pick, until: game.elapsed + markTime, stage: game.stage }
}

export function marker(p) {
  const m = p.marker
  if (!m || m.stage !== game.stage || m.until <= game.elapsed) return
  if (m.kind && !(m.kind === 1 ? game.enemies : game.loot).includes(m.target)) return
  return { kind: m.kind, x: m.target.x, z: m.target.z }
}
