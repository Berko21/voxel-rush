// The mythic roll is separate from the three regular slots.
export function rarity(wave, roll, gold = false) {
  const [gray, blue, epic] = wave % 10 === 0 ? [0, .37, .82]
    : wave % 5 === 0 ? [.25, .70, .94]
    : wave % 2 === 0 ? [.85, 1, 1] : [.65, .90, .99]
  // Preserve the epic/legend mix when their combined weight exceeds 100%.
  if (gold && blue < 1) {
    const high = Math.min(1, 3 * (1 - blue))
    if (roll >= 1 - high) return roll >= 1 - high * (1 - epic) / (1 - blue) ? 3 : 2
    return roll < gray / blue * (1 - high) ? 0 : 1
  }
  return roll < gray ? 0 : roll < blue ? 1 : roll < epic ? 2 : 3
}
export const mythChance = wave => wave > 0 && wave % 10 === 0 ? (wave >= 70 ? .15 : wave / 500) : 0
