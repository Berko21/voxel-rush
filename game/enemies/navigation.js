import { blocked, clear, move, edge } from '../maps/city.js'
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

export function field(p) {
  const goal = idx(p.x, p.z)
  let cache = paths.get(p)
  if (!cache) {
    cache = { goal: -1, dist: new Int32Array(N) }
    paths.set(p, cache)
  }
  dist = cache.dist
  if (goal === cache.goal) return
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
export function spawnPoint(p, others, t, r = Math.random, initial = null) {
  let best = null,
    value = -Infinity
  for (let j = 0; j < 144; j++) {
    const a = p.yaw + (j === 0 && initial != null ? initial : r() * PI * 2),
      d = t >= 3 ? 9 + r() * 0.96 : 7.1 + r() * 2.85
    let x = p.x + sin(a) * d,
      z = p.z + cos(a) * d
    if (blocked(x, z, max(0.94, radius[t])) || dist[idx(x, z)] > 9999) continue
    if (others.some((o) => hypot(o.x - x, o.z - z) < (t > 2 ? 3.5 : 1.9))) continue
    const visible = clear(x, z, p.x, p.z, 0.05, 1.53)
    let score =
      (visible ? 5 : 0) + cos(a - p.yaw) * (t > 2 ? 2 : 0.28) + r() * 0.3 - dist[idx(x, z)] * 0.04
    if (j === 0 && initial != null && visible) return { x, z }
    if (score > value) {
      best = { x, z }
      value = score
    }
    if (j > 25 && best && value > 3) break
  }
  return best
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
