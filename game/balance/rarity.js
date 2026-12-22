export function rarity(w, v) {
  const [a, b, c] = w % 5 ? [0.55, 0.84, 0.975] : w % 10 ? [0.23, 0.65, 0.93] : [0.1, 0.48, 0.86]
  return v < a ? 0 : v < b ? 1 : v < c ? 2 : 3
}
