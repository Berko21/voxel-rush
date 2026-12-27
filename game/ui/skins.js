import { portraits } from '../assets/hero.js'
import { play } from '../engine/audio.js'
import { game } from '../engine/state.js'
import { save } from '../engine/storage.js'
import { connect } from '../multiplayer/room.js'
import { $, modal } from './dom.js'
import { identify, menu } from './menu.js'

export const skins = ['Янтарь', 'Лёд', 'Яд', 'Тень'],
  colors = ['#ff8326', '#38eaff', '#a8f537', '#d093ff']
export function skinCard(i) {
  return (
    '<button data-skin="' +
    i +
    '" style="--skin:' +
    colors[i] +
    '"><svg viewBox="0 0 60 50"><path fill="#121822" d="M2 49L7 38L18 32L14 15L23 4H37L46 15L42 32L53 38L58 49Z"/><path fill="var(--skin)" d="M5 46L9 39L18 36L24 47ZM55 46L51 39L42 36L36 47ZM16 16L24 6H36L44 16L38 13H22ZM18 19H42L37 24H23Z"/><path fill="#758da1" d="M24 27L30 24L36 27L33 35H27ZM16 24L21 27L22 34L18 31ZM44 24L39 27L38 34L42 31Z"/></svg>' +
    skins[i] +
    '</button>'
  )
}
export function choose(i) {
  game.skinIndex = i
  save('skin', i)
  document
    .querySelectorAll('[data-skin]')
    .forEach((b) => b.setAttribute('aria-pressed', +b.dataset.skin === i ? 'true' : 'false'))
  $('suit').style.color = colors[i]
}
export function showSkins(solo = false, code = '') {
  if (!identify()) return
  modal(
    '<h2>' +
      (solo ? 'Скин' : 'Вдвоём') +
      '</h2><div class="skins">' +
      skins.map((_, i) => skinCard(i)).join('') +
      '</div>' +
      (solo
        ? '<button class="orange" id="ok">Готово</button>'
        : '<p class="sub">На разных устройствах. Каждый выбирает своё улучшение. При прямом соединении напарник может видеть твой IP. Выбывший возвращается после волны. Топ-5 только для одиночных игр.</p><button id="create" class="orange">Создать комнату</button><div class="join"><input id="roomcode" aria-label="Код комнаты" placeholder="Код комнаты" maxLength="8" autocomplete="off"/><button id="join">Войти</button></div>'),
    menu,
  )
  void portraits()
  choose(game.skinIndex)
  document.querySelectorAll('[data-skin]').forEach(
    (b) =>
      (b.onclick = () => {
        choose(+b.dataset.skin)
        play()
      }),
  )
  if (solo) return
  $('roomcode').value = code
  $('create').onclick = () => connect('create')
  $('join').onclick = () => connect('join', $('roomcode').value.trim().toUpperCase())
  $('roomcode').onkeydown = (e) => {
    if (e.key === 'Enter') $('join').click()
  }
}
