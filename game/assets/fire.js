import { model } from '../engine/graphics.js'
import { quality } from '../engine/quality.js'
import { game } from '../engine/state.js'
import { clear } from '../maps/city.js'

// Shared geometry for every burning area. A complete loop is 1.5 seconds.
const cache = new Map()
const { sin, cos, PI, sqrt, floor } = Math
function mesh(frame, count, body) {
  const key = frame + count * 64 + (body ? 4096 : 0)
  if (!cache.has(key)) cache.set(key, model(b => {
    const time = frame / 36
    for (let i = 0; i < count; i++) {
      const angle = 2.4 * i
      const a = 2 * PI * time + angle
      const r = body ? .39 : .84 * sqrt((i + .22) / count)
      const x = r * cos(angle), z = r * sin(angle)
      const phase = a * 3 + i * .67
      const h = (.85 + .27 * sin(phase) + .12 * cos(2*a)) * (1.2 - r * .6) * (.88 + .24 * cos(angle*5))
      const w = (body ? .14 : .79 / sqrt(count)) * (.9 + .12 * sin(phase + 1))
      const bend = w * (.28 + .68 * sin(phase + 2))
      const y = body ? .14 + (i % 3) * .32 : 0
      const lean = cos(a*2) * w * .48
      b.hull(x,y,z,[[0,w*.73,w*.7],[h*.21,w,w*.77,-bend*.4],
        [h*.45,w*.52,w*.5,bend*.62,lean],[h*.72,w*.26,w*.22,bend*.5+lean,lean*.6],
        [h,0,0,bend*1.35+w*.32*sin(a*4),w*.47*cos(phase)]],
      [0xff7913,0xff5414,0xff4213,0xd9230c],5,true,angle)
      for (const side of [-1,1]) {
        const l = h * (.55 + .24 * sin(phase+side*2))
        b.hull(x+w*.34*side,y,z+w*.42*side,[[0,w*.56,w*.55],
          [l*.26,w*.67,w*.62],[l*.59,w*.37,w*.3,w*side*.42],
          [l,0,0,bend*.9,w*side*.42]], [0xfff295,0xffbc25,0xff8414],4,true,a)
      }
      const age = (time*2 + i*.618) % 1
      const s = .035 * (1-age) + .007
      b(x+age*.18*sin(a),y+.45+age*1.27,z+age*.14*cos(a),s,s*2.8,s,0xffb334,1)
    }
  }))
  return cache.get(key)
}

export function flames(draw, obj, size, body = false) {
  const { x, z } = obj
  const y = body ? obj.y : .09
  const dist = (game.p.x-x)**2 + (game.p.z-z)**2
  if (dist > 38**2 || (draw.inView && !draw.inView(x,y+.6,z,size+1))) return
  const simple = quality.level === 'low' || dist > 17**2
  const count = body ? (simple ? 3 : 6) : (simple ? 8 : 24)
  const time = game.elapsed + (body ? obj.id || 0 : Math.abs(x+z)) * .13
  const frame = simple ? 3 * (floor(time*8)%12) : floor(time*24)%36
  draw(mesh(frame,count,body),x,y,z,body ? time*.38 : x+z,size,false,0,body ? size*.75 : 1.15)
  if (!simple && !body) draw.fireHalo?.(x,.45,z,size*1.45,'#ff540c',.64+.09*sin(time*12),clear)
}
