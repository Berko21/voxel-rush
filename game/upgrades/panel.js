import { guns } from '../balance/weapons.js'
import { level, perks, catalog, loadTime, magazine } from '../balance/perks.js'
import { game } from '../engine/state.js'
import { $, modal } from '../ui/dom.js'
import { beginSelection, delayConfirmation, guardButton } from './input.js'

const colors = ['#d0d7e7', '#62c8ff', '#cb99ff', '#ffbb53', '#ff6367']
const labels = ['Обычная', 'Редкая', 'Эпическая', 'Легендарная', 'Мифическая']
const num = n => String(+n.toFixed(2)).replace('.', ',')
function amount(q, n) {
  return (n > 0 ? '+' : '') + num(n) + q.unit
}
function preview(card) {
  const q = perks[card.id], p = game.p, gun = guns[game.slot]
  const before = level(p, q.key), after = before + card.steps
  const next = { levels: { ...p.levels, [q.id]: after } }
  if (q.key === 'mag') return gun.name + ' · ' + magazine(p, gun) + ' → ' + magazine(next, gun) + ' патр.'
  if (q.key === 'reload') return gun.name + ' · ' + num(loadTime(p, gun)) + ' → ' + num(loadTime(next, gun)) + ' с'
  if (q.key === 'health') return 'Макс. HP · ' + p.max + ' → ' + (p.max + card.n)
  if (q.key === 'armor') return 'Броня · ' + p.armor + ' → ' + (p.armor + card.n)
  if (!q.step) return q.name + ' · ' + (q.tier === 4 ? 'Действует до конца забега' : 'Уровень ' + after)
  return q.name + ' · ' + amount(q, q.step * before) + ' → ' + amount(q, q.step * after)
}

export function inventory(p) {
  const rows = catalog.filter(q => level(p, q.key)).map(q => {
    const rank = level(p, q.key)
    return '<li style="--type:' + colors[q.tier] + '">' + q.name + '<b>' +
      (q.key === 'armor' ? p.armor : q.step ? amount(q, q.step * rank) : 'Ур. ' + rank) + '</b></li>'
  })
  return rows.length ? '<details class="perks"><summary>Мои примочки · ' + rows.length +
    '</summary><ul>' + rows.join('') + '</ul></details>' : ''
}

export function renderOffer(cards, commit) {
  let selected = -1, deal = false
  const heading = game.stage % 10 === 0 ? 'Победа над боссом' :
    game.stage % 5 === 0 ? 'Повышенный шанс редких' : 'Выбери примочку'
  const content = cards.map((card, i) => {
    const q = perks[card.id]
    const rank = level(game.p, q.key)
    const lead = q.step ? amount(q, card.n) : q.tier === 4 ? 'Сделка' : q.cap === 1 ? 'Особая' : 'Ур. ' + (rank + 1)
    return '<button type="button" aria-pressed="false" data-pick="' + i + '" style="--type:' +
      colors[card.tier] + '"><span>' + labels[card.tier] + '</span><strong>' + lead +
      '</strong><b>' + q.name + '</b><small>' + q.description + '</small></button>'
  }).join('')
  modal('<div class="rewards"><header><b>Волна ' + game.stage + '</b> ' + heading +
    '</header><div class="choices" style="--count:' + cards.length + '">' + content +
    '</div><p id="preview" aria-live="polite">Нажми на карточку, затем подтверди выбор</p>' +
    '<div class="reward-actions"><button id="decline" hidden>Назад</button>' +
    '<button type="button" id="confirmPick" class="orange" disabled>Подтвердить</button></div></div>', null, true)
  const buttons = document.querySelectorAll('[data-pick]')
  const confirm = $('confirmPick'), back = $('decline'), detail = $('preview')
  function select(i) {
    if (!cards[i] || deal) return
    selected = i
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
    const card = cards[i], q = perks[card.id], rank = level(game.p, q.key)
    const progress = q.cap > 1 && q.key !== 'armor' ? 'Ур. ' + rank + ' → ' + (rank + card.steps) + ' · ' : ''
    detail.textContent = progress + preview(card)
    confirm.disabled = false
  }
  beginSelection(select)
  buttons.forEach((button, i) => guardButton(button, () => select(i)))
  guardButton(back, () => {
    deal = false
    back.hidden = true
    confirm.textContent = 'Подтвердить'
    select(selected)
  }, true)
  guardButton(confirm, () => {
    const card = cards[selected]
    if (!card) return
    if (card.tier === 4 && !deal) {
      deal = true
      delayConfirmation()
      back.hidden = false
      detail.textContent = 'Сделка необратима. ' + perks[card.id].description
      confirm.textContent = 'Принять сделку'
      return
    }
    confirm.disabled = true
    commit(selected)
  })
}
