import { endSelection } from '../upgrades/input.js'
import { floor, r } from '../engine/math.js'
import { game } from '../engine/state.js'
import { save } from '../engine/storage.js'
import { leaveRoom } from '../multiplayer/room.js'
import { $, hide, show, toast } from './dom.js'

export async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    toast('Полный экран недоступен в этом браузере')
  }
}
export function menu() {
  endSelection()
  leaveRoom()
  game.friend = null
  show('partner', false)
  show('network', false)
  game.mode = 'menu'
  hide()
  show('lobby', true)
  show('tools', true)
  show('hud', false)
  show('screen', false)
}
export function icon(i) {
  const accent = ['#ed7837', '#568aa4', '#ffca57', '#48eee4'][i]
  return (
    '<svg viewBox="0 0 100 32"><g fill="#929eba"><path d="' +
    (i < 2
      ? 'M3 11H26V8H48V10H72V12H92V16H71V18H49V22H52V28H44V24H41V18H35V25H28V18H20V15H13V20H3Z'
      : 'M28 6H74V15H54V20H43V28H30V23H33V15H28Z') +
    '"/><path fill="' +
    accent +
    '" d="' +
    [
      'M4 11H22V16H13V20H4ZM50 9H70V18H50Z',
      'M32 4H47V8H32ZM50 8H75V17H50Z',
      'M28 6H74V12H28Z',
      'M30 8H62V12H30ZM64 8H69V12H64Z',
    ][i] +
    '"/><path fill="#4c596e" d="M34 13h9v4h-9zM37 4h3v4h-3z"/></g></svg>'
  )
}
export function identify() {
  let name =
    $('nick').value.trim().normalize('NFC').replace(/ +/g, ' ') || 'Игрок' + floor(10000 + r() * 90000)
  if (!/^[\p{L}\p{N}_ .-]{1,16}$/u.test(name)) {
    toast('Ник до 16 символов. Используй буквы, цифры, пробел, точку, дефис или _')
    $('nick').focus()
    return
  }
  game.activeName = name
  save('nick', name)
  $('nick').value = name
  $('nick').blur()
  return name
}
