import { game } from '../engine/state.js'

export const $ = (id) => document.getElementById(id),
  show = (id, on) => ($(id).hidden = !on)
export function toast(msg) {
  $('notice').textContent = msg
  show('notice', true)
  clearTimeout(game.noticeId)
  game.noticeId = setTimeout(() => show('notice', false), 2500)
}
export function modal(html, cb = null, wide = false) {
  game.afterClose = cb
  $('modal').innerHTML = html
  show('close', !!cb)
  $('panel').classList.toggle('wide', wide)
  show('overlay', true)
  $('panel').scrollTop = 0
}
export function close() {
  if (!game.afterClose) return
  const f = game.afterClose
  hide()
  f()
}
export function hide() {
  show('overlay', false)
  game.afterClose = null
}
export function note(text, t = 1.35) {
  game.info = t
  $('message').textContent = text
}
export const put = (id, s) => {
  if ($(id)._value !== s) {
    $(id)._value = s
    $(id).innerHTML = s
  }
}
