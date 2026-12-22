import { game } from '../engine/state.js'

// The host simulates damage, AI, projectiles, loot and both inventories.
// The second client moves its camera locally and sends its pose and input.
export const team = () => (game.friend ? [game.hero, game.friend] : [game.hero]),
  guest = () => game.room?.side === 'guest'

// Swap only equipment fields, never room state or another player's identity.
// Callbacks run synchronously inside one simulation step.
const equipment = [
  'ammo',
  'slot',
  'reloading',
  'cool',
  'throwWait',
  'trigger',
  'queued',
  'kick',
  'weaponDelay',
]
export function asPartner(fn) {
  const active = game.p
  const previous = {}
  const gear = game.gear
  for (const key of equipment) {
    previous[key] = game[key]
    game[key] = gear[key]
  }
  game.p = game.friend
  try {
    fn()
  } finally {
    for (const key of equipment) {
      gear[key] = game[key]
      game[key] = previous[key]
    }
    game.p = active
  }
}
