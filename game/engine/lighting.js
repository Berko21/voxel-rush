// The street grid repeats every 28 metres. Bake one block once for both renderers.
// RGB adds reflected light in display space. Alpha holds diffuse light and occlusion.
export const tileSize = 512
export const lampX = 10.15,
  lampZ = 9.31
export function bakeStreet() {
  const data = new Uint8ClampedArray(tileSize * tileSize * 4)
  let seed = 753
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const { abs, min, max, sin } = Math
  const sq = (x) => x * x
  for (let j = 0, i = 0; j < tileSize; j++) {
    const z = ((j + 0.5) * 28) / tileSize - 14
    const ripple = (random() - 0.5) * 0.38
    for (let k = 0; k < tileSize; k++, i += 4) {
      const x = ((k + 0.5) * 28) / tileSize - 14
      const ax = abs(x),
        az = abs(z)
      const road = min(1, max(0, (max(ax, az) - 10.45) * 10))
      const sign = x + z < 0 ? -1 : 1
      const dx = x - sign * lampX,
        dz = z - sign * lampZ
      const grain = random()
      const wet =
        0.5 +
        0.5 * sin(x * 2.24 + sin(z * 4.49) + sin(x * 0.9 - z * 1.8)) * sin(z * 1.12 + sin(x * 2.24))
      const gloss = (0.25 + grain * 0.46) * (0.12 + wet * wet * 1.52)
      const pool = sq(max(0, 1 - (dx * dx + dz * dz) / 36))
      const streak = max(0, 1 - abs(dx + ripple) * 0.85) * max(0, 1 - abs(dz) / 7)
      const cross = max(0, 1 - abs(dz + ripple) * 0.85) * max(0, 1 - abs(dx) / 7)
      const warm = pool * (0.77 + grain * 0.16) + gloss * max(streak, cross) * 1.35
      const curb = min(abs(ax - 10.5), abs(az - 10.5))
      const cool = road * (0.12 + gloss * (0.48 + 0.62 / (1 + curb * curb)))
      const trunk = sq(ax - 8.53) + sq(az - 8.51)
      const shade =
        x * z < 0
          ? 0.65 * max(0, 1 - trunk / 4)
          : 0.8 * max(0, 1 - (sq(ax - 9.31) + sq(az - 9.31)) / 0.6)
      const occlusion = (1 - shade) * (1 - 0.35 * max(0, 1 - curb * 4))
      data[i] = occlusion * (164 * warm + 26 * cool)
      data[i + 1] = occlusion * (91 * warm + 61 * cool)
      data[i + 2] = occlusion * (35 * warm + 92 * cool)
      data[i + 3] = occlusion * (197 + grain * 31 - road * 54)
    }
  }
  return data
}

// Rasterize the visible ground only. Depth rejects walls and objects in front of it.
export function shadeStreet(pixels, depth, light, width, height, F, px, py, pz, c, s, C, S) {
  for (let j = 0; j < height; j++) {
    const v = (height * 0.5 - j) / F
    const down = -S - C * v
    if (down <= 0) continue
    const d = py / down
    if (d > 48) continue
    const fade = Math.min(1, (48 - d) / 31)
    const forward = d * (C - v * S)
    const step = d / F
    let x = px + s * forward - width * 0.5 * c * step,
      z = pz + c * forward + width * 0.5 * s * step
    const lo = down / (py + 0.015),
      hi = down / (py - 0.056)
    for (let i = j * width, end = i + width; i < end; i++, x += c * step, z -= s * step) {
      const inv = depth[i]
      if (inv < lo || inv > hi) continue
      const u = Math.floor((x * tileSize) / 28) & (tileSize - 1)
      const w = Math.floor((z * tileSize) / 28) & (tileSize - 1)
      const t = (w * tileSize + u) * 4
      const a = 1 + (light[t + 3] / 255 - 1) * fade
      const col = pixels[i]
      pixels[i] =
        0xff000000 |
        Math.min(255, (col & 255) * a + light[t] * fade) |
        (Math.min(255, ((col >> 8) & 255) * a + light[t + 1] * fade) << 8) |
        (Math.min(255, ((col >> 16) & 255) * a + light[t + 2] * fade) << 16)
    }
  }
}

// Low-resolution glow sprites stay separate from the HUD and require no GPU readback.
export function makeHalos(root) {
  const veil = document.createElement('canvas')
  veil.style.cssText = 'position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen'
  root.append(veil)
  const ctx = veil.getContext('2d')
  const sprites = new Map()
  function draw(x, y, radius, color, opacity) {
    if (!sprites.has(color)) {
      const tile = document.createElement('canvas')
      tile.width = tile.height = 128
      const pen = tile.getContext('2d'),
        g = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
      for (const [r, a] of [
        [0, 'ff'],
        [0.09, 'b0'],
        [0.24, '58'],
        [0.54, '20'],
        [1, '00'],
      ])
        g.addColorStop(r, color + a)
      pen.fillStyle = g
      pen.fillRect(0, 0, 128, 128)
      sprites.set(color, tile)
    }
    ctx.globalAlpha = opacity
    ctx.drawImage(sprites.get(color), x - radius, y - radius, 2 * radius, 2 * radius)
  }
  function clear(width, height) {
    const scale = Math.min(1, 360 / width)
    if (veil.width !== Math.ceil(width * scale) || veil.height !== Math.ceil(height * scale)) {
      veil.width = Math.ceil(width * scale)
      veil.height = Math.ceil(height * scale)
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.globalCompositeOperation = 'lighter'
  }
  return { draw, clear }
}
