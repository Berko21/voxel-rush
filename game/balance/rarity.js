// The mythic roll is separate from the three regular slots.
export function rarity(wave, roll) {
  const [gray, blue, epic] = wave % 10 === 0 ? [0, .37, .82]
    : wave % 5 === 0 ? [.25, .70, .94]
    : wave % 2 === 0 ? [.85, 1, 1] : [.65, .90, .99]
  return roll < gray ? 0 : roll < blue ? 1 : roll < epic ? 2 : 3
}
export const mythChance = wave => wave > 0 && wave % 10 === 0 ? (wave >= 70 ? .15 : wave / 500) : 0
