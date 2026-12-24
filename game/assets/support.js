import { model } from '../engine/graphics.js'
import { quality } from '../engine/quality.js'
import { game } from '../engine/state.js'
import { flash, shadow, spark } from './models.js'

const dark = 0x17243a, edge = 0x66768e, lid = 0xb5c6cf, band = 0xff962e
const ice = 0x47eeff, metal = 0x394a60
const ring = (b, x, y, z, r, h, color, lit = false) => b.hull(x, y, z, [
  [-h, 0, 0], [-h, r, r], [h, r, r], [h, 0, 0],
], color, 10, lit)
export const droneBody = model(b => {
  b.hull(0, 0, 0, [[-.17, 0, 0], [-.115, .21, .24], [.035, .26, .32],
    [.1, .215, .285], [.16, .16, .19], [.16, 0, 0]], [dark, metal, dark, lid, edge])
  b(0, .165, 0, .085, .015, .35, band)
  b(0, .026, .296, .28, .09, .054, dark)
  b(0, .03, .33, .19, .035, .015, ice, 1)
  b(0, -.112, .23, .135, .13, .22, dark)
  b(0, -.105, .373, .084, .074, .11, edge)
  b(0, -.105, .434, .053, .043, .01, ice, 1)
  for (const side of [-1, 1]) {
    b(side * .225, .006, 0, .085, .086, .41, band)
    b(side * .155, -.185, -.015, .043, .13, .06, metal)
    b(side * .155, -.246, -.015, .05, .034, .235, dark)
    for (const end of [-1, 1]) {
      const x = side * .41, z = end * .25
      b(side * .302, 0, z, .25, .067, .085, edge)
      ring(b, x, 0, z, .111, .066, dark)
      ring(b, x, -.058, z, .114, .014, ice, true)
      ring(b, x, .076, z, .075, .029, lid)
      b.hull(x, .082, z, [[0, .182, .182], [0, .214, .214], [.047, .214, .214],
        [.047, .182, .182], [0, .182, .182]], [metal, edge, lid, dark], 12)
    }
  }
})
export const fan = model(b => {
  b(0, 0, 0, .338, .014, .035, dark)
  b(0, .002, 0, .035, .014, .338, metal)
  ring(b, 0, .005, 0, .043, .024, band)
})
export const platform = model(b => {
  ring(b, 0, .095, 0, .37, .09, dark)
  ring(b, 0, .2, 0, .315, .04, band)
  ring(b, 0, .314, 0, .238, .08, metal)
  ring(b, 0, .466, 0, .134, .118, edge)
  ring(b, 0, .558, 0, .161, .029, ice, true)
  ring(b, 0, .642, 0, .25, .059, dark)
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    b(side * .25, .126, end * .25, .25, .16, .25, metal)
    b(side * .36, .057, end * .36, .174, .114, .197, dark)
    b(side * .36, .123, end * .36, .15, .032, .15, band)
  }
})
export const gunHead = model(b => {
  b(0, .002, -.034, .6, .428, .57, metal)
  b(0, .229, -.04, .47, .067, .49, lid)
  b(0, .271, -.072, .12, .027, .417, band)
  b(0, .102, .258, .3, .13, .108, dark)
  b(0, .102, .319, .192, .048, .016, ice, 1)
  b(0, -.082, .302, .21, .14, .11, dark)
  for (const s of [-1, 1]) {
    b(s * .309, .005, -.025, .115, .325, .4, band)
    b(s * .375, .006, -.025, .023, .202, .25, dark)
    for (let i = -1; i <= 1; i++) b(s * .392, .005, i * .065 - .025, .012, .12, .028, edge)
    b(s * .19, -.07, .31, .156, .174, .195, dark)
    b(s * .19, -.07, .543, .092, .098, .341, edge)
    b(s * .19, -.07, .728, .124, .138, .16, dark)
    b(s * .19, -.07, .747, .128, .141, .035, band)
    b(s * .19, -.07, .81, .066, .068, .013, ice, 1)
  }
})
const beams = [0xffc449, ice, 0xff8141].map(c => model(b => b(0, 0, 0, 1, 1, 1, c, 1)))
const fireCircle = model(b => b.hull(0, 0, 0, [[0, .95, .95], [0, 1, 1]], 0xff8729, 24, true))
export function drawSupport(draw) {
  const low = quality.level === 'low'
  for (const u of game.helpers || []) {
    const { x, y, z, yaw } = u
    const sin = Math.sin(yaw), cos = Math.cos(yaw)
    if (u.kind >= 2) continue
    if (u.kind === 0) {
      draw(droneBody, x, y, z, yaw)
      if (!low) for (const a of [-.41, .41]) for (const d of [-.25, .25])
        draw(fan, x + a * cos + d * sin, y + .113, z + d * cos - a * sin, game.elapsed * Math.sign(a * d) * 28)
    } else {
      draw(shadow, x, .07, z, 0, .87)
      draw(platform, x, 0, z, 0)
      draw(gunHead, x, y, z, yaw)
    }
    if (u.flash) {
      const muzzle = u.kind ? .86 : .48
      draw(flash, x + sin * muzzle, y - .09, z + cos * muzzle, yaw, .76)
    }
  }
  for (const ray of game.rays || []) {
    const { from: a, to: b, color } = ray
    const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z
    draw(beams[color] || beams[0], a.x + x / 2, a.y + y / 2, a.z + z / 2, Math.atan2(x, z),
      .027, false, -Math.atan2(Math.hypot(x, z), y), Math.hypot(x, y, z))
  }
  for (const v of game.zones || []) {
    draw(fireCircle, v.x, .085, v.z, 0, v.range)
    if (v.laser) {
      const a = game.elapsed * 3
      for (const side of [-1, 0, 1])
        draw(beams[1], v.x + side * Math.cos(a) * v.range * .7, 5, v.z + side * Math.sin(a) * v.range * .7, a, .065, false, 0, 10)
      continue
    }
    const count = low ? 4 : 10
    for (let i = 0; i < count; i++) {
      const a = i * 2.4, r = v.range * Math.sqrt((i + .25) / count) * .87
      const age = (game.elapsed * 1.8 + i * .37) % 1
      draw(spark[i % 2 ? 6 : 7], v.x + Math.sin(a) * r, .12 + age * .65,
        v.z + Math.cos(a) * r, a, .16 * (1 - age), false, 0, .42 * (1 - age))
    }
  }
}
