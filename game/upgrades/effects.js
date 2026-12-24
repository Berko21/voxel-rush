import { armorLimit, bonus, factor, level, makeCard, perks } from '../balance/perks.js'

export function grant(p, card) {
  const q = perks[card.id]
  const valid = q && makeCard(p, q, card.tier)
  if (!valid || valid.n !== card.n || valid.steps !== card.steps) throw Error('Invalid perk')
  p.levels ??= {}
  p.levels[q.id] = level(p, q.key) + card.steps
  switch (q.key) {
    case 'armor': p.armor += card.n; break
    case 'health': p.max += card.n; p.hp += card.n; break
    case 'heart': p.max = Math.round(p.max * 1.75); p.hp = p.max; break
    case 'glass':
      p.max = Math.max(1, Math.round(p.max * .3))
      p.hp = Math.min(p.hp, p.max)
      p.armor = 0
      break
    case 'immortal':
      p.max *= 2
      p.reviveIn = 0
      break
  }
  p.damage = factor(p, 'power') * (level(p, 'glass') ? 3 : level(p, 'contract') ? 2.5 : level(p, 'immortal') ? .5 : 1)
  p.velocity = factor(p, 'velocity')
  p.rate = factor(p, 'rate')
  p.speed = 5.7 * factor(p, 'speed') * (level(p, 'immortal') ? .8 : 1)
  p.vamp = bonus(p, 'vamp') + 3 * level(p, 'contract')
  return q.name
}

export function afterWave(p) {
  p.hp = Math.min(p.max, p.hp + bonus(p, 'heal'))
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
      p.hp = Math.min(p.max, p.hp + bonus(p, 'regen'))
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
  p.unhurt = p.regenTime = 0
  if (p.hp <= 0) return revive(p)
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
  if (level(p, 'devour') && (p.meals = (p.meals || 0) + 1) % 5 === 0) p.max++
  const blood = level(p, 'blood') && (p.harvest = (p.harvest || 0) + 1) % 10 === 0
  p.hp = Math.min(p.max, p.hp + p.vamp + (blood ? Math.ceil(p.max / 4) : 0))
}

export function shotDamage(p, last) {
  const crit = bonus(p, 'crit') + 25 * level(p, 'glass')
  const triple = level(p, 'justice') && (p.shots = (p.shots || 0) + 1) % 7 === 0
  return p.damage * (last ? factor(p, 'last') : 1) *
    (1 + (1 - p.hp / p.max) * level(p, 'rage')) *
    (triple ? 3 : 1) * (crit && Math.random() < crit / 100 ? 2 : 1)
}
