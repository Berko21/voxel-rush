import { perks } from '../balance/perks.js'
import { rarity } from '../balance/rarity.js'
import { play } from '../engine/audio.js'
import { floor, min, r } from '../engine/math.js'
import { resume, stop } from '../engine/session.js'
import { game } from '../engine/state.js'
import { asPartner, guest } from '../multiplayer/team.js'
import { $, modal, note } from '../ui/dom.js'
import { menu } from '../ui/menu.js'

// Each pool is rolled from its owner's current inventory on the host.
export function deal() {
  const pool = perks.map((_, i) => i).filter((i) => i < perks.length - 1 && perks[i].capacity(game) > 0)
  if (pool.length < 3) pool.push(perks.length - 1)
  return Array.from({ length: 3 }, () => {
    const id = pool.splice(floor(r() * pool.length), 1)[0],
      tier = rarity(game.stage, r()),
      q = perks[id]
    return { id, tier, n: min(q.capacity(game), q.values[tier]) }
  })
}
export function award(card) {
  const q = perks[card.id]
  q.apply(game, card.n)
  return q.name + ' +' + card.n + q.unit
}
export function upgrade() {
  stop('upgrade')
  const cards = deal()
  if (game.friend) {
    game.gear.queued = game.gear.trigger = false
    game.room.deal = { wave: game.stage, host: cards, guest: null, localPick: null, guestPick: null }
    asPartner(() => {
      game.room.deal.guest = deal()
    })
    game.room.link.wake()
  }
  offer(cards)
}
export function offer(cards) {
  play(500, 0.32, 0.07, 'triangle', 1200)
  const heading = game.stage % 5 === 0 ? 'Повышенный шанс редких бонусов! ' : ''
  const help = game.friend
    ? 'Выбери своё улучшение. Когда оба будут готовы, у вас будет 5 секунд на сбор предметов.'
    : 'Выбери бонус. Затем у тебя 5 секунд на сбор предметов.'
  modal(
    '<h2>Волна ' +
      game.stage +
      ' пройдена</h2><p>' +
      heading +
      help +
      '</p><div class="choices">' +
      cards
        .map(({ id, n, tier }, i) => {
          const q = perks[id]
          return (
            '<button data-pick="' +
            i +
            '" style="--type:' +
            ['#cbd3e4', '#52baff', '#cb83ff', '#ffa936'][tier] +
            '"><span>' +
            ['Обычное', 'Редкое', 'Эпическое', 'Легендарное'][tier] +
            '</span><strong>+' +
            n +
            q.unit +
            '</strong><b>' +
            q.name +
            '</b><small>' +
            q.description +
            '</small></button>'
          )
        })
        .join('') +
      '</div>',
    null,
    true,
  )
  document
    .querySelectorAll('[data-pick]')
    .forEach((b) => (b.onclick = () => pick(cards, +b.dataset.pick)))
}
export function pick(cards, index) {
  if (game.mode !== 'upgrade' || !cards[index]) return
  if (!game.friend) {
    const text = award(cards[index])
    play(660)
    resume()
    note(text)
    return
  }
  const d = game.room.deal
  if (!d || d.wave !== game.stage || d.localPick != null) return
  d.localPick = index
  const c = cards[index],
    q = perks[c.id]
  play(660)
  modal(
    '<h2>Выбор сделан</h2><p class="big">' +
      q.name +
      ' +' +
      c.n +
      q.unit +
      '</p><p id="ready">Ждём напарника…</p><button id="ok">Выйти из комнаты</button>',
    menu,
  )
  if (guest()) game.room.pick = { wave: game.stage, index }
  else settle()
  game.room.link.wake()
}
export function settle() {
  const d = game.room.deal
  if (!d || guest() || game.mode !== 'upgrade' || d.localPick == null || d.guestPick == null) return
  game.room.hostReward = award(d.host[d.localPick])
  asPartner(() => {
    game.room.reward = award(d.guest[d.guestPick])
  })
  game.room.deal = null
  resume()
  note(game.room.hostReward)
  game.room.link.wake()
}
export function receiveChoice(q, choice) {
  const d = q.deal
  if (
    game.mode !== 'upgrade' ||
    !d ||
    !choice ||
    choice.wave !== d.wave ||
    d.guestPick != null ||
    ![0, 1, 2].includes(choice.index)
  )
    return
  d.guestPick = choice.index
  settle()
  q.link.wake()
}
export function showDeal(q, s) {
  const cards = s.cards
  if (
    !Array.isArray(cards) ||
    cards.length !== 3 ||
    cards.some(
      (c) =>
        !Number.isInteger(c.id) ||
        !perks[c.id] ||
        ![0, 1, 2, 3].includes(c.tier) ||
        !Number.isFinite(c.n) ||
        c.n <= 0 ||
        c.n > perks[c.id].values[c.tier],
    )
  )
    return
  if (q.deal?.wave !== game.stage) {
    stop('upgrade')
    q.deal = { wave: game.stage, localPick: null, guest: cards }
    q.pick = null
    offer(cards)
  }
  if (q.pick && $('ready')) $('ready').textContent = s.picked ? 'Ждём напарника…' : 'Отправляем выбор…'
}
