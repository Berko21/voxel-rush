import { shade } from '../engine/graphics.js'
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
  D: '110101101101110',
  W: '101101111111101',
  Y: '101101010010010',
  Z: '111001010100111',
}

// Paint one quad per horizontal run of pixels. Local +u always reads left to right.
export function signboard(b, word, color, d) {
  for (let side = 0; side < 4; side++) {
    const point = (u, y) => {
      switch (side) {
        case 0: return [u, y, -d - 0.766]
        case 1: return [7.766, y, u]
        case 2: return [-u, y, d + 0.766]
        default: return [-7.766, y, -u]
      }
    }
    for (let i = 0; i < word.length; i++) {
      const glyph = letters[word[i]]
      for (let j = 0; j < 5; j++) {
        const y = 7.11 - j * 0.216
        for (let k = 0; k < 3; k++) {
          if (glyph[3 * j + k] !== '1') continue
          const x = (i * 4 + k + 0.5 - word.length * 2) * 0.24
          let right = x + 0.222
          while (k < 2 && glyph[3 * j + k + 1] === '1') {
            right += 0.24
            k++
          }
          b.quad([point(x, y - 0.209), point(x, y), point(right, y), point(right, y - 0.209)], color)
        }
      }
    }
  }
}

export function canopy(b, x, z, id, park) {
  const variant = (id + (x > 0 ? 2 : 0) + (z > 0 ? 1 : 0)) % 5
  const color = [0x3c6454, 0x265757, 0xa65632, 0x657545, 0x25645e][variant]
  const h = 4.45 + variant * 0.32
  b.hull(x, 0, z, [[0, 0.44, 0.42], [0.8, 0.31, 0.28], [h - 0.3, 0.11, 0.11, 0.15, 0.14]], 0x513c39, 6)
  if (variant === 1 || (park && variant === 4)) {
    for (let j = 0; j < 3; j++) {
      const width = 1.74 - j * 0.31
      b.hull(x, 2.14 + j * 1.22, z, [[0, 0, 0], [0.08, width, width], [2.87, 0, 0]], shade(color, 0.79 + j * 0.14), 8)
    }
  } else {
    b.gem(x + 0.16, h, z + 0.12, 1.48, 1.61, 1.43, color, 7)
    for (const s of [-1, 1]) {
      b.hull(x, 1.74, z, [[0, 0.185, 0.17], [h - 2, 0.094, 0.1, s * 0.99, s * 0.39]], 0x423339, 5)
      b.gem(x + s * 1.02, h - 0.88, z + s * 0.41, 1.13, 1.21, 1.22, shade(color, s < 0 ? 0.81 : 1.12), 6)
    }
  }
}

export function parkFloor(rect, id) {
  const color = id % 2 ? 0x8b7c71 : 0x727b85
  for (const s of [-1, 1]) {
    rect(s * 2.39, 0, 0.13, 20.42, 0xa2a39b, 0.034)
    rect(0, s * 2.39, 20.42, 0.13, 0xa2a39b, 0.034)
    for (const t of [-1, 1]) {
      rect(s * 5, t * 4, 3.48, 1.56, 0x213d37, 0.037)
      rect(s * 6, t * 6, 2.58, 2.58, 0x233831, 0.038)
    }
  }
  rect(0, 0, 4.7, 20.44, color, 0.039)
  rect(0, 0, 20.44, 4.7, color, 0.04)
  for (let j = -9; j <= 9; j += 1.5) {
    rect(j, 0, 0.035, 4.7, 0x434752, 0.043)
    rect(0, j, 4.7, 0.035, 0x434752, 0.043)
  }
}

