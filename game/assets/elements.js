import { model } from '../engine/graphics.js'
import { quality } from '../engine/quality.js'
import { game } from '../engine/state.js'

const { sin, cos, PI, floor } = Math
const meshes = new Map()

// Local space from feet to shoulders. All actors share the same finite set of poses.
function frost(b, detail, t) {
  const n = 4 + detail * 3
  for (let i = 0; i < n; i++) {
    const a = 2 * PI * i / n
    const x = sin(a), z = cos(a)
    const h = .32 + .11 * cos(i * 2.4) + .04 * sin(t + i)
    const y = i % 2 ? .82 : .08
    b.hull(x*.32,y,z*.32,[[0,.065,.065],[h*.3,.13,.1,x*.07,z*.07],
      [h,.075,.06,x*.19,z*.19],[h+.13,0,0,x*.26,z*.26]],
    [0x2881bb,0x7bdfff,0xe4ffff],4,false,a)
  }
}

function shock(b, detail, t) {
  for (let i = 0; i < 2 + detail; i++) {
    const a = i * 2.4 + t
    const rings = []
    for (let j = 0; j <= 6; j++) {
      const angle = a + j*.21 + .19 * sin(17*j + i + t*3)
      const w = j === 0 || j === 6 ? 0 : .026 + .01*cos(j + t)
      rings.push([.13 + j*.22, w, w, .53*sin(angle), .53*cos(angle)])
    }
    b.hull(0,0,0,rings,[0x8774ff,0x9acaff,0xffffff,0xeafaff,0x9acaff,0x807aff],3,true)
  }
}

function toxin(b, detail, t) {
  for (let i = 0; i < 4 + detail * 4; i++) {
    const age = (t / (2*PI) + i*.618) % 1
    const a = i*2.4 + .24*sin(t+i)
    const r = .57 + age*.2
    const w = (.09 + .035*cos(i*3)) * sin(PI*age)
    const h = w * (i%3 ? 1 : 2.3)
    b.hull(r*sin(a),.3+age*1.57,r*cos(a),[[-h,0,0],[0,w,w],[h,0,0,.025*sin(a),0]],
      [0x48ce33,0xc6ff66],4,true)
  }
}

const builders = [frost, shock, toxin]
export function drawElements(draw, e, flags, size, distance) {
  const drone = e.type === 1
  const y = drone ? e.y - .35*size : e.y
  if (distance >= 32 || (draw.inView && !draw.inView(e.x,y+size*.85,e.z,size*1.3))) return
  const detail = distance > 18 || quality.level === 'low' ? 0 :
    distance > 10 || quality.level === 'medium' ? 1 : 2
  const time = game.elapsed + (e.id || 0)*.17
  for (let i = 0; i < builders.length; i++) {
    if (!(flags & (2 << i))) continue
    const frames = 8 + detail * 4
    const frame = floor(time * frames * (i === 1 ? 1.25 : .75)) % frames
    const key = (i*3 + detail)*16 + frame
    if (!meshes.has(key)) meshes.set(key,model(b => builders[i](b,detail,frame*2*PI/frames)))
    draw(meshes.get(key),e.x,y,e.z,e.id || 0,size,false,0,drone ? size*.45 : size)
  }
}
