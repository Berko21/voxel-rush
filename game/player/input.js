import { inspect } from '../assets/handling.js'
import { bindSelectionInput } from '../upgrades/input.js'
import { factor, level } from '../balance/perks.js'
import { clamp, hypot, max, min } from '../engine/math.js'
import { captureMouse, freeLook, locked, mouseScale, onMouseLockChange, resetMouse } from './mouse.js'
import { pause } from '../engine/session.js'
import { game } from '../engine/state.js'
import { requestMark } from '../multiplayer/markers.js'
import { guest } from '../multiplayer/team.js'
import { $, close } from '../ui/dom.js'
import { toss } from '../weapons/grenades.js'
import { reload, swap } from '../weapons/guns.js'

export function release() {
  game.keys.clear()
  game.trigger = game.queued = false
  game.helpId = game.jumpId = game.aimId = game.fireId = game.walkId = null
  game.ax = game.az = 0
  game.prev = {}
  $('stick').firstChild.style.transform = ''
}
export function turn(dx, dy, factor) {
  game.p.yaw += dx * factor
  game.p.pitch = clamp(game.p.pitch - dy * factor, -1.22, 1.22)
}
export function jump() {
  const p = game.p
  if (p.hp <= 0) return
  if (p.y > 0) {
    const extra = level(p, 'speedDemon') ? 2 : level(p, 'air')
    if ((p.airUsed || 0) >= extra) return
    p.airUsed = (p.airUsed || 0) + 1
  }
  p.vy = 6.1 * Math.sqrt(factor(p, 'jump'))
}
export function stick(e) {
  const rect = $('stick').getBoundingClientRect(),
    x = e.clientX - rect.left - rect.width / 2,
    y = e.clientY - rect.top - rect.height / 2
  let d = max(rect.width * 0.35, hypot(x, y))
  game.ax = x / d
  game.az = -y / d
  $('stick').firstChild.style.transform =
    'translate(' + game.ax * rect.width * 0.32 + 'px,' + -game.az * rect.width * 0.32 + 'px)'
}
export function up(e) {
  const id = e.pointerId
  if ((e.pointerType === 'mouse' && (e.button === 0 || e.type === 'pointercancel')) || id === game.fireId) {
    game.trigger = false
    game.fireId = null
    if (guest()) game.room.link.wake()
  }
  if (id === game.helpId) {
    game.helpId = null
    if (guest()) game.room.link.wake()
  }
  if (id === game.jumpId) game.jumpId = null
  if (id === game.aimId) game.aimId = null
  if (id === game.walkId) {
    game.walkId = null
    game.ax = game.az = 0
    $('stick').firstChild.style.transform = ''
  }
  delete game.prev[id]
}
export function bindAmmo(ammo) {
  let press
  ammo.onpointerdown = e => {
    if (game.mode !== 'play' || e.button !== 0 || press) return
    e.preventDefault()
    press = { id:e.pointerId, slot:game.slot, hero:game.hero, held:false }
    ammo.setPointerCapture(e.pointerId)
    if (game.slot < 2) press.timer = setTimeout(() => {
      press.held = true
      if (press.hero === game.hero) inspect()
    },420)
  }
  ammo.onpointerup = ammo.onlostpointercapture = ammo.onpointercancel = e => {
    if (!press || press.id !== e.pointerId) return
    clearTimeout(press.timer)
    if (e.type === 'pointerup' && !press.held && press.slot === game.slot &&
        press.hero === game.hero && game.mode === 'play') swap(1 - game.slot)
    press = null
  }
  ammo.onclick = e => {
    if (game.mode === 'play' && e.detail === 0) swap(1 - game.slot)
  }
}

