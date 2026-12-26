// Simulation values shared by both players. All times are in seconds.
export const tuning = {
  cloneDamage: .5, cloneChance: .5,
  bounce: [.6, .85], bounceRange: 12, fragmentCount: [3, 5], fragmentScale: .28,
  explosionEvery: [5, 4], blastRadius: 2.5, blastScale: .8,
  seekEvery: [8, 5], seekRange: 40, overloadShots: [3, 5],
  chainEvery: [10, 7], chainRange: 7, grindChance: [.25, .4],
  knockRadius: [4, 6], headRefund: [.3, .5], excess: [.5, .75],
  survivorCooldown: [60, 40], mirrorChance: [.2, .35],
  satelliteDamage: 750, satelliteTicks: 12, orbitDamage: 500, orbitRadius: 5,
  droneRange: [16, 22], droneDamage: [20, 32], armyDamage: 22, droneDelay: .8,
  turretCooldown: [30, 24], turretLife: 12, turretRange: 19, turretDelay: .4,
  turretDamage: [35, 50], auraRadius: [3, 4.5], auraPower: [30, 45],
  pullRadius: [6, 9], pullTime: .55, burnTime: 3, zoneLimit: 8, rayLimit: 16,
}
