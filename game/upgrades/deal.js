import { catalog, level, makeCard } from '../balance/perks.js'
import { mythChance, rarity } from '../balance/rarity.js'

function weighted(pool, luck, random) {
  const weight = q => q.key === 'luck' ? (5 - luck) * .04 : 1
  let value = random() * pool.reduce((total, q) => total + weight(q), 0)
  return pool.find(q => (value -= weight(q)) < 0) || pool.at(-1)
}

// Called once per player by the host, never during retransmission.
export function rollDeal(p, wave, random = Math.random) {
  const luck = level(p, 'luck')
  const cards = []
  const limits = [Infinity, 6 + (wave >= 10), 4 + (wave >= 20), 3 + (wave >= 30) + (wave >= 40), 1]
  for (const q of catalog) if (q.tier && level(p, q.key)) limits[q.tier]--
  const eligible = catalog.filter(q => !q.tier || level(p, q.key) || limits[q.tier] > 0)
  function draw(tier, boost = false) {
    let pool = eligible.filter(q => !cards.some(c => q.id === c.id) && makeCard(p, q, tier))
    if (!pool.length) return null
    if (tier === 1) {
      const type = random() < .55 ? 0 : 1
      const matching = pool.filter(q => q.tier === type)
      if (matching.length) pool = matching
    }
    const chosen = weighted(pool, luck, random)
    if (boost && tier < 3 && luck && chosen.key !== 'luck' && random() < luck * .05) {
      if (tier === 0) return makeCard(p, chosen, 1) || makeCard(p, chosen, 0)
      const higher = draw(tier + 1)
      if (higher) return higher
    }
    return makeCard(p, chosen, tier)
  }

  if (mythChance(wave) && limits[4] && random() < mythChance(wave)) cards.push(draw(4))
  if (p.dryWaves >= 20) {
    const guaranteed = draw(3)
    if (guaranteed) cards.push(guaranteed)
  }
  while (cards.length < 3) {
    const tier = rarity(wave, random())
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
