import { allies, leg, paint } from './models.js'
import { animateHero } from './operator.js'
import { decodeRig } from '../engine/glb.js'

let hero, pending
export function loadHero() {
  return pending ??= fetch('/models/hero.glb').then(async response => {
    if (!response.ok) throw Error('Missing hero')
    const layers = decodeRig(await response.arrayBuffer(), name => name.split('.')[1],
      ['HipL','HipR','KneeL','KneeR','FootL','FootR','Pelvis','Body','Head','ArmL','ArmR','ElbowL','ElbowR','HandL','HandR','Weapon','Grip','Front','Load','Support','Magazine'])
    const first = layers(paint[0])
    if (!['Body','Head','HipL','HipR','KneeL','KneeR','FootL','FootR','Magazine','Rifle','Rescue'].every(k => first[k])) throw Error('Incomplete hero')
    hero = layers
    return true
  }).catch(() => { pending = null; return false })
}

export function drawHero(draw, skin, x, y, z, yaw, down = false, motion = {}) {
  if (draw.inView && !draw.inView(x,y+1,z,1.65)) return
  const m = hero?.(paint[skin] ?? paint[0])
  if (!m) {
    if (!down) for (const sign of [-1,1])
      draw(leg,x+sign*Math.cos(yaw)*.18,y,z-sign*Math.sin(yaw)*.18,yaw)
    draw(allies[skin] || allies[0],x,y,z,yaw,1,false,0,down ? .48 : 1)
    return
  }
  animateHero(draw,m,x,y,z,yaw,{...motion,down})
}

// Render a small three-quarter portrait from the same tinted triangles as the arena.
export async function portraits() {
  if (!await loadHero()) return
  document.querySelectorAll('[data-skin]').forEach(button => {
    const icon = button.querySelector('svg')
    if (!icon) return
    const m = hero(paint[+button.dataset.skin])
    const faces = []
    for (const {triangles:t} of [m.Head,m.Body,m.ArmL,m.ArmR,m.Spine]) {
      for (let i=0;i<t.length;i+=18) {
        const points = []
        let depth = 0
        for (let j=i;j<i+18;j+=6) {
          const x=t[j], y=t[j+1], z=t[j+2]
          points.push([120+203*(.94*x-.34*z), 12+203*(2-y)])
          depth += .34*x+.94*z
        }
        if (points.every(p=>p[1]>200)) continue
        faces.push({depth,points,color:'rgb('+t[i+3]+','+t[i+4]+','+t[i+5]+')'})
      }
    }
    const canvas=document.createElement('canvas')
    canvas.width=240
    canvas.height=200
    const ctx=canvas.getContext('2d')
    if (!ctx) return
    for (const f of faces.sort((a,b)=>a.depth-b.depth)) {
      ctx.fillStyle=ctx.strokeStyle=f.color
      ctx.beginPath()
      ctx.moveTo(...f.points[0])
      ctx.lineTo(...f.points[1])
      ctx.lineTo(...f.points[2])
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
    const image=document.createElementNS('http://www.w3.org/2000/svg','image')
    image.setAttribute('width','60')
    image.setAttribute('height','50')
    image.setAttribute('href',canvas.toDataURL())
    icon.replaceChildren(image)
  })
}
