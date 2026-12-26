import { tuning as t } from '../balance/epic.js'
import { healPlayer } from './healing.js'
import { active, validSwap } from '../balance/builds.js'
import { aid } from './team.js'
import { armorLimit, catalog, effectiveCard, bonus, factor, level, makeCard, perks } from '../balance/perks.js'

// Store only the changes made by a deal. Later upgrades must survive a swap.
function scaleHealth(p, multiplier) {
  const delta = p.dealHealth = {}
  for (const field of ['max', 'heartBonus', 'mealBonus']) {
    if (!p[field]) continue
    const before = p[field]
    p[field] = Math.max(field === 'max' ? 1 : 0, Math.round(before * multiplier))
    delta[field] = p[field] - before
  }
}

function endDeal(p, key) {
  if (p.dealHealth) {
    for (const [field, change] of Object.entries(p.dealHealth)) p[field] -= change
    delete p.dealHealth
  }
  if (key === 'glass') {
    p.armor = p.storedArmor || 0
    delete p.storedArmor
  }
  if (key === 'immortal') p.reviveIn = 0
  if (key === 'contract') p.drainTime = 0
  if (key === 'gambler') p.dealIndex = 0
  if (key === 'roulette') p.rouletteCount = 0
  if (key === 'timeLord') { p.timeCycle = 0; p.timeStarted = false }
  if (key === 'king') {
    p.royalKills = 0
    p.raised = level(p, 'necro') ? (p.raised || []).filter(u => !u.royal).slice(0,3) : []
  }
}

function removePerk(p, id) {
  const key = perks[id].key
  if (key === 'health') p.max -= bonus(p, key)
  if (key === 'armor') p.armor = 0
  const tank = active(p, 'tank')
  delete p.levels[id]
  if (perks[id].tier === 4) endDeal(p, key)
  if (p.dealHealth && (key === 'heart' || key === 'devour')) {
    const field = key === 'heart' ? 'heartBonus' : 'mealBonus'
    p.dealHealth.max -= p.dealHealth[field] || 0
    delete p.dealHealth[field]
  }
  if (tank && !active(p, 'tank')) p.max -= 50
  if (key === 'satellite') p.laserTicks = 0
  if (key === 'clone') p.copyUnit = null
  if (key === 'necro' && !level(p, 'king')) p.raised = []
  if (key === 'survivor') p.survivorWait = 0
  if (key === 'army') p.wing = null
  if (key === 'infinite') { p.freeTime = 0; p.rapidKills = [] }
  if (key === 'slow') p.slowTime = 0
  if (key === 'heart') { p.max -= p.heartBonus; p.heartBonus = 0 }
  if (key === 'devour') { p.max -= p.mealBonus || 0; p.meals = p.mealBonus = 0 }
  if (key === 'donor') p.donation = 0
  if (key === 'turret') { p.turretUnit = null; p.turretWait = 0 }
  if (key === 'drone') p.droneUnit = null
  if (key === 'aura') p.auraWait = 2
  if (key === 'overload') p.overload = null
  if (key === 'chainBolt') p.boltCount = 0
  if (key === 'blast') p.blastCount = 0
  if (key === 'seek') p.seekCount = 0
  if (key === 'overflow') p.excessArmor = 0
  if (['fire', 'ice', 'toxin', 'shock'].includes(key)) p.lordCount = 0
  if (key === 'rush') p.rushTime = 0
  if (key === 'streak') p.chain = 0
  if (key === 'justice') p.shots = 0
  if (key === 'blood') p.harvest = 0
  if (key === 'hunt') p.hunts = 0
  if (key === 'regen') p.regenTime = 0
  if (key === 'shield') p.shieldWait = 0
  if (key === 'ghost') p.ghostWait = 0
  p.max = Math.max(level(p, 'gold') ? 30 : 1, p.max)
  p.hp = Math.min(p.hp, p.max)
  p.armor = Math.min(p.armor, armorLimit(p))
}

