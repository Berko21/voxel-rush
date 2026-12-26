import { active, combos } from '../balance/builds.js'
import { get, save } from '../engine/storage.js'

const runs = new WeakMap()
const session = new Map()

export function count(key) {
  const stored = get('combo.' + key, 0)
  // Before the encyclopedia, a discovered secret was stored as true.
  const n = stored === true ? 1 : Number.isSafeInteger(stored) ? stored : 0
  return Math.max(session.get(key) || 0, n)
}

export function observe(p) {
  if (!p || p.practice) return
  if (!runs.has(p)) runs.set(p, { active: new Set(), pending: [], until: 0 })
  const run = runs.get(p)
  for (const c of combos) {
    if (!active(p, c.key)) {
      run.active.delete(c.key)
      continue
    }
    if (run.active.has(c.key)) continue
    run.active.add(c.key)
    const n = count(c.key)
    if (!n) run.pending.push(c)
    session.set(c.key, n + 1)
    save('combo.' + c.key, n + 1)
  }
}

export function discovery(p, time) {
  const run = runs.get(p)
  if (!run || (!run.current && !run.pending.length)) return
  if (time >= run.until) {
    run.current = run.pending.shift()
    run.until = run.current ? time + 3 : 0
  }
  return run.current
}
