import { blocked } from './city.js'
const { floor } = Math
export function supply(loot, houses, w, r = Math.random) {
  if ((w - 1) % 3) return
  const homes = houses.filter((h) => !loot.some((o) => o.home === h.id))
  let count = loot.filter((o) => o.k === 0).length
  while (count < 4 && homes.length) {
    const h = homes.splice(floor(r() * homes.length), 1)[0]
    const x = h.x + (r() - 0.5) * (h.w * 2 - 4),
      z = h.z + (r() - 0.5) * (h.d * 2 - 4)
    if (!blocked(x, z, 0.6)) {
      loot.push({ x, z, k: 0, home: h.id })
      count++
    }
  }
}
