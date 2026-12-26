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

// Face the camera so the narrow gold edges and hollow vapour rings stay readable.
function shock(b, detail, t) {
  function bolt(x,y,z,dx,dy,w) {
    const point = (u,v) => [x+dx*u+w*v,y+dy*u,z]
    for (const side of [-1,1]) {
      const a = side === 1 ? .43 : -1, c = side === 1 ? 1 : -.43
      b.quad([point(0,a),point(1,a),point(1,c),point(0,c)],0xffb400)
    }
    b.quad([point(0,-.43),point(1,-.43),point(1,.43),point(0,.43)],0xfffb88)
  }
  for (const side of [-1,1]) {
    const n = 6+detail
    let x = side*.46, y = .12
    for (let j=1;j<=n;j++) {
      const next = side*(.48+.14*sin(t*3+j*2.7+side)+.09*cos(j*3.1+t))
      const h = 1.45/n
      const w = .013+.029*sin(PI*(j-.5)/n)
      bolt(x,y,-.56,next-x,h,w)
      if (detail && j%3 === 0) {
        bolt(x,y,-.55,side*.19,.09,w*.56)
        bolt(x+side*.19,y+.09,-.55,side*.09,.22,w*.27)
      }
      x = next
      y += h
    }
  }
}

function toxin(b, detail, t) {
  const n = 10+detail*3
  for (let i=0;i<4+detail*2;i++) {
    const age = (t/(2*PI)+i*.618)%1
    const side = i%2 ? 1 : -1
    const x = side*(.43+.23*age+.09*sin(t*2+i)), y = .1+age*1.87
    const r = (.055+.14*age)*(.86+.24*cos(i*4))*Math.min(1,age*12)
    const thick = .46*(1-age)
    const point = (j,k) => {
      const a = j*2*PI/n+t+2*i
      const radius = k*r*(1+.055*sin(3*a+t))
      return [x+radius*cos(a),y+radius*sin(a),-.42]
    }
    for (let j=0;j<n*(1-age**3);j++) {
      b.quad([point(j,1),point(j,1-thick),point(j+1,1-thick),point(j+1,1)],
        j < n*.32 ? 0xc4ff72 : 0x62e848)
    }
    if (detail && i%2 === 0) {
      const w = .042*sin(age*PI)
      b.gem(x+side*r*1.17,y+r,-.38,w,w,w,0xa0ff52,6,true)
    }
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
    draw(meshes.get(key),e.x,y,e.z,i === 0 ? e.id || 0 : game.p.yaw || 0,size,false,0,drone ? size*.45 : size)
  }
}
