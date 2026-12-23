import { drawBlock21 } from '../assets/block21.js'
import { lampX, lampZ } from '../engine/lighting.js'
import { model, shade } from '../engine/graphics.js'
const { abs, cos, sin, max, hypot, floor, ceil } = Math
export const edge = 84,
  houses = [],
  obstacles = [],
  chunks = []
const bins = new Map(),
  gridKey = (x, z) => floor(x / 5) + 100 * floor(z / 5)
let seed = 4928
const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
function solid(x, z, w, d, h = 6) {
  const item = { x, z, w: w / 2, d: d / 2, h }
  obstacles.push(item)
  for (let i = floor((x - w / 2 - 2) / 5); i <= floor((x + w / 2 + 2) / 5); i++)
    for (let j = floor((z - d / 2 - 2) / 5); j <= floor((z + d / 2 + 2) / 5); j++) {
      let k = i + 100 * j
      if (!bins.has(k)) bins.set(k, [])
      bins.get(k).push(item)
    }
}
export function blocked(x, z, r = 0, y = 0) {
  if (abs(x) + r >= edge || abs(z) + r >= edge) return true
  const bucket = bins.get(gridKey(x, z))
  if (bucket)
    for (const a of bucket) if (y < a.h && abs(a.x - x) < a.w + r && abs(a.z - z) < a.d + r) return true
  return false
}
export function clear(x, z, a, b, r = 0, y = 0, end = y) {
  const n = ceil(hypot(a - x, b - z) / 0.34)
  for (let j = 1; j < n; j++)
    if (blocked(x + ((a - x) * j) / n, z + ((b - z) * j) / n, r, y + ((end - y) * j) / n)) return false
  return true
}
export function move(o, dx, dz, r) {
  if (!blocked(o.x + dx, o.z, r)) o.x += dx
  if (!blocked(o.x, o.z + dz, r)) o.z += dz
}
const letters = {
  A: '010101111101101',
  B: '110101110101110',
  C: '111100100100111',
  E: '111100110100111',
  F: '111100110100100',
  G: '111100101101111',
  H: '101101111101101',
  I: '111010010010111',
  K: '101101110101101',
  L: '100100100100111',
  M: '101111111101101',
  N: '101111111111101',
  O: '111101101101111',
  P: '111101111100100',
  R: '110101110101101',
  S: '111100111001111',
  T: '111010010010010',
  U: '101101101101111',
  V: '101101101101010',
  X: '101101010101101',
  Z: '111001010100111',
}
const signs = [
  'CAFE',
  'HOTEL',
  'BAR',
  'MARKET',
  'BANK',
  'CLUB',
  'PIZZA',
  'METRO',
  'RUSH',
  'KINO',
  'POST',
  'SHOP',
]
const paints = [0x874f42, 0x957862, 0x336265, 0x764550, 0x536180, 0x50415a, 0x84694f, 0x395567]
const neon = [0x72f9fd, 0xffbf4b, 0xff537c, 0xffe99e]
function lot(x, z, id) {
  const park = [2, 9, 12, 23, 26, 33].includes(id),
    w = 7,
    d = id % 3 ? 7 : 6,
    floors = 1 + floor(rng() * 3)
  let col = paints[(id * 3 + floor(id / 6)) % 8],
    accent = neon[id % 4],
    word = signs[(id + floor(id / 6) * 3) % signs.length]
  if (!park) houses.push({ x, z, w, d, id })
  let fallback
  function buildHouse(b) {
    for (let axis = 0; axis < 2; axis++)
      for (let s of [-1, 1]) {
        const half = axis ? d : w,
          out = axis ? w : d
        const wall = (a, y, l, u, h, t, c, style = 0) =>
          axis ? b(s * (out + l), y, a, t, h, u, c, style) : b(a, y, s * (out + l), u, h, t, c, style)
        for (const k of [-1, 1]) {
          let span = half - 2.35,
            at = k * (half + 2.35) * 0.5
          if (axis) solid(x + s * out, z + at, 0.55, span)
          else solid(x + at, z + s * out, span, 0.55)
          wall(at, 2.75, 0, span, 5.5, 0.55, col)
          wall(at, 0.43, 0, span, 0.78, 0.62, 0x483e52)
          wall(at, 2.54, 0, span - 0.88, 2.66, 0.61, 0x252940)
          wall(at, 2.54, 0, span - 1.14, 2.36, 0.64, id % 3 ? 0x3a536d : 0x76495e)
          wall(at, 2.5, 0, 0.13, 2.55, 0.68, 0x1e2c3d)
          wall(at, 3.44, 0, span - 1.09, 0.13, 0.68, 0xa78984)
          wall(k * 2.42, 2.42, 0, 0.24, 4.8, 0.81, 0x24243e)
          wall(k * 2.42, 4.2, 0, 0.14, 1.12, 0.84, accent, 1)
          wall(at, 1.13, 0, span - 0.6, 0.18, 0.89, 0xc9ad95)
        }
        wall(0, 5.15, 0, 4.78, 0.7, 0.56, col)
        wall(0, 5.53, 0, half * 2 + 0.75, 0.38, 1.04, 0x332f46)
        wall(0, 5.79, 0, half * 2 + 0.82, 0.12, 0.89, accent, 1)
        wall(0, 4.93, 0.75, 5.4, 0.23, 1.32, 0x313049)
        wall(0, 4.97, 1.41, 5.42, 0.17, 0.065, accent, 1)
        wall(0, 4.89, -0.34, 3.15, 0.18, 0.05, 0x6fffd6, 1)
        if (!axis) {
          wall(0, 6.89, 0.59, word.length * 1.14 + 0.61, 1.94, 0.4, 0x27263d)
          for (let j = 0; j < word.length; j++) {
            const bits = letters[word[j]]
            for (let k = 0; k < 15; k++)
              if (bits[k] === '1')
                wall(
                  -s * ((j - word.length / 2) * 4 + (k % 3) + 0.98) * 0.28,
                  7.45 - floor(k / 3) * 0.28,
                  0.83,
                  0.284,
                  0.282,
                  0.12,
                  accent,
                  1,
                )
          }
        }
        for (let j = 0; j < floors; j++) {
          let h = 7.7 + j * 3.65
          wall(0, h, 0, 2 * half + 0.42, 3.69, 0.42, shade(col, 0.89))
          for (let i = -2; i <= 2; i++) {
            const a = i * 2.35
            wall(a, h, 0.23, 1.69, 2.14, 0.17, 0x282940)
            wall(a, h, 0.34, 1.4, 1.84, 0.08, rng() < 0.36 ? 0xffb359 : 0x20354e, 1)
            wall(a, h, 0.4, 0.09, 1.91, 0.06, 0x302942)
            wall(a, h - 0.99, 0.38, 1.88, 0.18, 0.49, 0xecd2a3)
          }
        }
      }
    b(0, 5.7, 0, 2 * w, 0.32, 2 * d, 0x46384c)
    b(0, 5.49, 0, 4, 0.09, 0.38, 0xffdfae, 1)
    const high = 5.92 + floors * 3.65
    b(0, high, 0, w * 2 + 1, 0.6, d * 2 + 1, 0x393346)
    b(0, high + 0.42, 0, w * 2 + 0.6, 0.28, d * 2 + 0.6, 0xd6ae90)
    b(-2, high + 1.3, 1, 4, 2, 3, 0x696279)
    b(-2, high + 3, 1, 0.18, 5, 0.18, 0x3b3244)
    b(-2, high + 5.5, 1, 0.36, 0.36, 0.36, 0xff3451, 1)
  }
  const mesh = model((b) => {
    const rect = (x, z, w, d, c, y = 0.018) => b(x, y - 0.005, z, w, 0.01, d, c, 2)
    function tree(a, c) {
      solid(x + a, z + c, 0.72, 0.72, 5)

      b.hull(
        a,
        0,
        c,
        [
          [0, 0.52, 0.46],
          [1, 0.29, 0.32],
          [3.6, 0.16, 0.15],
        ],
        0x513834,
        6,
      )
      const leaf = id % 3 === 1 ? 0x943b27 : 0x216051
      b.gem(a, 3.25, c, 1.9, 1.67, 1.7, leaf, 7)
      b.gem(a - 0.59, 4.45, c, 1.38, 1.48, 1.2, shade(leaf, 1.18), 6)
    }
    rect(0, 0, 28.01, 28.01, 0x283344, 0)
    for (let v = 0; v < 2; v++)
      for (let j = -12; j <= 12; j += 4) {
        let l = v ? -14 : j,
          k = v ? j : -14
        rect(l, k, v ? 0.16 : 2, v ? 2 : 0.16, 0xf1b35b, 0.008)
        for (let side of [-1, 1])
          rect(
            l + (v ? side * 3 : 0),
            k + (v ? 0 : side * 3),
            v ? 0.085 : 3.96,
            v ? 3.96 : 0.085,
            0xb7abb0,
            0.009,
          )
      }
    for (let i = -2; i <= 2; i++)
      for (let v of [-1, 1]) {
        rect(i * 0.99, 11.85 * v, 0.59, 1.3, 0xdac9b4, 0.012)
        rect(11.85 * v, i * 0.99, 1.3, 0.59, 0xdac9b4, 0.012)
      }
    rect(0, 0, 20.9, 20.9, 0x8891a1)
    rect(0, 0, 20.5, 20.5, park ? 0x668354 : 0x575767, 0.026)
    for (let j = -9; j <= 9; j += 2) {
      rect(j, 0, 0.033, 20.4, park ? 0x658652 : 0x756d73, 0.03)
      rect(0, j, 20.4, 0.033, park ? 0x658652 : 0x756d73, 0.03)
    }
    if (!park) {
      rect(-1, 1, w * 2 + 3, d * 2 + 3, 0x6d6471, 0.034)
      rect(0, 0, 2 * w, 2 * d, 0x5d5260, 0.038)
      rect(0, 0, 4.45, 2 * d, 0x897b77, 0.04)
      rect(0, 0, 2 * w, 4.45, 0x897b77, 0.041)
      // Build the fallback even when a GLB is available. It registers the same
      // collision walls and consumes the same random sequence for later lots.
      if (id === 21) fallback = model(buildHouse)
      else buildHouse(b)
    } else {
      rect(0, 0, 4.8, 20, 0xbf9972, 0.035)
      rect(0, 0, 20, 4.8, 0xbf9972, 0.036)
      for (let k of [-1, 1])
        for (let j of [-1, 1]) {
          tree(k * 6, j * 6)
          b(k * 5, 0.38, j * 4, 3, 0.68, 1, 0x38704c)
          solid(x + k * 5, z + j * 4, 3, 1, 0.73)
        }
      for (let i = 0; i < 30; i++)
        rect((rng() - 0.5) * 19, (rng() - 0.5) * 19, 0.24, 0.24, 0xecc469, 0.039)
    }
    tree(-8.53, 8.51)
    tree(8.53, -8.51)
    for (let k of [-1, 1]) {
      let u = k * lampZ,
        v = k * lampZ
      b(u, 2.45, v, 0.28, 4.9, 0.28, 0x28283b)
      b(u, 0.4, v, 0.54, 0.8, 0.54, 0x353146)
      b(u + k * 0.52, 4.92, v, 1.42, 0.28, 0.46, 0x212938)
      b(k * lampX, 4.75, v, 0.73, 0.12, 0.41, 0xffefb9, 1)
      b(u, 1.03, v, 0.29, 0.066, 0.29, 0xffb555, 1)
      b(u, 1.18, v, 0.29, 0.035, 0.29, 0xe89744, 1)
      solid(x + u, z + v, 0.45, 0.45, 5)
    }
    if (id % 3 !== 1) {
      const a = id % 2 ? -11.75 : 11.75,
        c = id % 2 ? -5 : 5,
        paint = [0xeb9b36, 0x377c98, 0xd6554e, 0xcad4da][id % 4]
      solid(x + a, z + c, 2.14, 4.4, 1.83)
      rect(a - 0.13, c + 0.16, 2.61, 4.9, 0x2a2b3b, 0.024)
      b.hull(
        a,
        0,
        c,
        [
          [0.3, 0.99, 2.2],
          [0.72, 1.12, 2.35],
          [1.12, 1.02, 2.24],
          [1.15, 0, 0],
        ],
        paint,
        8,
      )
      b.hull(
        a,
        0,
        c,
        [
          [1, 1, 1.95],
          [1.73, 0.92, 1.39, 0, -0.21],
        ],
        0x2c4354,
        8,
      )
      for (const side of [-1, 1]) {
        b(a, 0.57, c + side * 2.2, 1.86, 0.19, 0.21, 0x1e2833)
        b(a, 0.85, c + side * 2.26, 0.75, 0.2, 0.11, 0x131c29)
        b(a, 0.62, c + side * 2.325, 0.46, 0.106, 0.02, 0x8294a1)
        for (let i = 0; i < 3; i++) b(a, 0.79 + i * 0.06, c + side * 2.325, 0.67, 0.019, 0.014, 0x586578)
        b(a + side * 0.99, 1.34, c + 0.76, 0.29, 0.134, 0.21, paint)
      }
      b(a, 1.76, c - 0.23, 1.94, 0.18, 2.6, paint)
      b(a, 1.38, c - 0.15, 1.86, 0.67, 0.18, paint)
      for (let u of [-1, 1])
        for (let v of [-1, 1]) {
          b(a + u * 0.98, 0.42, c + v * 1.35, 0.3, 0.82, 0.87, 0x242537)
          b(a + u * 1.01, 0.42, c + v * 1.35, 0.31, 0.43, 0.46, 0x8f94a5)
          b(a + u * 0.7, 0.84, c + v * 2.19, 0.49, 0.27, 0.08, v === 1 ? 0xff3c34 : 0xffefba, 1)
        }
    }
  })
  chunks.push({ x, z, mesh, accent, park, d, id, fallback })
}
for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) lot(a * 28 - 70, b * 28 - 70, a * 6 + b)
const horizon = model((b) => {
  for (let k of [-1, 1])
    for (let j = 0; j < 2; j++) {
      b(j ? k * 84.5 : 0, 1.36, j ? 0 : k * 84.5, j ? 1 : 169, 3, j ? 169 : 1, 0x534456)
      b(j ? k * 84.5 : 0, 2.89, j ? 0 : k * 84.5, j ? 1.03 : 169, 0.16, j ? 169 : 1.03, 0xff9d43)
      for (let i = -84; i <= 84; i += 8) {
        let h = 5 + rng() * 19
        b(j ? k * 94 : i, h / 2, j ? i : k * 94, 7, h, 7, 0x665779)
      }
    }
})
const sky = model((b) => {
  b.gem(13, 34, 100, 6.1, 6.1, 6.1, 0xc7e7ff, 14, true)
  for (let i = 0; i < 21; i++)
    b.gem(
      sin(i * 2.4) * 84,
      32 + rng() * 19,
      cos(i * 2.4) * 84,
      10 + rng() * 19,
      1.4,
      7,
      i % 2 ? 0x213445 : 0x24394c,
      6,
      true,
    )
})
export function city(draw, p) {
  draw(sky, p.x, 0, p.z)
  draw.halo?.(p.x + 13, 34, p.z + 100, 27, '#61bdff', 0.59)
  draw(horizon)
  const f = cos(p.yaw),
    s = sin(p.yaw),
    t = (innerWidth / innerHeight) * 0.8
  for (const part of chunks) {
    const a = part.x - p.x,
      b = part.z - p.z,
      z = a * s + b * f,
      distance = hypot(a, b)
    if (z < -21 || distance > 78) continue
    if (abs(p.pitch) < 0.65 && abs(a * f - b * s) > max(0, z) * t + 23 * (1 + t)) continue
    draw(part.mesh, part.x, 0, part.z)
    if (part.fallback) drawBlock21(draw, part, distance)
    if (draw.halo && a * a + b * b < 42 * 42) {
      if (part.id % 3 !== 1) {
        const sign = part.id % 2 ? -1 : 1
        const cx = part.x + sign * 11.75,
          cz = part.z + sign * 5
        const end = p.z < cz ? -1 : 1
        if (abs(p.z - cz) > 2.33)
          for (const offset of [-0.7, 0.7])
            draw.halo(
              cx + offset,
              0.84,
              cz + end * 2.35,
              1.37,
              end < 0 ? '#ffeab7' : '#ff3723',
              0.8,
              clear,
            )
      }
      for (const side of [-1, 1]) {
        const lx = part.x + side * lampX,
          lz = part.z + side * lampZ
        draw.halo(lx, 4.7, lz, 2.9, '#ff8727', 0.85, clear)
        draw.halo(lx, 4.7, lz, 0.94, '#fff2bc', 0.87, clear)
        if (!part.park && -b * side > part.d) {
          draw.halo(
            part.x,
            4.6,
            part.z + side * (part.d + 1.45),
            3.4,
            '#' + part.accent.toString(16),
            0.38,
            clear,
          )
        }
      }
    }
  }
}
