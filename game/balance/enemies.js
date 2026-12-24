const { min, max, floor } = Math
export const names = ['Бегун', 'Дрон', 'Стрелок', 'Ернариус', 'Кириллица', 'Чиназавр', 'Бали']
export const hints = [
  '',
  '',
  '',
  'Уходи с линии рывка, затем уклонись от глыбы',
  'Держись за пределами взмаха трубы',
  'Прыгай дважды. На третьем ударе встань перед боссом',
  'Выйди из круга до приземления. Удар отбрасывает!',
]
export const scale = [1, 1, 1.02, 1.54, 1.49, 1.33, 1.53]
export const radius = [0.38, 0.47, 0.41, 0.83, 0.61, 0.58, 0.85]
export function plan(w) {
  if (w === 40) return [6]
  const list = []
  if (w % 10 === 0) {
    const count = w > 50 ? (w >= 80 ? 3 : 2) : 1
    for (let i = 0; i < count; i++) list.push(3 + ((w / 10 - 1 + i) % 3))
  }
  const n =
    w % 10 === 0 ? (w > 30 ? min(15, 3 + floor(w / 12)) : 0) : 4 + min(w, 16) + floor(max(0, w - 16) / 3)
  for (let i = 0; i < Math.ceil(n * 1.35); i++) list.push(w > 1 && i % 5 === 3 ? 2 : i % 4 === 2 ? 1 : 0)
  return list
}
export function stats(t, w) {
  let m = w - 1,
    speed = 1 + 0.085 * min(m, 10) + 0.023 * min(30, max(0, m - 10)) + 0.003 * max(0, m - 40)
  if (t > 2) {
    const hp = Math.round(
      1.5 *
        Math.round(
          [2400, 3150, 4100, 4800][t - 3] * (1 + max(0, w - (t - 2) * 10) * 0.023) * (w > 50 ? 0.79 : 1),
        ),
    )
    return {
      hp,
      speed: [3.64, 5.95, 3.82, 4.26][t - 3] + min(1, w * 0.012),
      power: [28, 32, 26, 33][t - 3] + floor(w / 5),
    }
  }
  return {
    hp: Math.round([62, 48, 108][t] * (1 + 0.106 * m)),
    speed: [2.47, 2.7, 2.93][t] * speed,
    power: Math.round([10, 9, 13][t] * (1 + 0.055 * m)),
  }
}
export const sweep = 3.96,
  landing = 3.65,
  blast = 2.15
