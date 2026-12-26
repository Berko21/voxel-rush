import { catalog, level } from '../balance/perks.js'
import { game } from '../engine/state.js'

export function results() {
  const players = game.friend ? [game.hero, game.friend] : [game.hero]
  return '<section class="results">' + players.map(p => {
    const cards = catalog.filter(c => level(p, c.key) > 0)
    const nick = String(p.nick || 'Игрок').replace(/[^\p{L}\p{N}_ .-]/gu, '').slice(0, 16)
    const kills = game.friend ? p.frags || 0 : game.kills
    return '<article><header>' + nick + '<b>Убийств · ' + kills + '</b></header>' +
      (cards.length ? '<details open><summary>Примочки · ' + cards.length + '</summary><div>' +
        cards.map(c => '<span class="tier' + c.tier + '">' + c.name +
          (c.cap > 1 ? ' ×' + level(p, c.key) : '') + '</span>').join('') +
        '</div></details>' : '<p>Без примочек</p>') + '</article>'
  }).join('') + '</section>'
}
