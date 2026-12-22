import { guns } from './weapons.js'
import { floor } from '../engine/math.js'

// The array index is the card ID on the wire. Keep IDs stable for both peers.
export const perks = [
  [
    'Броня',
    'очков защиты',
    [12, 20, 30, 45],
    (game, n) => (game.p.armor += n),
    (game) => floor(game.p.max * 1.5) - game.p.armor,
    '',
  ],
  [
    'Здоровье',
    'к текущему и максимальному HP',
    [10, 16, 24, 36],
    (game, n) => {
      game.p.max += n
      game.p.hp += n
    },
    (game) => 420 - game.p.max,
    '',
  ],
  [
    'Ускоритель',
    'к скорости пуль',
    [16, 24, 36, 55],
    (game, n) => (game.p.velocity += n / 100),
    (game) => floor((3 - game.p.velocity) * 100),
    '%',
  ],
  ['Калибр', 'к урону', [10, 16, 23, 34], (game, n) => (game.p.damage += n / 100), () => Infinity, '%'],
  [
    'Скорострельность',
    'к темпу огня',
    [8, 12, 18, 26],
    (game, n) => (game.p.rate += n / 100),
    (game) => floor((2.4 - game.p.rate) * 100),
    '%',
  ],
  [
    'Спринтер',
    'к скорости бега',
    [6, 9, 12, 16],
    (game, n) => (game.p.speed += (5.7 * n) / 100),
    (game) => floor(((9.4 - game.p.speed) / 5.7) * 100),
    '%',
  ],
  [
    'Вампиризм',
    'HP за убийство',
    [0.5, 1, 1.5, 2],
    (game, n) => (game.p.vamp += n),
    (game) => 3 - game.p.vamp,
    '',
  ],
  [
    'Подсумок',
    'магазинов для всех стволов',
    [1, 2, 3, 4],
    (game, n) => game.ammo.forEach((a, i) => (a[1] += n * guns[i].mag)),
    () => Infinity,
    '',
  ],
  [
    'Аптечка',
    'HP сейчас',
    [20, 32, 46, 70],
    (game, n) => (game.p.hp += n),
    (game) => floor(game.p.max - game.p.hp),
    '',
  ],
  [
    'Резерв',
    'к текущему и максимальному HP',
    [5, 8, 12, 18],
    (game, n) => {
      game.p.max += n
      game.p.hp += n
    },
    () => Infinity,
    '',
  ],
].map(([name, description, values, apply, capacity, unit]) => ({
  name,
  description,
  values,
  apply,
  capacity,
  unit,
}))
