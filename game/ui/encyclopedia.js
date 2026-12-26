import { combos } from '../balance/builds.js'
import { catalog } from '../balance/perks.js'
import { count } from '../upgrades/collection.js'
import { $, modal } from './dom.js'

const filters = ['Все', 'Открытые', 'Не собраны', 'Секретные']
const perks = new Map(catalog.map(q => [q.key, q]))

function entry(c, n) {
  if (c.secret && !n) return '<article class="mystery"><strong>???</strong><p>Собери секретное сочетание, чтобы увидеть рецепт.</p></article>'
  const recipe = c.keys.map(key => {
    const q = perks.get(key)
    return '<span class="tier' + q.tier + '">' + q.name + (c.need > 1 ? ' III' : '') + '</span>'
  }).join(' + ')
  return '<article class="' + (n ? 'found' : '') + '"><strong>' + c.name +
    '</strong><small>' + (c.secret ? 'Секрет · ' : '') + (n ? 'Сборок ' + n : 'Не собрано') +
    '</small><p>' + c.text + '</p><div>' + recipe + '</div></article>'
}

export function encyclopedia(back) {
  const entries = combos.map(c => ({ c, n: count(c.key) }))
  const total = entries.length
  const known = entries.filter(e => e.n).length
  const percent = Math.round(100 * known / total)
  modal('<h2 class="bookTitle">Энциклопедия</h2><div class="bookStats">Синергии · ' +
    known + ' из ' + total + '<span>' + percent + '%</span></div><div class="bar"><div style="width:' +
    percent + '%"></div></div><div class="bookTabs">' +
    filters.map((name, i) => '<button id="tab' + i + '">' + name + '</button>').join('') +
    '</div><section id="recipes"></section><p class="sub">Прогресс хранится в этом браузере. Полигон не учитывается.</p>', back, true)
  function select(index) {
    filters.forEach((_, i) => $('tab' + i).setAttribute('aria-pressed', String(index === i)))
    const list = entries.filter(({ c, n }) => [true, n, !n, c.secret][index])
    $('recipes').innerHTML = list.map(({ c, n }) => entry(c, n)).join('') ||
      '<p>' + (known ? 'Все сочетания собраны!' : 'Собери первое сочетание в бою.') + '</p>'
  }
  filters.forEach((_, i) => { $('tab' + i).onclick = () => select(i) })
  select(0)
}
