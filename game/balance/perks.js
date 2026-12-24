// IDs are permanent wire identifiers. 7, 8 and 9 belong to retired v8 cards.
export const perks = []
const byKey = {}
function register(id, key, name, tier, cap, description, step = 0, unit = '') {
  const card = { id, key, name, tier, cap, description, step, unit }
  perks[id] = card
  byKey[key] = card
}
function base(id, key, name, cap, description, step, unit = '%') {
  register(id, key, name, 0, cap, description, step, unit)
}

base(0, 'armor', 'Броня', Infinity, 'К текущей броне', 12, '')
base(1, 'health', 'Здоровье', 40, 'К здоровью и его пределу', 8, ' HP')
base(2, 'velocity', 'Ускоритель пуль', 15, 'Скорость пуль', 12)
base(3, 'power', 'Калибр', Infinity, 'Урон оружия', 7)
base(4, 'rate', 'Скорострельность', 20, 'Темп огня', 6)
base(5, 'speed', 'Спринтер', 15, 'Скорость бега', 4)
register(6, 'vamp', 'Вампиризм', 1, 3, 'За каждое убийство', 1, ' HP')
base(10, 'reload', 'Быстрые руки', 7, 'Время перезарядки', -7)
base(11, 'mag', 'Расширенный магазин', 9, 'Вместимость магазина', 10)
base(12, 'head', 'Меткий глаз', 9, 'Урон в голову', 10)
base(13, 'crit', 'Везунчик', 15, 'Шанс двойного урона', 2)
base(14, 'boss', 'Тяжёлые пули', 8, 'Урон боссам', 8)
base(15, 'save', 'Экономия', 8, 'Шанс сохранить патрон', 4)
base(16, 'skin', 'Толстая кожа', 15, 'Входящий урон', -2)
base(17, 'medic', 'Медик', 6, 'Лечение аптечкой', 15)
base(18, 'heal', 'Самовосстановление', 5, 'После каждой волны', 3, ' HP')
base(19, 'plate', 'Бронепластина', 6, 'Броня после каждой волны', 3, '')
base(20, 'jump', 'Кузнечик', 6, 'Высота прыжка', 8)
base(21, 'magnet', 'Магнит', 6, 'Радиус подбора', 0.5, ' м')
base(22, 'drop', 'Мародёр', 7, 'Шанс выпадения предмета', 2)
base(23, 'luck', 'Счастливчик', 5, 'Шанс повысить редкость', 5)

register(24, 'execute', 'Палач', 1, 3, 'Добивание обычных врагов ниже порога HP', 8, '%')
register(25, 'last', 'Последний аргумент', 1, 3, 'Урон последней пули', 100, '%')
register(26, 'dodge', 'Уклонение', 1, 3, 'Шанс избежать удара', 5, '%')
register(27, 'regen', 'Регенерация', 1, 3, 'После 5 с без урона', 1, ' HP/с')
register(28, 'rescue', 'Экстренная защита', 1, 3, 'Броня при падении HP ниже 25%, раз за волну', 25, '')
register(30, 'rage', 'Берсерк', 2, 2, 'Урон за каждый потерянный процент HP', 1, '%')
register(31, 'double', 'Двойной выстрел', 2, 2, 'Шанс выпустить бесплатную пулю', 25, '%')
register(32, 'shield', 'Энергетический щит', 2, 2, 'Блокирует удар раз в 15 с. На II уровне раз в 10 с')
register(33, 'ghost', 'Призрак', 2, 2, 'Защита при падении HP ниже 20%, раз в 35 с', 2, ' с')
register(40, 'twins', 'Близнецы', 3, 1, 'Две пули по 75% урона за один патрон')
register(41, 'justice', 'Правосудие', 3, 1, 'Каждый седьмой выстрел наносит тройной урон')
register(42, 'blood', 'Кровавый бог', 3, 1, 'Каждое десятое убийство лечит на 25% максимума HP')
register(43, 'heart', 'Второе сердце', 3, 1, '+75% к максимуму HP и полное лечение')
register(44, 'devour', 'Пожиратель', 3, 1, '+1 к максимуму HP за каждые пять убийств')
register(50, 'glass', 'Стеклянная пушка', 4, 1, '+200% урона и +25% к шансу крита. −70% максимума HP, без брони')
register(51, 'contract', 'Кровавый контракт', 4, 1, '+150% урона и +3 HP за убийство. −2 HP/с в бою, без аптечек')
register(52, 'immortal', 'Бессмертный', 4, 1, 'Двойной максимум HP, воскрешение раз в 5 волн. −50% урона, −20% скорости')

export const catalog = perks.filter(Boolean)
export const level = (p, key) => p?.levels?.[byKey[key].id] || 0
export const bonus = (p, key) => level(p, key) * byKey[key].step
export const factor = (p, key) => 1 + bonus(p, key) / 100
export const armorLimit = p => level(p, 'glass') ? 0 : Math.floor(p.max * 1.5)
export const magazine = (p, gun) => Math.round(gun.mag * factor(p, 'mag'))
export const loadTime = (p, gun) => gun.load * factor(p, 'reload')

export function remaining(p, q) {
  if (q.key === 'armor') return Math.ceil(Math.max(0, armorLimit(p) - p.armor) / q.step)
  if ((q.key === 'plate' || q.key === 'rescue') && level(p, 'glass')) return 0
  if (q.key === 'medic' && level(p, 'contract')) return 0
  return q.cap - level(p, q.key)
}

export function makeCard(p, q, tier) {
  if (tier === 4 && catalog.some(c => c.tier === 4 && level(p, c.key))) return null
  if (tier !== q.tier && !(q.tier === 0 && tier === 1)) return null
  const steps = tier === 1 && !q.tier ? 2 : 1
  if (remaining(p, q) < steps) return null
  const amount = q.step * steps
  const n = q.key === 'armor' ? Math.min(amount, armorLimit(p) - p.armor) : amount
  return { id: q.id, tier, n, steps }
}
