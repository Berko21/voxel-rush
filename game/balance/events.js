export const labels = {
  moon: 'Кровавая луна', elite: 'Нашествие элиты', gold: 'Золотая волна',
  fog: 'Густой туман', echo: 'Двойник · 1%',
}
export const introTime = 5.6
export const bossPace = 1.2
export function rollEvent(wave, previous, random = Math.random) {
  if (wave % 10 === 0) return random() < .01 ? 'echo' : ''
  if (previous || wave < 3 || random() >= .25) return ''
  return ['moon', 'elite', 'gold', 'fog'][Math.floor(random() * 4)]
}
export function applyEvent(stats, event, index) {
  if (event === 'moon') {
    stats.speed *= 1.25
    stats.power = Math.round(stats.power * 1.15)
  }
  if (event === 'elite' && index % 3 === 1) {
    stats.hp = Math.ceil(stats.hp * 1.75)
    stats.power = Math.ceil(stats.power * 1.3)
  }
}
