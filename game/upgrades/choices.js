import { choiceCount, level, makeCard, perks } from '../balance/perks.js'
import { play } from '../engine/audio.js'
import { resume, stop } from '../engine/session.js'
import { game } from '../engine/state.js'
import { guest } from '../multiplayer/team.js'
import { $, modal, note } from '../ui/dom.js'
import { menu } from '../ui/menu.js'
import { validSwap } from '../balance/builds.js'
import { rollDeal, rollTeam } from './deal.js'
import { grant } from './effects.js'
import { endSelection } from './input.js'
import { discoveries, renderOffer } from './panel.js'

export function upgrade() {
  if (game.mode !== 'play' || guest()) return
  stop('upgrade')
  const cards = rollDeal(game.hero, game.stage, Math.random, game.friend)
  if (game.friend) {
    game.gear.queued = game.gear.trigger = false
    game.room.deal = {
      wave: game.stage, host: cards, guest: rollDeal(game.friend, game.stage, Math.random, game.hero),
      localPick: null, guestPick: null,
    }
    game.room.link.wake()
  }
  offer(cards)
}
function offer(cards) {
  play(500, 0.32, 0.07, 'triangle', 1200)
  game.offered = cards
  renderOffer(cards, (i, remove) => pick(cards, i, remove))
}
function award(p, ammo, card, wave, remove) {
  const text = grant(p, card, wave, remove)
  if (level(p, 'single')) for (const a of ammo) {
    const surplus = Math.max(0, a[0] - 1)
    a[1] += surplus
    a[0] -= surplus
  }
  return text
}
export function pick(cards, index, remove = null) {
  if (game.mode !== 'upgrade' || cards !== game.offered || !Number.isInteger(index) || !cards[index]) return
  if (!validSwap(game.hero, cards[index], game.stage, remove)) return
  const d = game.room?.deal
  if (game.friend && (!d || d.wave !== game.stage || d.localPick != null)) return
  endSelection()
  game.offered = null
  if (!game.friend) {
    const text = award(game.hero, game.ammo, cards[index], game.stage, remove)
    play(660)
    resume()
    note(discoveries(game.hero) || text)
    return
  }
  d.localPick = index
  d.localRemove = remove
  play(660)
  modal(
    '<h2>Выбор сделан</h2><p class="big">' + perks[cards[index].id].name +
    '</p><p id="ready">Ждём напарника…</p><button id="ok">Выйти из комнаты</button>', menu,
  )
  if (guest()) game.room.pick = { wave: game.stage, index, remove, teamRound: !!d.teamRound }
  else settle()
  game.room.link.wake()
}
function settle() {
  const q = game.room, d = q.deal
  if (!d || guest() || game.mode !== 'upgrade' || d.localPick == null || d.guestPick == null) return
  q.hostReward = award(game.hero, game.ammo, d.host[d.localPick], d.wave, d.localRemove)
  q.reward = award(game.friend, game.gear.ammo, d.guest[d.guestPick], d.wave, d.guestRemove)
  // The two selections on the same wave need distinct acknowledgements.
  q.inventoryWave = d.wave * 2 + Number(!!d.teamRound)
  if (!d.teamRound && d.wave % 10 === 5) {
    q.deal = {
      wave: d.wave, teamRound: true, host: rollTeam(game.hero), guest: rollTeam(game.friend),
      localPick: null, guestPick: null,
    }
    offer(q.deal.host)
    q.link.wake()
    return
  }
  q.deal = null
  resume()
  note(discoveries(game.hero) || q.hostReward)
  q.link.wake()
}
export function receiveChoice(q, choice) {
  const d = q.deal
  if (!d || !choice || guest() || game.mode !== 'upgrade' || choice.wave !== d.wave ||
    d.guestPick != null || !Number.isInteger(choice.index) || !d.guest[choice.index]) return
  if (!!choice.teamRound !== !!d.teamRound ||
    !validSwap(game.friend, d.guest[choice.index], d.wave, choice.remove)) return
  d.guestPick = choice.index
  d.guestRemove = choice.remove
  settle()
  q.link.wake()
}
export function showDeal(q, s) {
  const cards = s.cards
  const teamRound = !!s.teamRound
  if (teamRound && game.stage % 10 !== 5) return
  if (q.deal?.wave === game.stage && q.deal.teamRound && !teamRound) return
  if (q.deal?.wave !== game.stage || !!q.deal.teamRound !== teamRound) {
    if (!Array.isArray(cards) || !cards.length || cards.length > choiceCount(game.hero) ||
      cards.some(c => {
        if (!c || (c.tier === 5) !== teamRound || !Number.isInteger(c.id) || !perks[c.id]) return true
        const card = makeCard(game.hero, perks[c.id], c.tier)
        return !card || card.steps !== c.steps || card.n !== c.n
      }) || new Set(cards.map(c => c.id)).size !== cards.length) return
    stop('upgrade')
    q.deal = { wave: game.stage, teamRound, localPick: null, guest: cards }
    q.pick = null
    offer(cards)
  }
  if (q.pick && $('ready')) $('ready').textContent = s.picked ? 'Ждём напарника…' : 'Отправляем выбор…'
}
