import { game } from './state.js'
import { crunch, play, orbitalSound } from './audio.js'

export const grenadeRadius = 6.5
const limit = 16
export function resetImpacts() {
  game.impacts = []
  game.impactSeq = 0
}

function remember(event) {
  const effects = game.impacts ??= []
  if (effects.length >= limit) {
    const index = effects.findIndex(e => e.kind < 3 || game.elapsed-e.time > .25)
    if (index < 0 && event.kind < 3) return
    const other = index < 0 ? effects.findIndex(e => e.kind !== 5) : index
    effects.splice(Math.max(0,other),1)
  }
  effects.push(event)
  if (event.kind === 5) {
    const d = Math.hypot(event.x-game.p.x,event.z-game.p.z)
    const gain = Math.min(1,18/Math.max(1,d))
    game.shake = Math.max(game.shake || 0,.42*gain)
    orbitalSound(gain)
  }
  if (event.kind === 4) {
    const d = Math.hypot(event.x-game.p.x,event.z-game.p.z)
    const gain = Math.min(1,10/Math.max(1,d))
    play(148,.58,.32*gain,'sawtooth',24)
    crunch(.57,.72*gain,1340)
    game.shake = Math.max(game.shake || 0,.28*gain)
  }
}

// 0..2 are visual copies of defeated NPCs, 3 is a perk blast, 4 a grenade, 5 an orbital strike.
function emit({x,y,z},kind,value) {
  game.impactSeq = (game.impactSeq || 0)+1
  remember({id:game.impactSeq,time:game.elapsed || 0,x,y:y || 0,z,kind,value})
}
export function explosion(at,radius,grenade=false,orbital=false) {
  emit(at,orbital ? 5 : grenade ? 4 : 3,radius)
}
export function fall(e,player) {
  if (e.type < 3) emit(e,e.type,Math.atan2(player.x-e.x,player.z-e.z))
}

// Brief overlap tolerates missed snapshots. Never send meshes or per-frame poses.
export function packImpacts() {
  const events = game.impacts
  if (!events?.length || game.elapsed-events.at(-1).time > .18) return
  const recent = events.filter(e => game.elapsed-e.time <= .18)
  // Reserve space for the cause of a multikill, keeping IDs in sequence.
  while (recent.length > 8) {
    const victim = recent.findIndex(e => e.kind < 3)
    const other = victim < 0 ? recent.findIndex(e => e.kind !== 5) : victim
    recent.splice(Math.max(0,other),1)
  }
  return recent.map(e =>
    [e.id,e.kind,+e.x.toFixed(2),+e.y.toFixed(2),+e.z.toFixed(2),+e.value.toFixed(2),+e.time.toFixed(3)])
}
export function readImpacts(events) {
  if (!Array.isArray(events)) return
  for (const row of events.slice(-8)) {
    if (!Array.isArray(row) || row.length !== 7 || !row.every(Number.isFinite)) continue
    const [id,kind,x,y,z,value,time] = row
    if (!Number.isSafeInteger(id) || id <= (game.impactSeq || 0) || !Number.isInteger(kind) ||
        kind < 0 || kind > 5 || Math.abs(value)>10 || Math.abs(game.elapsed-time)>.5) continue
    game.impactSeq = id
    remember({id,kind,x,y,z,value,time})
  }
}