const dark = 0x172234
export function car(b, x, z, color, id) {
  const wagon = id % 4 === 1 || id % 4 === 2
  b.hull(x, 0, z, [[0.27, 1.03, 2.17], [0.64, 1.16, 2.39], [1.04, 1.1, 2.37], [1.08, 0, 0]], color, 8)
  const middle = wagon ? 0.34 : 0.14
  const length = wagon ? 1.39 : 1.01
  b.hull(x, 0, z, [[1, 1.02, 1.78, 0, 0.16], [1.68, 0.93, length, 0, middle]], 0x273e54, 8)
  b(x, 1.72, z + middle, 1.77, 0.123, 2 * length * 0.95, color)
  b(x, 1.33, z + 0.21, 1.88, 0.67, 0.132, dark)
  for (const s of [-1, 1]) {
    b(x, 0.49, z + s * 2.18, 1.93, 0.23, 0.18, 0x222b37)
    b(x, 0.835, z + s * 2.21, 1.78, 0.28, 0.104, dark)
    b(x, 0.582, z + s * 2.28, 0.54, 0.14, 0.05, 0xb4b2a4)
    b(x + s * 1.04, 1.18, z - 0.85, 0.27, 0.15, 0.21, color)
    for (const t of [-1, 1]) {
      b(x + s * 0.68, 0.86, z + t * 2.276, 0.477, 0.182, 0.067, t === 1 ? 0xff4228 : 0xffefc6, 1)
      // Wheel profiles lie in the YZ plane. The body covers the inside faces.
      const center = z + t * 1.38
      for (let i = 0; i < 8; i++) {
        const point = (k, r, u) => {
          const angle = -s * (k + 0.5) * Math.PI / 4
          return [x + s * u, 0.445 + Math.sin(angle) * r, center + Math.cos(angle) * r]
        }
        b.quad([point(i, 0.46, 0.78), point(i + 1, 0.46, 0.78), point(i + 1, 0.46, 1.103), point(i, 0.46, 1.103)], dark)
        b.quad([point(i, 0.46, 1.103), point(i + 1, 0.46, 1.103), point(i + 1, 0.24, 1.103), point(i, 0.24, 1.103)], 0x1e2430)
        b.quad([point(i, 0.24, 1.103), point(i + 1, 0.24, 1.103), point(i + 1, 0, 1.103), point(i, 0, 1.103)], i % 2 ? 0x888c90 : 0x545f69)
      }
    }
  }
}

