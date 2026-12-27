import { healPlayer } from '../upgrades/healing.js'
import { active } from '../balance/builds.js'
import { aid, shareAmmo } from '../upgrades/team.js'
import { armorLimit, bonus, factor, level, magazine } from '../balance/perks.js'
import { guns } from '../balance/weapons.js'
import { play } from '../engine/audio.js'
import { hypot, max, min } from '../engine/math.js'
import { game } from '../engine/state.js'
import { clear } from '../maps/city.js'
import { note } from '../ui/dom.js'

export function collect(o, dt, allyAmmo) {
  if (o.fall > 0 || (o.k === 0 && game.event === 'vampire' && !game.rest))
    return o.home != null || (o.life -= dt) > 0
  const inside = hypot(o.x - game.p.x, o.z - game.p.z) < (active(game.p, 'vacuum') ? 6 : 1.72 + bonus(game.p, 'magnet')) && clear(o.x, o.z, game.p.x, game.p.z, 0.1)
  if (inside && o.k === 3) {
    game.ammo.forEach((a,i) => {
      const mag = magazine(game.p, guns[i])
      a[1] = max(a[1], min(mag * 8, a[1] + 2 * mag))
    })
    game.p.armor = min(armorLimit(game.p), game.p.armor + 35)
    game.p.grenades = min(4, game.p.grenades + 2)
    note('Ящик · броня, гранаты и боезапас')
    return false
  }
  if (
    inside &&
    (o.k === 1 || (o.k === 0 && !level(game.p, 'contract') && game.p.hp < game.p.max) || (o.k === 2 && game.p.grenades < 4))
  ) {
    if (o.k === 1) {
      if (game.ammo.slice(0, 2).every((a, i) => a[1] >= magazine(game.p, guns[i]) * 8)) return (o.life -= dt) > 0
      const amounts = game.ammo.map((a, i) => {
        const mag = magazine(game.p, guns[i])
        const gained = max(0, min(mag, mag * 8 - a[1]))
        a[1] += gained
        return gained
      })
      shareAmmo(game.p, amounts, allyAmmo)
      note('+1 магазин для каждого автомата')
    } else if (o.k === 2) {
      game.p.grenades++
      note('+1 граната')
    } else {
      const heal = healPlayer(game.p, Math.round(22 * factor(game.p, 'medic')))
      if (level(game.p, 'medicTeam')) aid(game.p, heal / 2)
      note('+' + heal + ' HP')
    }
    play(460, 0.13, 0.045, 'triangle', 900)
    return false
  }
  return o.home != null || (o.life -= dt) > 0
}
