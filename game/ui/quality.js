import { quality, setQuality } from '../engine/quality.js'
import { game } from '../engine/state.js'
import { $, close, modal } from './dom.js'

const levels = [
  ['low', 'Низкое', 'Без дождя и ореолов света. Меньше нагрузка на устройство.'],
  ['medium', 'Среднее', 'Сниженное разрешение. Дождь и освещение сохранены.'],
  ['high', 'Высокое', 'Максимальная чёткость, отражения города в лужах и мягкое свечение неона (WebGL).'],
]

export const picker =
  '<div class="quality" role="group" aria-label="Качество графики">' +
  levels.map(([id, label]) => '<button id="quality-' + id + '">' + label + '</button>').join('') +
  '</div>'

export function bindQuality() {
  function refresh() {
    for (const [id, , hint] of levels) {
      $('quality-' + id).ariaPressed = String(quality.level === id)
      if (quality.level === id && $('qualityHint')) $('qualityHint').textContent = hint
    }
  }
  for (const [id] of levels)
    $('quality-' + id).onclick = () => {
      if (!setQuality(id)) return
      if (game.mode === 'paused') game.render.resize()
      refresh()
    }
  refresh()
}

export function graphicsMenu() {
  modal(
    '<h2>Графика</h2>' + picker +
      '<p id="qualityHint"></p><button class="orange" id="qualityDone">Готово</button>',
    () => {},
  )
  bindQuality()
  $('qualityDone').onclick = close
}
