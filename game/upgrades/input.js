// Gameplay release() clears virtual controls, not physical contacts. Keep them
// separate so the pointer that fired the last shot cannot select or accept.
const contacts = new Set()
const pressed = new Set()
let panel

function ready() {
  return panel && performance.now() >= panel.unlock && !panel.waiting
}
function released() {
  if (panel && !contacts.size && !pressed.size) panel.waiting = false
}
export function beginSelection(select) {
  panel = { unlock: performance.now() + 500, waiting: !!(contacts.size || pressed.size), select }
}
export function delayConfirmation() {
  panel.unlock = performance.now() + 500
}
export function endSelection() {
  panel = null
}
export function guardButton(button, action, allowBack = false) {
  const current = panel
  const enabled = () => allowBack || ready()
  let down = false
  button.onpointerdown = event => {
    down = enabled() && event.button === 0 && event.isPrimary !== false
  }
  button.onpointercancel = () => { down = false }
  button.onclick = event => {
    const fresh = down || event.detail === 0
    down = false
    if (panel === current && enabled() && fresh && !button.disabled) action()
  }
}
export function bindSelectionInput() {
  addEventListener('pointerdown', e => contacts.add(e.pointerId), true)
  const up = e => {
    contacts.delete(e.pointerId)
    released()
  }
  addEventListener('pointerup', up, true)
  addEventListener('pointercancel', up, true)
  addEventListener('keydown', e => {
    pressed.add(e.code)
    if (!panel) return
    if (e.repeat || !ready()) {
      e.preventDefault()
      return
    }
    if (/^Digit[1-4]$/.test(e.code)) {
      e.preventDefault()
      panel.select(Number(e.code.slice(-1)) - 1)
    }
  }, true)
  addEventListener('keyup', e => {
    pressed.delete(e.code)
    released()
  }, true)
  addEventListener('blur', () => {
    contacts.clear()
    pressed.clear()
    released()
  })
}
