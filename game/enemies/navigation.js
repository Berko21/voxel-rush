import { brokenProps, props, blocked, clear, move, edge } from '../maps/city.js'
import { radius } from '../balance/enemies.js'
const { max, hypot, floor, sin, cos, PI } = Math
const side = edge * 2,
  N = side * side,
  wall = new Uint8Array(N),
  fifo = new Int32Array(N)
const paths = new WeakMap()
let dist = new Int32Array(N)
const idx = (x, z) => floor(x + edge) + floor(z + edge) * side,
  X = (i) => (i % side) - edge + 0.5,
  Z = (i) => floor(i / side) - edge + 0.5
const steps = [-1, 1, -side, side]
for (let i = 0; i < N; i++) wall[i] = Number(blocked(X(i), Z(i), 0.86))

let layout = 0
export function field(p) {
  // Refresh only the cells around objects that changed since the last path search.
  if (layout !== brokenProps) {
    for (const o of props) {
      if (floor(layout / o.bit) % 2 === floor(brokenProps / o.bit) % 2) continue
      for (let x = floor(o.x - o.w - 1); x <= o.x + o.w + 1; x++)
        for (let z = floor(o.z - o.d - 1); z <= o.z + o.d + 1; z++) {
          if (x < -edge || x >= edge || z < -edge || z >= edge) continue
          const i = idx(x, z)
          wall[i] = Number(blocked(X(i), Z(i), .86))
        }
    }
    layout = brokenProps
  }
  const goal = idx(p.x, p.z)
  let cache = paths.get(p)
  if (!cache) {
    cache = { goal: -1, dist: new Int32Array(N) }
    paths.set(p, cache)
  }
  dist = cache.dist
  if (goal === cache.goal && cache.layout === layout) return
  cache.layout = layout
  cache.goal = goal
  let k = goal
  if (wall[k]) {
    let best = Infinity
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        const n = k + i + j * side
        if (n < 0 || n >= N || wall[n]) continue
        let v = hypot(X(n) - p.x, Z(n) - p.z)
        if (v < best && clear(p.x, p.z, X(n), Z(n), 0.29)) {
          best = v
          goalNode = n
        }
      }
    if (best < Infinity) k = goalNode
  }
  dist.fill(1e6)
  dist[k] = 0
  fifo[0] = k
  let tail = 1
  for (let j = 0; j < tail; j++) {
    const a = fifo[j]
    for (let l = 0; l < 4; l++) {
      const b = a + steps[l]
      if (!wall[b] && dist[b] > dist[a] + 1) {
        dist[b] = dist[a] + 1
        fifo[tail++] = b
      }
    }
  }
}
let goalNode
export function spawnPoint(p, others, t, r = Math.random, bearing = r() * PI * 2, players = [p]) {
  // Search the assigned sector first. Widen the arc near buildings and map edges.
  for (let j = 0; j < 192; j++) {
    const a = bearing + (r() - .5) * (j < 24 ? .86 : PI * 2)
    const d = 18 + r() * 10
    const x = p.x + sin(a) * d, z = p.z + cos(a) * d
    if (blocked(x, z, max(.94, radius[t])) || dist[idx(x, z)] > 9999) continue
    if (players.some(v => v.hp > 0 && hypot(v.x - x, v.z - z) < 18)) continue
    if (others.some(o => hypot(o.x - x, o.z - z) < (t > 2 ? 3.5 : 1.9))) continue
    return { x, z }
  }
  return null
}
export function steer(o, p, dt, factor = 1) {
  const rad = radius[o.type]
  let dx = p.x - o.x,
    dz = p.z - o.z
  if (!clear(o.x, o.z, p.x, p.z, rad)) {
    const root = idx(o.x, o.z)
    let best = Infinity,
      candidate = -1
    for (let u = -2; u <= 2; u++)
      for (let v = -2; v <= 2; v++) {
        const n = root + u + v * side
        if (n < 0 || n >= N || wall[n] || dist[n] >= 1e6) continue
        const l = hypot(X(n) - o.x, Z(n) - o.z)
        const cost = dist[n] + l * 0.4 + hypot(X(n) - p.x, Z(n) - p.z) * 0.07
        if (l > 0.16 && cost < best && clear(o.x, o.z, X(n), Z(n), rad)) {
          best = cost
          candidate = n
        }
      }
    if (candidate >= 0) {
      dx = X(candidate) - o.x
      dz = Z(candidate) - o.z
    }
  }
  const s = (o.speed * factor * dt) / max(0.05, hypot(dx, dz))
  move(o, dx * s, dz * s, rad)
}
