import { mouse, mouseRange, setSensitivity } from '../player/mouse.js'
import { $ } from './dom.js'

const value = () => (mouse.sensitivity / 100).toFixed(2).replace('.', ',') + '×'
export const mouseSettings = () => `<section class="mouse-settings" aria-label="Настройки мыши">
  <div><label for="mouseSensitivity">Чувствительность мыши</label><output for="mouseSensitivity" id="mouseValue">${value()}</output></div>
  <input type="range" id="mouseSensitivity" min="${mouseRange.min}" max="${mouseRange.max}" step="${mouseRange.step}" value="${mouse.sensitivity}" aria-describedby="mouseHint">
  <div><small id="mouseHint">Скорость обзора в игре. DPI самой мыши не меняется.</small>
  <button type="button" id="mouseReset">Сбросить</button></div>
</section>`
export function bindMouseSettings() {
  const slider = $('mouseSensitivity')
  if (!slider) return
  const update = () => {
    slider.value = String(mouse.sensitivity)
    slider.setAttribute('aria-valuetext', value())
    $('mouseValue').textContent = value()
  }
  slider.oninput = () => { setSensitivity(Number(slider.value)); update() }
  $('mouseReset').onclick = () => { setSensitivity(mouseRange.default); update(); slider.focus?.() }
  update()
}
