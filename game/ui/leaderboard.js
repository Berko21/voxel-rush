import { game } from '../engine/state.js'
import { $, modal } from './dom.js'
import { menu } from './menu.js'

export async function api(body) {
  const res = await fetch(
    '/api/scores',
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          keepalive: true,
          signal: AbortSignal.timeout(12000),
        }
      : { cache: 'no-store' },
  )
  if (!res.ok) throw Error('network')
  return res.json()
}
export async function ranks() {
  modal(
    '<h2>Топ-5 игроков</h2><div id="list">Загрузка…</div><p class="sub">Ночной сезон · Лучший одиночный результат каждого ника.</p><button class="orange" id="ok">В меню</button>',
    menu,
  )
  const list = $('list')
  try {
    await game.pending
    let rows = await api()
    list.replaceChildren()
    for (let i = 0; i < 5; i++) {
      let row = document.createElement('div')
      row.className = 'entry'
      row.innerHTML = '<b>' + (i + 1) + '</b><span></span><b>' + (rows[i]?.score ?? '·') + '</b>'
      row.querySelector('span').textContent = rows[i]?.name ?? 'Свободное место'
      list.append(row)
    }
  } catch {
    list.textContent = 'Не удалось загрузить рейтинг. Проверь соединение.'
  }
}