export function grant(p, card, wave = 0, remove = null) {
  const q = perks[card.id]
  const valid = q && makeCard(p, q, card.tier)
  if (!valid || valid.n !== card.n || valid.steps !== card.steps) throw Error('Invalid perk')
  if (!validSwap(p, card, wave, remove)) throw Error('Invalid replacement')
  if (remove != null) removePerk(p, remove)
  const tank = active(p, 'tank')
  p.levels ??= {}
  if (q.tier === 3) (p.legendHistory ??= []).push(q.id)
  p.levels[q.id] = level(p, q.key) + card.steps
  if (q.key === 'mimic') {
    const { id, steps } = effectiveCard(p, card)
    p.levels[id] = (p.levels[id] || 0) + steps
  }
  switch (q.key) {
    case 'armor': p.armor += card.n; break
    case 'health': p.max += card.n; p.hp += card.n; break
    case 'heart':
      p.heartBonus = Math.round(p.max * .75)
      p.max += p.heartBonus
      p.hp = p.max
      break
    case 'glass':
      scaleHealth(p, .3)
      p.storedArmor = p.armor
      p.hp = Math.min(p.hp, p.max)
      p.armor = 0
      break
    case 'immortal':
      scaleHealth(p, 2)
      p.reviveIn = 0
      break
  }
  if (!tank && active(p, 'tank')) { p.max += 50; p.hp += 50 }
  recalculate(p)
  return q.name
}

function recalculate(p) {
  p.damage = factor(p, 'power') * (level(p, 'glass') ? 3 : level(p, 'contract') ? 2.5 : level(p, 'immortal') ? .5 : 1)
  if (level(p, 'king')) p.damage *= .4
  p.velocity = factor(p, 'velocity')
  if (level(p, 'single')) p.damage *= 10
  p.rate = factor(p, 'rate') * (level(p, 'speedDemon') ? 2 : level(p, 'cursed') ? 1.5 : 1)
  p.speed = 5.7 * factor(p, 'speed') * (level(p, 'immortal') ? .8 : 1)
  if (level(p, 'speedDemon')) p.speed *= 2
  p.vamp = bonus(p, 'vamp') + 3 * level(p, 'contract')
}

export function afterWave(p, wave = 0, random = Math.random) {
  p.lost = ''
  if (level(p, 'scientist') && wave && wave % 5 === 0) {
    const pool = catalog.filter(c => c.tier !== 4 && c.key !== 'mimic' && level(p, c.key))
    if (pool.length) {
      const lost = pool[Math.floor(random() * pool.length)]
      removePerk(p, lost.id)
      recalculate(p)
      p.lost = lost.name
    }
  }
  if (level(p, 'gold') && p.max > 30) {
    const loss = Math.min(2,p.max-30)
    const delta = p.dealHealth ??= { max: 0 }
    delta.max -= loss
    p.max -= loss
    p.hp = Math.min(p.hp, p.max)
    p.armor = Math.min(p.armor, armorLimit(p))
  }
  healPlayer(p, bonus(p, 'heal'))
  p.survived = false
  p.armor = Math.min(armorLimit(p), p.armor + bonus(p, 'plate'))
  p.rescued = false
  if (p.reviveIn > 0) p.reviveIn--
}

export function revive(p) {
  if (p.hp > 0 || !level(p, 'immortal') || p.reviveIn) return
  p.hp = p.max
  p.reviveIn = 5
}

export function combatTick(p, dt, inBattle) {
  for (const key of ['freeTime', 'slowTime', 'slowWait', 'deathWait'])
    if (p[key] > 0) p[key] = Math.max(0, p[key] - dt)
  if (p.rapidKills) p.rapidKills = p.rapidKills.map(age => age + dt).filter(age => age <= 4)
  if (p.survivorWait > 0) p.survivorWait = Math.max(0, p.survivorWait - dt)
  if (p.rushTime > 0) p.rushTime = Math.max(0, p.rushTime - dt)
  if (active(p, 'healthy')) {
    p.healthyTime = (p.healthyTime || 0) + dt
    if (p.healthyTime >= 3) { healPlayer(p, 1); p.healthyTime -= 3 }
  }
  p.shieldWait = Math.max(0, (p.shieldWait || 0) - dt)
  p.ghostWait = Math.max(0, (p.ghostWait || 0) - dt)
  p.unhurt = (p.unhurt || 0) + dt
  if (level(p, 'contract') && inBattle) {
    p.drainTime = (p.drainTime || 0) + dt
    if (p.drainTime >= 1) {
      p.drainTime--
      p.hp = Math.max(0, p.hp - 2)
      revive(p)
      if (!p.hp) return
    }
  }
  if (p.unhurt >= 5 && level(p, 'regen')) {
    p.regenTime = (p.regenTime || 0) + dt
    if (p.regenTime >= 1) {
      p.regenTime--
      if (p.hp === p.max && active(p, 'fortress')) p.armor = Math.min(armorLimit(p), p.armor + 2)
      healPlayer(p, bonus(p, 'regen'))
    }
  }
}

