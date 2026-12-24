import { active } from '../balance/builds.js'
import { armorLimit, level } from '../balance/perks.js'
import { tuning } from '../balance/epic.js'

export function healPlayer(p, amount) {
  if (p.hp <= 0 || !amount) return 0
  const gain = Math.min(amount, p.max - p.hp)
  p.hp += gain
  const rank = level(p, 'overflow')
  if (rank && gain < amount && p.armor < armorLimit(p)) {
    const credit = (p.excessArmor || 0) + (amount - gain) * (active(p, 'titan') ? 1 : tuning.excess[rank - 1])
    p.armor = Math.min(armorLimit(p), p.armor + Math.floor(credit))
    p.excessArmor = credit % 1
  }
  return gain
}
