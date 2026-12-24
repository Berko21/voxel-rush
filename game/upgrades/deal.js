import { bonus, catalog, choiceCount, level, makeCard, mimicPool } from '../balance/perks.js'
import { mythChance, rarity } from '../balance/rarity.js'

function weighted(pool, luck, random) {
  const weight = q => q.key === 'luck' ? (5 - luck) * .04 : 1
  let value = random() * pool.reduce((total, q) => total + weight(q), 0)
  return pool.find(q => (value -= weight(q)) < 0) || pool.at(-1)
}

// Called once per player by the host, never during retransmission.
export function rollDeal(p, wave, random = Math.random, ally = null, extra = false) {
  const luck = level(p, 'luck')
  const cards = []
  const boostChance = luck * .05 + (level(ally, 'sharedLuck') ? bonus(ally, 'luck') / 200 : 0)
  const eligible = catalog.filter(q => q.tier !== 5)
  function draw(tier, boost = false) {
    let pool = eligible.filter(q => !cards.some(c => q.id === c.id) && makeCard(p, q, tier))
    if (!pool.length) return null
    if (tier === 1) {
      const type = random() < .55 ? 0 : 1
      const matching = pool.filter(q => q.tier === type)
      if (matching.length) pool = matching
    }
    const chosen = weighted(pool, luck, random)
    if (boost && tier < 3 && boostChance && chosen.key !== 'luck' && random() < boostChance) {
      if (tier === 0) return makeCard(p, chosen, 1) || makeCard(p, chosen, 0)
      const higher = draw(tier + 1)
      if (higher) return higher
    }
    const card = makeCard(p, chosen, tier)
    if (chosen.key === 'mimic') {
      const pool = mimicPool(p)
      card.target = pool[Math.floor(random() * pool.length)].id
    }
    return card
  }

  if (level(p, 'gambler')) {
    p.dealIndex = (p.dealIndex || 0) + 1
    while (cards.length < choiceCount(p)) {
      const card = (p.dealIndex % 3 === 0 && draw(3)) || draw(0)
      if (!card) break
      cards.push(card)
    }
    return cards
  }
  if (!extra && mythChance(wave) && random() < mythChance(wave)) {
    const deal = draw(4)
    if (deal) cards.push(deal)
  }
  if (p.dryWaves >= 20) {
    const guaranteed = draw(3)
    if (guaranteed) cards.push(guaranteed)
  }
  while (cards.length < choiceCount(p)) {
    const tier = rarity(wave, random(), level(p, 'gold'))
    let card = draw(tier, true)
    // On bosses prefer a higher tier to a gray fallback.
    if (!card && wave % 10 === 0) card = draw(2) || draw(3)
    for (let t = tier - 1; !card && t >= 0; t--) card = draw(t)
    if (!card) card = draw(1)
    if (!card) break // All capped except the unbounded damage card.
    cards.push(card)
  }
  if (wave % 10 === 0 && !cards.some(c => c.tier >= 2)) {
    const guaranteed = draw(2) || draw(3)
    if (guaranteed) cards[Math.floor(random() * cards.length)] = guaranteed
  }
  p.dryWaves = cards.some(c => c.tier === 3) ? 0 : (p.dryWaves || 0) + 1
  return cards
}

export function rollTeam(p, random = Math.random) {
  const pool = catalog.filter(q => q.tier === 5 && !level(p, q.key))
  const cards = []
  while (pool.length && cards.length < choiceCount(p)) {
    const [q] = pool.splice(Math.floor(random() * pool.length), 1)
    cards.push(makeCard(p, q, 5))
  }
  return cards
}

// This extra reward is independent of luck, deals and the pity counter.
export function bountyDeal(p, random = Math.random) {
  const pool = catalog.filter(c => c.tier === 2 && makeCard(p, c, 2))
  const cards = []
  while (pool.length && cards.length < choiceCount(p)) {
    const [perk] = pool.splice(Math.floor(random() * pool.length), 1)
    cards.push(makeCard(p, perk, 2))
  }
  return cards
}
