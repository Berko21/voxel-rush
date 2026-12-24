import { catalog, level, perks } from './perks.js'

export const combos = [
  ['marksman', 'Снайпер', 'power', 'head', 'Убийство в голову возвращает патрон'],
  ['athlete', 'Атлет', 'speed', 'jump', '+20% скорости и манёвренности в воздухе'],
  ['tank', 'Здоровяк', 'health', 'skin', '+50 максимального HP'],
  ['gunner', 'Пулемётчик', 'reload', 'mag', 'Неактивное оружие заряжается через 5 с'],
  ['vacuum', 'Пылесос', 'magnet', 'drop', 'Подбирай предметы в радиусе 6 м'],
  ['master', 'Оружейный мастер', 'rate', 'save', 'Каждый пятый выстрел бесплатный'],
  ['eagle', 'Орлиный глаз', 'crit', 'head', '+50% урона от крита в голову'],
  ['healthy', 'Здоровый организм', 'heal', 'medic', '+1 HP каждые 3 с без урона'],
  ['armored', 'Броненосец', 'plate', 'skin', 'Броня снижает урон на 10%'],
  ['slayer', 'Истребитель гигантов', 'power', 'boss', '+20% урона по боссам'],
  ['demon', 'Демон', 'rage', 'vamp', 'Тройной вампиризм ниже 30% HP', 1],
].map(([key, name, a, b, text, need = 3]) => ({ key, name, a, b, text, need }))
const byKey = Object.fromEntries(combos.map(c => [c.key, c]))
export function active(p, key) {
  const c = byKey[key]
  return level(p, c.a) >= c.need && level(p, c.b) >= c.need
}

export function slots(p, wave) {
  const used = [0, 0, 0, 0, 0, 0]
  const limit = [Infinity, 6 + (wave >= 10), 4 + (wave >= 20), 3 + (wave >= 30), 1, 3]
  for (const q of catalog) if (q.tier && level(p, q.key)) used[q.tier]++
  const extra = used.findIndex((n, tier) => n > limit[tier])
  if (extra >= 0) limit[extra]++
  return { used, limit, extra, free: wave >= 40 && extra < 0 }
}

export function replacements(p, card, wave) {
  const q = perks[card.id]
  if (!q.tier || q.tier === 4 || level(p, q.key)) return []
  const { used, limit, free, extra } = slots(p, wave)
  if (free || used[q.tier] < limit[q.tier]) return []
  // A player can move Bali's extra slot by removing a card from the overflowing tier.
  return catalog.filter(c => (c.tier === q.tier || (wave >= 40 && c.tier === extra)) && level(p, c.key))
}

export function validSwap(p, card, wave, remove) {
  const options = replacements(p, card, wave)
  return options.length ? options.some(q => q.id === remove) : remove == null
}

export function changes(p, card, remove) {
  const next = { levels: { ...p.levels } }
  if (remove != null) delete next.levels[remove]
  next.levels[card.id] = (next.levels[card.id] || 0) + card.steps
  return combos.filter(c => active(p, c.key) !== active(next, c.key))
    .map(c => (active(next, c.key) ? 'Откроется «' : 'Пропадёт «') + c.name + '» · ' + c.text)
}
