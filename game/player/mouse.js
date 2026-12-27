// Relative counts for mouse/trackpad only. Touch deltas are viewport-scaled separately.
import { game } from '../engine/state.js'
import { get, save } from '../engine/storage.js'

export const mouseRange = { min: 10, max: 300, step: 5, default: 100 }
export function validSensitivity(n) {
  const { min, max, step } = mouseRange
  return typeof n === 'number' && Number.isFinite(n)
    ? Math.max(min, Math.min(max, Math.round(n / step) * step)) : mouseRange.default
}
export const mouse = { sensitivity: validSensitivity(get('mouseSensitivity', mouseRange.default)) }
export function setSensitivity(n) {
  mouse.sensitivity = validSensitivity(n)
  save('mouseSensitivity', mouse.sensitivity)
}
// Neutral is the existing turn speed. No interpolation, viewport scale, or frame-time multiplier.
export const mouseScale = () => 0.0026 * mouse.sensitivity / 100

let phase = 'idle', generation = 0
export const locked = () => !!game.render?.canvas && document.pointerLockElement === game.render.canvas
export const freeLook = () => phase === 'free'
function status(next) {
  phase = next
  const prompt = document.getElementById('mouseCapture')
  if (!prompt) return
  prompt.hidden = game.mode !== 'play' || game.touch || next === 'locked' || next === 'pending'
  prompt.textContent = next === 'free' ? 'Обзор до края окна · Захватить мышь' : 'Клик для обзора мышью'
}
export function resetMouse() {
  ++generation
  status('idle')
}
export function onMouseLockChange(pause) {
  if (locked()) {
    if (game.touch || game.mode !== 'play') document.exitPointerLock()
    else status('locked')
  } else {
    const wasLocked = phase === 'locked'
    resetMouse()
    if (wasLocked && game.mode === 'play' && !game.touch) pause()
  }
}
// Some embedded browsers deny capture; an explicit click then enables unheld,
// window-bounded look rather than binding looking to the fire button.
export function captureMouse(explicit = false) {
  if (game.mode !== 'play' || game.touch || locked() || phase === 'pending') return
  const canvas = game.render?.canvas
  const attempt = ++generation
  const current = () => attempt === generation && game.mode === 'play' && !game.touch
  const failed = () => { if (current() && !locked()) status(explicit ? 'free' : 'idle') }
  if (!canvas?.requestPointerLock) { failed(); return }
  status('pending')
  const request = raw => {
    try {
      const result = raw ? canvas.requestPointerLock({unadjustedMovement:true}) : canvas.requestPointerLock()
      result?.then(() => {
        if (current() && locked()) status('locked')
      }, error => {
        if (!current()) return
        if (raw && error?.name === 'NotSupportedError') request(false)
        else failed()
      })
    } catch (error) {
      if (raw && (error?.name === 'NotSupportedError' || error instanceof TypeError)) request(false)
      else failed()
    }
  }
  request(true)
  // Older engines return void and signal rejection only via an event.
  // A rejected raw request may emit that event before its promise retries; check settled state.
  if (phase === 'pending') setTimeout(() => {
    if (current() && phase === 'pending' && !locked()) failed()
  }, 1100)
}
