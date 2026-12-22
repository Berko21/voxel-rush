import { guns } from '../balance/weapons.js'
import { play } from '../engine/audio.js'
import { hypot, max, min } from '../engine/math.js'
import { game } from '../engine/state.js'
import { clear } from '../maps/city.js'
import { note } from '../ui/dom.js'

export function collect(o, dt) {
  const inside = hypot(o.x - game.p.x, o.z - game.p.z) < 1.72 && clear(o.x, o.z, game.p.x, game.p.z, 0.1)
  if (
    inside &&
    (o.k === 1 || (o.k === 0 && game.p.hp < game.p.max) || (o.k === 2 && game.p.grenades < 4))
  ) {
    if (o.k === 1) {
      if (game.ammo.every((a, i) => a[1] >= guns[i].mag * 8)) return (o.life -= dt) > 0
      game.ammo.forEach((a, i) => (a[1] = max(a[1], min(guns[i].mag * 8, a[1] + guns[i].mag))))
      note('+1 магазин для каждого оружия')
    } else if (o.k === 2) {
      game.p.grenades++
      note('+1 граната')
    } else {
      const heal = min(22, game.p.max - game.p.hp)
      game.p.hp += heal
      note('+' + heal + ' HP')
    }
    play(460, 0.13, 0.045, 'triangle', 900)
    return false
  }
  return o.home != null || (o.life -= dt) > 0
}
