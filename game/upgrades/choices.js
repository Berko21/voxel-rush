import { guns } from '../balance/weapons.js'
import { choiceCount, magazine, level, makeCard, mimicPool, perks } from '../balance/perks.js'
import { play } from '../engine/audio.js'
import { resume, stop } from '../engine/session.js'
import { game } from '../engine/state.js'
import { guest } from '../multiplayer/team.js'
import { $, modal, note } from '../ui/dom.js'
import { menu } from '../ui/menu.js'
import { validSwap } from '../balance/builds.js'
import { bountyDeal, jackpotDeal, rollDeal, rollTeam } from './deal.js'
import { grant } from './effects.js'
import { endSelection } from './input.js'
import { observe } from './collection.js'
import { renderOffer } from './panel.js'

const prize = 'Охота за головой'
const chase = 'Джекпот · Золотой бегун'
function extra(p, title, ally) {
  if (title === chase) return jackpotDeal(p)
  return title === prize ? bountyDeal(p) : rollDeal(p, game.stage, Math.random, ally, true)
}

export function upgrade() {
  if (game.mode !== 'play' || guest()) return
  observe(game.hero)
  stop('upgrade')
  game.rewardTitle = game.hero.lost ? 'Утрачено · ' + game.hero.lost : ''
  game.bonuses = [game.hero, game.friend].map(p => [
    ...(p && game.event === 'jackpot' && game.jackpotWon ? [chase] : []),
    ...(p && game.event === 'bounty' ? [prize] : []),
    ...(level(p, 'scientist') ? ['Безумный учёный'] : []),
    ...(game.stage % 5 === 0 && level(p, 'jackpot') ? ['Джекпот'] : []),
  ])
  const cards = rollDeal(game.hero, game.stage, Math.random, game.friend)
  if (game.friend) {
    game.gear.queued = game.gear.trigger = false
    game.room.inventoryWave = game.stage * 8
    game.room.deal = {
      wave: game.stage, host: cards, guest: rollDeal(game.friend, game.stage, Math.random, game.hero),
      localPick: null, guestPick: null,
    }
    game.room.link.wake()
  }
  offer(cards)
}
// Backdrop taps and Escape must never leave a room after confirming a card.
function waitForPartner(title) {
  modal(title + '<p id="ready">Ждём напарника…</p><button id="askLeave">Выйти из комнаты</button>')
  $('askLeave').onclick = () => {
    const stay = () => waitForPartner(title)
    modal('<h2>Покинуть бой?</h2><p>Игра завершится у обоих.</p>' +
      '<button id="stay">Остаться</button><button id="leaveDuo">Завершить бой</button>', stay)
    $('stay').onclick = stay
    $('leaveDuo').onclick = menu
  }
}
function offer(cards) {
  play(500, 0.32, 0.07, 'triangle', 1200)
  game.offered = cards
  if (!cards.length) {
    endSelection()
    waitForPartner('<h2>Дополнительный выбор напарника</h2>')
    return
  }
  renderOffer(cards, (i, remove) => pick(cards, i, remove))
}
function award(p, ammo, card, wave, remove) {
  if (!card) return 'Выбор пропущен'
  const text = grant(p, card, wave, remove)
  if (p === game.hero) observe(p)
  if (perks[remove]?.key === 'single') ammo.forEach((a,i) => {
    const refill = Math.min(a[1],magazine(p,guns[i])-a[0])
    a[0] += refill
    a[1] -= refill
  })
  if (level(p, 'single')) for (const a of ammo) {
    const surplus = Math.max(0, a[0] - 1)
    a[1] += surplus
    a[0] -= surplus
  }
  return text
}
function validPick(player, cards, wave, index, remove) {
  if (!cards?.length || !Number.isInteger(index)) return false
  if (index === -1) return remove == null
  return !!cards[index] && validSwap(player, cards[index], wave, remove)
}
export function pick(cards, index, remove = null) {
  if (game.mode !== 'upgrade' || cards !== game.offered) return
  if (!validPick(game.hero, cards, game.stage, index, remove)) return
  const d = game.room?.deal
  if (game.friend && (!d || d.wave !== game.stage || d.localPick != null)) return
  endSelection()
  game.offered = null
  if (!game.friend) {
    const text = award(game.hero, game.ammo, cards[index], game.stage, remove)
    play(660)
    game.rewardTitle = game.bonuses?.[0]?.shift() || ''
    if (game.rewardTitle) return offer(extra(game.hero, game.rewardTitle, null))
    resume()
    note(text)
    return
  }
  d.localPick = index
  d.localRemove = remove
  play(660)
  waitForPartner('<h2>Выбор сделан</h2><p class="big">' + (index === -1 ? 'Пропущено' : perks[cards[index].id].name) + '</p>')
  if (guest()) game.room.pick = { wave: game.stage, index, remove, teamRound: !!d.teamRound, round: d.round || 0 }
  else settle()
  game.room.link.wake()
}
function settle() {
  const q = game.room, d = q.deal
  if (!d || guest() || game.mode !== 'upgrade' || d.localPick == null || d.guestPick == null) return
  if (d.host.length) q.hostReward = award(game.hero, game.ammo, d.host[d.localPick], d.wave, d.localRemove)
  if (d.guest.length) q.reward = award(game.friend, game.gear.ammo, d.guest[d.guestPick], d.wave, d.guestRemove)
  // Main, up to three personal bonuses and the team round each acknowledge separately.
  q.inventoryWave = d.wave * 8 + (d.teamRound ? 5 : (d.round || 0) + 1)
  game.rewardTitle = ''
  if (!d.teamRound && game.bonuses?.some(queue => queue.length)) {
    const [local, remote] = game.bonuses.map(queue => queue.shift())
    game.rewardTitle = local || ''
    q.deal = {
      wave: d.wave, round: (d.round || 0) + 1, title: remote,
      host: local ? extra(game.hero, local, game.friend) : [],
      guest: remote ? extra(game.friend, remote, game.hero) : [],
      localPick: local ? null : -1, guestPick: remote ? null : -1,
    }
    offer(q.deal.host)
    q.link.wake()
    return
  }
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
  note(q.hostReward)
  q.link.wake()
}
export function receiveChoice(q, choice) {
  const d = q.deal
  if (!d || !choice || guest() || game.mode !== 'upgrade' || choice.wave !== d.wave ||
    d.guestPick != null) return
  if ((choice.round ?? 0) !== (d.round || 0) || !!choice.teamRound !== !!d.teamRound ||
    !validPick(game.friend, d.guest, d.wave, choice.index, choice.remove)) return
  d.guestPick = choice.index
  d.guestRemove = choice.remove
  settle()
  q.link.wake()
}
export function showDeal(q, s) {
  const cards = s.cards
  const teamRound = !!s.teamRound
  const round = s.round ?? 0
  if (![0, 1, 2, 3].includes(round) || (teamRound && round)) return
  if (q.deal?.wave === game.stage && !teamRound && (q.deal.round || 0) > round) return
  if (teamRound && game.stage % 10 !== 5) return
  if (q.deal?.wave === game.stage && q.deal.teamRound && !teamRound) return
  if (q.deal?.wave !== game.stage || (q.deal.round || 0) !== round || !!q.deal.teamRound !== teamRound) {
    if (!Array.isArray(cards) || (!cards.length && !round) || cards.length > choiceCount(game.hero) ||
      cards.some(c => {
        if (!c || (c.tier === 5) !== teamRound || !Number.isInteger(c.id) || !perks[c.id]) return true
        const card = makeCard(game.hero, perks[c.id], c.tier)
        if (c.id === 219 && !mimicPool(game.hero).some(t => t.id === c.target)) return true
        return !card || card.steps !== c.steps || card.n !== c.n
      }) || new Set(cards.map(c => c.id)).size !== cards.length) return
    stop('upgrade')
    game.rewardTitle = String(s.title || '').replace(/[^а-яё ·]/gi, '').slice(0, 55)
    q.deal = { wave: game.stage, teamRound, round, localPick: null, guest: cards }
    q.pick = null
    offer(cards)
  }
  if (q.pick && $('ready')) $('ready').textContent = s.picked ? 'Ждём напарника…' : 'Отправляем выбор…'
}
