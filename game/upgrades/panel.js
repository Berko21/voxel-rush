import { active, changes, combos, replacements, slots } from '../balance/builds.js'
import { count } from './collection.js'
import { guns } from '../balance/weapons.js'
import { level, perks, proc, catalog, loadTime, magazine } from '../balance/perks.js'
import { game } from '../engine/state.js'
import { $, modal } from '../ui/dom.js'
import { beginSelection, delayConfirmation, guardButton } from './input.js'

const colors = ['#d0d7e7', '#62c8ff', '#cb99ff', '#ffbb53', '#ff6367', '#41e5ca']
const labels = ['Обычная', 'Редкая', 'Эпическая', 'Легендарная', 'Мифическая', 'Командная']
const num = n => String(+n.toFixed(2)).replace('.', ',')
function amount(q, n) {
  return (n > 0 ? '+' : '') + num(n) + q.unit
}
function preview(card) {
  const q = perks[card.id], p = game.p, gun = guns[game.slot]
  const before = level(p, q.key), after = before + card.steps
  if (q.key === 'mimic') return 'Мимик · ' + perks[card.target].name + ' · ' + (p.levels?.[card.target] ? 'максимум' : 'новая карта')
  const next = { levels: { ...p.levels, [q.id]: after } }
  if (q.key === 'mag') return gun.name + ' · ' + magazine(p, gun) + ' → ' + magazine(next, gun) + ' патр.'
  if (q.key === 'reload') return gun.name + ' · ' + num(loadTime(p, gun)) + ' → ' + num(loadTime(next, gun)) + ' с'
  if (q.key === 'health') return 'Макс. HP · ' + p.max + ' → ' + (p.max + card.n)
  if (q.key === 'armor') return 'Броня · ' + p.armor + ' → ' + (p.armor + card.n)
  if (proc(next, q.key)) return 'Шанс · ' + proc(p, q.key) + '% → ' + proc(next, q.key) + '%'
  if (!q.step) return q.name + ' · ' + (q.tier === 4 ? 'Действует до конца забега' : 'Уровень ' + after)
  return q.name + ' · ' + amount(q, q.step * before) + ' → ' + amount(q, q.step * after)
}

function currentValue(p, q) {
  if (q.key === 'armor') return p.armor
  const chance = proc(p, q.key)
  return chance ? chance + '%' : q.step ? amount(q, q.step * level(p, q.key)) : ''
}
export function inventory(p) {
  const rows = catalog.filter(q => level(p, q.key)).map(q => {
    const rank = level(p, q.key)
    const value = currentValue(p, q)
    const progress = q.key === 'armor' ? '' : ' · ' + rank + (Number.isFinite(q.cap) ? '/' + q.cap : '')
    return '<li style="--type:' + colors[q.tier] + '"><span>' + q.name + progress +
      '<small>' + q.description + '</small></span><b>' + value + '</b></li>'
  })
  const { used, limit, free } = slots(p, game.stage)
  const capacity = (game.friend ? [1, 2, 3, 4, 5] : [1, 2, 3, 4]).map(i =>
    '<span style="color:' + colors[i] + '">' + labels[i] + ' ' + used[i] + '/' + limit[i] + '</span>').join(' · ')
  const list = combos.map(c => {
    if (c.secret && !active(p, c.key) && !count(c.key))
      return '<li style="--type:#bfcae6">???<small>Секретная синергия</small></li>'
    const missing = c.keys.filter(k => level(p, k) < c.need)
      .map(k => catalog.find(q => q.key === k).name + ' ' + level(p, k) + '/' + c.need)
    return '<li style="--type:' + (missing.length ? '#bfcae6' : '#41e5ca') + '">' +
      (missing.length ? '' : '✓ ') + c.name + '<small>' + (missing.length ? missing.join(' · ') : c.text) + '</small></li>'
  })
  return '<details class="perks"><summary>Мои примочки · ' + rows.length +
    '</summary><p class="sub">' + capacity + (free ? ' · Свободный слот Бали' : '') +
    '</p><ul>' + rows.join('') + '</ul></details>' +
    '<details class="perks"><summary>Синергии · ' + combos.filter(c => active(p, c.key)).length +
    '/' + combos.length + '</summary><ul>' + list.join('') + '</ul></details>'
}