export function streetDetails(b, id, park, d, accent) {
  const ground = (x, z, w, l, c, h = 0.049) => b(x, h - 0.005, z, w, 0.01, l, c, 2)
  for (const s of [-1, 1]) {
    const p = s * 9.31
    b(p, 2.84, p, 0.31, 0.89, 0.32, dark)
    b(p, 2.8, p, 0.34, 0.25, 0.35, park ? 0x80ffce : accent, 1)
    b(p, 4.24, p, 0.42, 0.27, 0.42, 0x4c5362)
    b(p + s * 0.52, 4.965, p, 1.49, 0.1, 0.51, 0x4d586a)
    ground(s * 8.53, -s * 8.51, 1.64, 1.64, 0x34343c)
    for (let j = -2; j <= 2; j++) {
      ground(s * 8.53 + j * 0.242, -s * 8.51, 0.097, 1.38, 0x1b232d, 0.052)
    }
    ground(s * 10.78, s * 7.83, 0.51, 1.37, dark, 0.023)
    for (let j = -3; j <= 3; j++) ground(s * 10.78, s * 7.83 + j * 0.163, 0.464, 0.052, 0x636572, 0.027)
    if (!park) {
      for (const t of [-1, 1]) {
        ground(s * 4.63, t * d, 4.79, 1.44, 0x383643)
        ground(s * 7, t * (d / 2 + 1.16), 1.29, d - 2.29, 0x383643)
      }
      // Short broken reflections below each awning.
      for (let j = 0; j < 13; j++) {
        const u = Math.sin(j * 34 + id) * 0.56, length = 0.43 + 1.53 * (0.5 + 0.5 * Math.cos(j * 13 + id))
        const tint = shade(accent, 0.38 + 0.31 * (0.5 + 0.5 * Math.sin(j * 8)))
        ground(u, s * (d + 0.54 + j * 0.21), length, 0.081, tint, 0.051)
        ground(s * (7.54 + j * 0.21), u, 0.081, length, tint, 0.051)
      }
      ground(s * 2.03, 0, 0.103, 2 * d, 0xb89661)
      ground(0, s * 2.03, 14, 0.103, 0xb89661)
      for (let i = 0; i < 4; i++) {
        ground(s * (2.85 + i * 1.02), 0, 0.46, 0.082, 0xd3be97)
        ground(0, s * (2.65 + i * 0.86), 0.082, 0.46, 0xd3be97)
      }
    } else {
      for (let k = -3; k <= 3; k++) {
        ground(s * 2.33, k * 2.86, 0.11, 0.59, 0x88ffe2, 0.051)
        ground(k * 2.86, s * 2.33, 0.59, 0.11, 0x88ffe2, 0.051)
      }
      for (const t of [-1, 1]) {
        for (let j = 0; j < 5; j++) {
          const x = s * (3.22 + j * 0.76), z = t * (7.72 + 0.56 * Math.sin(j + id))
          b.gem(x, 0.23, z, 0.58, 0.32 + (j % 2) * 0.14, 0.69, (j + id) % 3 ? 0x366047 : 0x76823b, 5)
        }
        for (let i = -2; i <= 2; i++) {
          ground(s * 5, t * 4 + i * 0.177, 2.98, 0.142, id % 2 ? 0xaa6a42 : 0x698073, 0.712)
          const x = s * 6 + i * 0.282, z = t * 6.72
          for (let j = 0; j < 3; j++) {
            const a = x + (j - 1) * 0.085, y = 0.22 + (i * i + j) % 3 * 0.12
            b.quad([[a - 0.085, 0.038, z], [a + 0.058, y, z + 0.09], [a + 0.12, y, z + 0.09], [a + 0.085, 0.038, z]], 0x6f854a)
          }
        }
      }
    }
  }
  if (id % 3 !== 1) {
    const s = id % 2 ? -1 : 1, x = s * 11.75, z = s * 5
    for (let i = 0; i < 3; i++) b(x, 0.765 + i * 0.055, z - 2.28, 0.81, 0.021, 0.036, 0x718092)
    for (const k of [-1, 1]) {
      b(x + k * 1.039, 0.75, z + 0.1, 0.037, 0.072, 1.79, 0x4d586a)
      b(x + k * 1.042, 0.936, z + 0.62, 0.061, 0.058, 0.26, 0xb0b0aa)
    }
    if (id % 4 === 0) b(x, 1.858, z, 0.78, 0.164, 0.28, 0xffc559, 1)
  }
}

// Thin metal plates mounted on the inside of the original boundary.
export function perimeter(b, axis, s) {
  function stripe(u, y, w, h, color, tilt = 0, inset = 0.04) {
    const pos = (a, c) => {
      const t = (axis ? -s : s) * (u + a + c * tilt)
      return axis ? [s * (84 - inset), y + c, t] : [t, y + c, s * (84 - inset)]
    }
    b.quad([pos(-w, -h), pos(-w, h), pos(w, h), pos(w, -h)], color)
  }
  for (let i = -77; i <= 77; i += 14) {
    stripe(i, 1.45, 6.94, 1.32, 0x4b5566)
    stripe(i, 1.58, 6.92, 0.32, 0x1b2535, 0, 0.075)
    stripe(i, 2.63, 0.53, 0.078, 0xffad4c, 0, 0.083)
    for (const s of [-1, 1]) {
      stripe(i + s * 6.66, 1.4, 0.132, 1.39, 0x293548, 0, 0.084)
      for (let k = 0; k < 3; k++) stripe(i + s * (0.88 + k * 0.69), 1.58, 0.185, 0.306, 0xc98d4c, 0.57, 0.092)
    }
  }
}