// A touchscreen is a capability, not a permanent choice of controller.
function setTouch(touch) {
  if (game.touch === touch) return
  release()
  game.touch = touch
  if (game.room?.me) game.room.me.touch = touch
  $('hud').classList.toggle('touch', touch)
  resetMouse()
  if (touch && locked()) document.exitPointerLock()
}
export function bindInput() {
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') setTouch(false)
    else if (e.pointerType === 'touch' || e.pointerType === 'pen') setTouch(true)
  }, true)
  $('mouseCapture').onclick = () => captureMouse(true)
  bindSelectionInput()
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (e.repeat) return
      if (game.mode === 'play') pause()
      else if (game.mode === 'paused' || e.code === 'Escape') close()
      return
    }
    if (game.mode !== 'play') return
    if (game.touch && /^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)) {
      setTouch(false)
      captureMouse()
    }
    e.preventDefault()
    game.keys.add(e.code)
    if (!e.repeat) {
      if (e.code === 'KeyE' && guest()) game.room.link.wake()
      if (e.code === 'KeyF' && game.friend) requestMark()
      else if (e.code === 'KeyV' || e.code === 'KeyF') inspect()
      if (e.code === 'Space') jump()
      if (e.code === 'KeyR') reload()
      if (e.code === 'KeyG') toss()
      if (/^Digit[12]$/.test(e.code)) swap(+e.code.slice(-1) - 1)
      if (e.code === 'KeyQ') swap(1 - game.slot)
    }
  })
  addEventListener('keyup', (e) => {
    game.keys.delete(e.code)
    if (e.code === 'KeyE' && guest()) game.room.link.wake()
  })
  let wheelTime = -Infinity
  addEventListener('wheel', e => {
    if (game.mode !== 'play' || game.touch || (!locked() && !freeLook()) || e.ctrlKey || !e.deltaY) return
    e.preventDefault()
    const now = performance.now(), fresh = now - wheelTime > 140
    wheelTime = now
    if (fresh && game.weaponDelay <= 0) swap(1 - game.slot)
  }, {passive:false})
  addEventListener('blur', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  document.addEventListener('pointerlockchange', () => onMouseLockChange(pause))
  addEventListener('contextmenu', (e) => {
    if (game.mode === 'play') e.preventDefault()
  })
  $('markTarget').onpointerdown = requestMark
  $('helpAlly').onpointerdown = e => {
    if (game.mode !== 'play' || e.button !== 0) return
    game.helpId = e.pointerId
    e.currentTarget.setPointerCapture(e.pointerId)
    if (guest()) game.room.link.wake()
  }
  $('helpAlly').onlostpointercapture = up
  bindAmmo($('ammo'))
  // Secondary touches can skip click. Keep click only for keyboard/assistive activation.
  $('toss').onpointerdown = e => {
    if (game.mode !== 'play' || e.button !== 0) return
    e.preventDefault()
    toss()
  }
  $('toss').onclick = e => {
    if (game.mode === 'play' && e.detail === 0) toss()
  }
  $('reload').onpointerdown = reload
  $('jump').onpointerdown = e => {
    if (game.mode !== 'play' || game.jumpId != null) return
    game.jumpId = e.pointerId
    e.currentTarget?.setPointerCapture?.(e.pointerId)
    jump()
  }
  $('jump').onlostpointercapture = e => {
    if (e.pointerId === game.jumpId) game.jumpId = null
  }
  addEventListener('pointerdown', (e) => {
    if (game.mode === 'play' && e.button === 1 && game.friend) {
      e.preventDefault()
      requestMark()
      return
    }
    if (game.mode !== 'play' || e.button !== 0) return
    const id = e.pointerId
    if (e.pointerType === 'mouse') {
      if (e.target.closest('button')) return
      if (!locked() && !freeLook()) { captureMouse(true); return }
      game.trigger = game.queued = true
      if (guest()) {
        game.room.flash = true
        game.room.link.wake()
      }
      return
    }
    if (e.target.closest('#shoot')) {
      game.fireId = id
      game.trigger = game.queued = true
      if (guest()) {
        game.room.flash = true
        game.room.link.wake()
      }
    } else if (e.target.closest('button')) return
    else if (e.target.closest('#stick') || e.clientX < innerWidth * 0.37) {
      game.walkId = id
      stick(e)
    } else game.aimId = id
    game.prev[id] = [e.clientX, e.clientY]
    e.target.setPointerCapture?.(id)
  })
  addEventListener('mousemove', (e) => {
    if (game.mode !== 'play' || game.touch) return
    if (locked() || (freeLook() && e.target.closest?.('#screen')))
      turn(e.movementX, e.movementY, mouseScale())
  })
  addEventListener('pointermove', (e) => {
    if (game.mode !== 'play' || e.pointerType === 'mouse') return
    let id = e.pointerId
    if (id === game.walkId) stick(e)
    else if ((id === game.aimId || id === game.fireId) && game.prev[id]) {
      turn(
        e.clientX - game.prev[id][0],
        e.clientY - game.prev[id][1],
        2.65 / min(innerWidth, innerHeight),
      )
      game.prev[id] = [e.clientX, e.clientY]
    }
  })
  addEventListener('pointerup', up)
  addEventListener('pointercancel', up)
}
