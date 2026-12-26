import { catalog, effectiveCard, level, perks } from './perks.js'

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
  ['thermal', 'Термошок', 'fire', 'ice', 'Пересечение огня и холода вызывает взрыв', 1],
  ['chem', 'Химическая реакция', 'fire', 'toxin', 'После гибели цели остаётся горящее облако', 1],
  ['plasma', 'Плазма', 'fire', 'shock', 'Двойной электрический урон горящим целям', 1],
  ['super', 'Сверхпроводник', 'ice', 'shock', 'От холодной цели разряд переходит ещё на две', 1],
  ['cold', 'Холодная кровь', 'ice', 'toxin', 'Яд наносит двойной урон замедленной цели', 1],
  ['neuro', 'Нейротоксин', 'shock', 'toxin', 'Отравленные враги после разряда атакуют на 30% медленнее', 1],
  ['pool', 'Бильярд', 'bounce', 'pierce', 'После пробития рикошет сохраняет полный урон', 1],
  ['napalm', 'Напалм', 'blast', 'fire', 'В зоне взрыва остаётся огонь', 1],
  ['cryo', 'Криодрон', 'drone', 'ice', 'Дрон замедляет цели', 1],
  ['singularity', 'Сингулярность', 'gravity', 'grind', 'Стянутые враги взрываются при гибели', 1],
  ['fortress', 'Крепость', 'overflow', 'regen', 'При полном HP регенерация даёт ещё 2 брони в секунду', 1],
  ['auto', 'Автоматизация', 'turret', 'drone', 'Оба помощника стреляют на 30% быстрее', 1],
  ['jackpot', 'Большой куш', 'overload', 'last', 'Последний патрон взрывается', 1],
  ['tesla', 'Тесла', 'aura', 'chainBolt', 'Разряд ауры переходит на соседей', 1],
  ['reflect', 'Отражатель', 'shield', 'mirror', 'Щит возвращает заблокированный выстрел', 1],
  ['storm', 'Ураган', 'twins', 'shards', 'Больше осколков от каждой из двух пуль', 1],
  ['swarm', 'Рой', 'army', 'drone', 'Урон всех дронов выше на 50%', 1],
  ['world', 'Конец света', 'satellite', 'orbit', 'Орбитальный удар оставляет лазерное поле', 1],
  ['frenzy', 'Безумие', 'infinite', 'rage', '+50% к темпу огня во время бесконечных патронов', 1],
  ['titan', 'Кровавый титан', 'blood', 'overflow', 'Вся лишняя энергия лечения переходит в броню', 1],
  ['doom', 'Судный день', 'single', 'last', 'При попадании возникает ударная волна', 1],
  ['lord', 'Повелитель стихий', 'fire', 'ice', 'Каждый десятый выстрел накладывает четыре стихии', 1, 'shock', 'toxin'],
].map(([key, name, a, b, text, need = 3, ...more]) => ({ key, name, keys: [a, b, ...more], text, need }))
const hidden = new Set(['storm', 'swarm', 'world', 'frenzy', 'titan', 'doom'])
for (const c of combos) c.secret = hidden.has(c.key)
const byKey = Object.fromEntries(combos.map(c => [c.key, c]))
export function active(p, key) {
  const c = byKey[key]
  return c.keys.every(k => level(p, k) >= c.need)
}

export function slots(p, wave) {
  const used = [0, 0, 0, 0, 0, 0]
  const limit = [Infinity, 6 + (wave >= 10), 4 + (wave >= 10) + (wave >= 20), 3 + (wave >= 20) + (wave >= 30), 1, 3]
  for (const q of catalog) if (q.key !== 'mimic' && q.tier && level(p, q.key)) used[q.tier]++
  const extra = used.findIndex((n, tier) => n > limit[tier])
  if (extra >= 0) limit[extra]++
  return { used, limit, extra, free: wave >= 40 && extra < 0 }
}

export function replacements(p, card, wave) {
  card = effectiveCard(p, card)
  const q = perks[card.id]
  if (!q.tier || level(p, q.key)) return []
  if (q.tier === 4) return catalog.filter(c => c.tier === 4 && level(p, c.key))
  const { used, limit, free, extra } = slots(p, wave)
  if (free || used[q.tier] < limit[q.tier]) return []
  // A player can move Bali's extra slot by removing a card from the overflowing tier.
  return catalog.filter(c => c.key !== 'mimic' && (c.tier === q.tier || (wave >= 40 && c.tier === extra)) && level(p, c.key))
}

export function validSwap(p, card, wave, remove) {
  const options = replacements(p, card, wave)
  return options.length ? options.some(q => q.id === remove) : remove == null
}

export function changes(p, card, remove) {
  card = effectiveCard(p, card)
  const next = { levels: { ...p.levels } }
  if (remove != null) delete next.levels[remove]
  next.levels[card.id] = (next.levels[card.id] || 0) + card.steps
  return combos.filter(c => (!c.secret || active(p, c.key)) && active(p, c.key) !== active(next, c.key))
    .map(c => (active(next, c.key) ? 'Откроется «' : 'Пропадёт «') + c.name + '» · ' + c.text)
}