export function blockHit(p) {
  if (level(p, 'shield') && !p.shieldWait) {
    p.shieldWait = level(p, 'shield') === 1 ? 15 : 10
    return true
  }
  return level(p, 'dodge') && Math.random() < bonus(p, 'dodge') / 100
}

export function onHit(p, oldHP) {
  p.chain = p.healthyTime = p.unhurt = p.regenTime = 0
  if (p.hp <= 0 && level(p, 'survivor') && !p.survived && !p.survivorWait) {
    p.survived = true
    p.survivorWait = t.survivorCooldown[level(p, 'survivor') - 1]
    p.hp = 1
    return
  }
  if (p.hp <= 0 && level(p, 'undying') && !p.deathWait) {
    p.hp = 1
    p.immune = 5
    p.deathWait = 120
    return
  }
  if (p.hp <= 0 && level(p, 'phoenix') && !p.phoenixUsed) {
    p.hp = p.max
    p.reborn = p.phoenixUsed = true
    return
  }
  if (p.hp <= 0) return revive(p)
  if (level(p, 'slow') && !p.slowWait && oldHP >= p.max / 4 && p.hp < p.max / 4) {
    p.slowTime = 5
    p.slowWait = 45
  }
  if (!p.rescued && oldHP >= p.max * .25 && p.hp < p.max * .25) {
    p.armor = Math.min(armorLimit(p), p.armor + bonus(p, 'rescue'))
    p.rescued = true
  }
  if (!p.ghostWait && level(p, 'ghost') && oldHP >= p.max * .2 && p.hp < p.max * .2) {
    p.immune = bonus(p, 'ghost')
    p.ghostWait = 35
  }
}

export function onKill(p) {
  if (!p || p.hp <= 0) return
  if (level(p, 'infinite')) {
    const recent = p.rapidKills ??= []
    recent.push(0)
    if (recent.length >= 5) { p.freeTime = 8; p.rapidKills = [] }
  }
  if (level(p, 'devour') && (p.meals = (p.meals || 0) + 1) % 5 === 0) {
    p.max++
    p.mealBonus = (p.mealBonus || 0) + 1
  }
  const blood = level(p, 'blood') && (p.harvest = (p.harvest || 0) + 1) % 10 === 0
  if (level(p, 'rush')) p.rushTime = 3
  if (level(p, 'streak')) p.chain = Math.min(10, (p.chain || 0) + 1)
  const vamp = p.vamp * (active(p, 'demon') && p.hp < .3 * p.max ? 3 : 1)
  if (level(p, 'donor')) {
    p.donation = (p.donation || 0) + vamp * 3
    aid(p, Math.floor(p.donation / 10))
    p.donation %= 10
  }
  healPlayer(p, vamp + (blood ? Math.ceil(p.max / 4) : 0))
}

export function shotDamage(p, last, shot = {}) {
  const crit = bonus(p, 'crit') + 25 * level(p, 'glass')
  const triple = level(p, 'justice') && (p.shots = (p.shots || 0) + 1) % 7 === 0
  shot.crit = !!crit && Math.random() < crit / 100
  return p.damage * (1 + (p.chain || 0) * .03) * (last ? factor(p, 'last') : 1) *
    (1 + (1 - p.hp / p.max) * level(p, 'rage')) *
    (triple ? 3 : 1) * (shot.crit ? 2 : 1)
}
