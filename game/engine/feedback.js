import { play } from './audio.js'
import { game } from './state.js'

// A penetrating round can land several hits in one simulation step.
export function confirmHit(kind) {
  if (game.hit > .09 && game.hitKind > kind) return
  const accent = game.hit <= .09 || kind > (game.hitKind || 0)
  game.hitKind = kind
  game.hit = kind === 2 ? .23 : .15
  if (!accent) return
  if (kind === 2) play(790,.14,.055,'triangle',195)
  else if (kind === 1) play(1470,.085,.052,'sine',820)
  else play(410,.045,.04,'triangle',140)
}

export function reportHit(byGuest,head,kill) {
  const kind = kill ? 2 : head ? 1 : 0
  if (!byGuest) return confirmHit(kind)
  const q = game.room
  q.hits = (q.hits || 0)+1
  if (q.hitKind == null || q.hitAt !== game.elapsed || kind > q.hitKind) q.hitKind = kind
  q.hitAt = game.elapsed
}
