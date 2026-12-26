// Name, briefing, accent. The order of the regular pool is stable for seeded tests.
export const events = {
  moon: ['Кровавая луна','Враги быстрее на 25% и бьют на 15% сильнее','#ff6174'],
  elite: ['Нашествие элиты','Каждый третий враг усилен. Ищи искры над головами','#ff825e'],
  gold: ['Золотая волна','Двойной шанс добычи и повышенные очки','#ffd65b'],
  fog: ['Густой туман','Видимость падает. Мини-карта отключена до конца волны','#bed6f7'],
  meteor: ['Метеоритный дождь','Избегай ударов и огненных ям. Они жгут и врагов','#ff6245'],
  horde: ['Бесконечная орда','Продержись 60 секунд. Убивать всех не обязательно','#ff774d'],
  bounty: ['Охота за головой','Убей отмеченного стрелка за дополнительную эпическую карту','#d699ff'],
  gravity: ['Нулевая гравитация','Прыжки втрое выше. Падение замедлено','#7cdcff'],
  overdrive: ['Перегрузка','Бесконечные патроны. Ты и стрелки стреляете вдвое чаще','#ffe150'],
  vampire: ['Вампирская ночь','Аптечки отключены. Каждое убийство даёт 5 HP','#ff5682'],
  tiny: ['Карлики','Враги вдвое меньше, быстрее и уязвимее','#a2ee78'],
  supply: ['Военное снабжение','Три ящика на радаре. Внутри броня, гранаты и патроны','#65ffcb'],
  anomaly: ['Аномалия','Каждые 10 секунд враги меняются местами','#cb91ff'],
  council: ['Совет боссов','Все четверо сразу. У каждого 40% здоровья','#ffb845'],
  echo: ['Двойник · 1%','','#61ffe4'],
}
export const labels = Object.fromEntries(Object.entries(events).map(([k,v])=>[k,v[0]]))
const pool = Object.keys(events).filter(k => !['echo','council'].includes(k))
const early = pool.filter(k => k !== 'horde')
export const introTime = 5.6
export const briefing = event => event === 'echo' ? introTime : event ? 2.5 : 0
export const bossPace = 1.2
export const meteorRadius = 3, warningTime = 1.6, survival = 60
export const meteorStorm = {
  interval: 2.6, duration: 3.5, tick: .5, playerDamage: 5, enemyDamage: 24,
  solo: 4, duo: 6, limit: 18, near: 4, far: 14,
}
export const bodyScale = (event, type) => event === 'tiny' && type < 3 ? .5 : 1
export function rollEvent(wave, previous, random = Math.random) {
  if (wave % 10 === 0) {
    const roll = random()
    return roll < .01 ? 'echo' : roll < .02 ? 'council' : ''
  }
  if (previous || wave < 3 || random() >= .25) return ''
  const available = wave > 40 ? pool : early
  return available[Math.floor(random() * available.length)]
}
export function applyEvent(stats, event, index) {
  if (event === 'council') stats.hp = Math.round(stats.hp * .4)
  if (event === 'tiny') {
    stats.hp = Math.ceil(stats.hp * .6)
    stats.speed *= 1.4
  }
  if (event === 'bounty' && index === 1) {
    stats.hp *= 5
    stats.power = Math.ceil(stats.power * 1.5)
    stats.speed *= 1.2
  }
  if (event === 'moon') {
    stats.speed *= 1.25
    stats.power = Math.round(stats.power * 1.15)
  }
  if (event === 'elite' && index % 3 === 1) {
    stats.hp = Math.ceil(stats.hp * 1.75)
    stats.power = Math.ceil(stats.power * 1.3)
  }
}
