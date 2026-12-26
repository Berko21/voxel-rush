import { model } from '../engine/graphics.js'
import { clear } from '../maps/city.js'

const { sin, cos, min, max, PI } = Math
const column = model(b => {
  b.hull(0,0,0,[[0,1.65,1.65],[.78,.9,.9],[4,.72,.72],[14,.77,.77],[65,1,1]],
    [0xffffc6,0xfffbd6,0xfffee6,0xffe5ab],12,true)
  for (let i=0;i<12;i++) {
    const a = i*PI/6
    const r = 1.02+.13*sin(a*4)
    b.hull(r*sin(a),0,r*cos(a),[[0,.22,.22],[3,.12,.12],[12,.07,.07],[43,0,0]],
      [0xff5b20,0xffae32,0xff6832],4,true)
  }
})
const shock = model(b => b.hull(0,0,0,[[0,1,1],[.11,.967,.967],[.13,.94,.94]],
  [0xff6333,0xffed9c],48,true))
const crown = model(b => {
  for (let i=0;i<16;i++) {
    const a = i*PI/8, x = sin(a), z = cos(a)
    const h = 1.6+.88*sin(i*2.4)
    b.hull(0,0,0,[[0,.42,.42,x*.7,z*.7],[h*.44,.24,.24,x*1.44,z*1.44],
      [h,0,0,x*2.1,z*2.1]],[0xffde5a,0xff5925],4,true)
  }
})
const dust = model(b => b.gem(0,0,0,1,.65,1,[0x543737,0x925441,0xc68450,0xffbe72],6))
const spark = model(b => b.hull(0,0,0,[[-1,0,0],[-.16,1,1],[0,0,0]],
  [0xff5d16,0xffec82],3,true))

export function drawOrbital(draw,e,t,detail,d) {
  const {x,z,value:radius} = e
  const close = min(1,d*.32)
  const width = close*(.98+.06*cos(51*t))*min(1,.08+t*17)*max(0,min(1,(.52-t)*4))
  if (width>0) {
    draw(column,x,.03,z,t*3,width,false,0,1)
    if (detail) {
      draw.fireHalo?.(x,1,z,5*width,'#ff5a24',.94,clear)
      draw.fireHalo?.(x,3.4,z,3*width,'#ffaf3c',.65,clear)
    }
    if (t<.34) draw(crown,x,.08,z,e.id,close*(.45+2*t),false,0,close*sin(PI*t/.34))
  }
  if (t<.43) {
    const reach = radius*(1-max(0,1-t/.32)**3)
    draw(shock,x,.09,z,0,reach,false,0,1)
    if (detail && t>.08) draw(shock,x,.09,z,0,reach*.78,false,0,.5)
  }
  for (let i=0;i<6+detail*5;i++) {
    const a = e.id+i*2.4
    const v = 4.8+2.6*cos(i*3), vy = 5.5+3*sin(7*i)
    const h = .16+t*(vy-10*t)
    if (h>0 && t<.7)
      draw(spark,x+sin(a)*v*t,h,z+cos(a)*v*t,a,.043,false,-Math.atan2(v,vy-20*t),.95-t)
    if (t>.1 && i%2===0 && d>2) {
      const r = radius*(.38+.54*Math.sqrt(t))
      draw(dust,x+sin(a)*r,.18+t*.64,z+cos(a)*r,t*4, (.55+.19*sin(i))*sin(PI*(t-.1)/.75))
    }
  }
}