export function renderOffer(cards, commit) {
  let selected = -1, deal = false, remove = null
  const heading = game.rewardTitle || (cards[0].tier === 5 ? 'Бонус дуо · Выбери командную карту' : game.stage % 10 === 0 ? 'Победа над боссом' :
    game.stage % 5 === 0 ? 'Повышенный шанс редких' : 'Выбери примочку')
  const content = cards.map((card, i) => {
    const q = perks[card.id]
    const rank = level(game.p, q.key)
    const chance = proc({ levels: { [q.id]: rank + 1 } }, q.key)
    const lead = chance ? chance + '%' : q.step ? amount(q, card.n) : q.tier === 4 ? 'Сделка' : q.tier === 5 ? 'Дуо' : q.cap === 1 ? 'Особая' : 'Ур. ' + (rank + 1)
    const opens = changes(game.p, card, null).length > 0
    return '<button type="button" aria-pressed="false" data-pick="' + i + '" data-combo="' + opens + '" style="--type:' +
      colors[card.tier] + '"><span>' + labels[card.tier] + (opens ? ' · Комбо' : '') + '</span><strong>' + lead +
      '</strong><b>' + q.name + '</b><small>' + (q.key === 'mimic' ? preview(card) : q.description) + '</small></button>'
  }).join('')
  modal('<div class="rewards"><header><b>Волна ' + game.stage + '</b> ' + heading +
    '</header><div class="choices" style="--count:' + cards.length + '">' + content +
    '</div><div id="replaceList" hidden></div><p id="preview" aria-live="polite">Нажми на карточку, затем подтверди выбор</p>' +
    '<div class="reward-actions"><button type="button" id="skipPick">Пропустить</button><button id="decline" hidden>Назад</button>' +
    '<button type="button" id="confirmPick" class="orange" disabled>Подтвердить</button></div></div>', null, true)
  const buttons = document.querySelectorAll('[data-pick]')
  const confirm = $('confirmPick'), back = $('decline'), detail = $('preview')
  const list = $('replaceList')
  const skip = $('skipPick')
  function select(i) {
    if (!cards[i] || deal) return
    skip.hidden = false
    selected = i
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)))
    const card = cards[i], q = perks[card.id], rank = level(game.p, q.key)
    const progress = q.cap > 1 && q.key !== 'armor' ? 'Ур. ' + rank + ' → ' + (rank + card.steps) + ' · ' : ''
    const options = replacements(game.p, card, game.stage)
    confirm.textContent = options.length ? 'Заменить' : 'Подтвердить'
    const description = progress + preview(card)
    remove = null
    if (q.tier === 4 && options.length) {
      const old = options[0]
      remove = old.id
      list.hidden = true
      back.hidden = confirm.disabled = false
      detail.textContent = 'Уйдёт «' + old.name + '» · ' + old.description +
        '\nВзамен «' + q.name + '» · ' + q.description
      return
    }
    confirm.disabled = !!options.length
    back.hidden = list.hidden = !options.length
    const display = () => {
      detail.textContent = [description, ...changes(game.p, card, remove)].join(' • ')
    }
    if (!options.length) return display()
    detail.textContent = 'Нет свободных слотов. Выбери, что отдать за «' + q.name + '»'
    list.innerHTML = options.map(c => '<button type="button" style="--type:' + colors[c.tier] + '" data-remove="' + c.id + '" aria-pressed="false">' +
      c.name + ' · Ур. ' + level(game.p, c.key) + '</button>').join('')
    const items = document.querySelectorAll('[data-remove]')
    items.forEach((item, j) => guardButton(item, () => {
      remove = options[j].id
      items.forEach((el, k) => el.setAttribute('aria-pressed', String(j === k)))
      display()
      const old = options[j]
      detail.textContent = 'Уйдёт «' + old.name + '» (' + labels[old.tier] + ') · ' +
        [old.description, currentValue(game.p, old)].filter(Boolean).join(' ') + '\nВзамен · ' + detail.textContent
      confirm.disabled = false
    }))
  }
  beginSelection(select)
  buttons.forEach((button, i) => guardButton(button, () => select(i)))
  guardButton(skip, () => {
    selected = -1
    remove = null
    deal = false
    buttons.forEach(b => b.setAttribute('aria-pressed', 'false'))
    list.hidden = skip.hidden = true
    back.hidden = confirm.disabled = false
    detail.textContent = 'Пропустить этот выбор? Все твои примочки останутся.'
    confirm.textContent = 'Да, пропустить'
    delayConfirmation()
  })
  guardButton(back, () => {
    const skipping = skip.hidden
    skip.hidden = false
    if (skipping || !list.hidden) {
      selected = -1
      remove = null
      list.hidden = back.hidden = confirm.disabled = true
      buttons.forEach(b => b.setAttribute('aria-pressed', 'false'))
      confirm.textContent = 'Подтвердить'
      detail.textContent = 'Выбери другую карту'
      return
    }
    deal = false
    back.hidden = true
    confirm.textContent = 'Подтвердить'
    select(selected)
  }, true)
  guardButton(confirm, () => {
    if (skip.hidden && selected === -1) {
      confirm.disabled = true
      return commit(-1, null)
    }
    const card = cards[selected]
    if (!card) return
    if (card.tier === 4 && !deal) {
      deal = true
      delayConfirmation()
      back.hidden = false
      const next = perks[card.id]
      detail.textContent = (remove == null ? 'Принять «' + next.name + '»?' :
        'Заменить «' + perks[remove].name + '» на «' + next.name + '»?') + '\n' + next.description
      confirm.textContent = remove == null ? 'Принять сделку' : 'Заменить сделку'
      return
    }
    confirm.disabled = true
    commit(selected, remove)
  })
}
