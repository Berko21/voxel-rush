import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createClient } from './client.mjs'

const { get } = await createClient()
const { decodeGLB } = get('engine/glb')
const bytes = readFileSync('public/models/ash.glb')
const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)
const mesh = decodeGLB(data)
const amber = mesh(0xff8326)
assert.equal(mesh(0xff8326), amber)
assert.notDeepEqual(mesh(0x38eaff).triangles, amber.triangles)
assert.equal(amber.triangles.length % 18, 0)
assert(amber.triangles.length > 0 && amber.triangles.length < 18 * 10000)
assert(amber.triangles.every(Number.isFinite))
assert.throws(() => decodeGLB(data.slice(0, -8)))
assert.throws(() => decodeGLB(new ArrayBuffer(64)))
console.log('GLB, palette, cache and invalid input OK', amber.triangles.length / 18, 'triangles')

// Check async delivery, failure recovery and switching away from the rifle.
const { viewModel } = get('assets/viewmodel')
const { weapons } = get('assets/models')
assert.equal(viewModel(0, 0), weapons[0][0])
let valid = false
let frost
const client = await createClient({
  console: { warn() {} },
  fetch: async (url) => {
    if (url === '/models/hero.glb') {
      const file = readFileSync('public/models/hero.glb')
      return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset,file.byteOffset+file.length) }
    }
    if (url === '/models/frost.glb') return { ok: !!frost, arrayBuffer: async () => frost }
    assert.equal(url, '/models/ash.glb')
    return { ok: true, arrayBuffer: async () => valid ? data : data.slice(0, 12) }
  },
  window: { addEventListener() {} },
})
const models = client.get('assets/viewmodel')
const original = client.get('assets/models').weapons
assert.equal(await models.loadViewModel(), false)
assert.equal(models.viewModel(0, 0), original[0][0])
valid = true
assert.equal(await models.loadViewModel(), true)
assert.equal(await models.loadViewModel(1), false)
assert.equal(models.viewModel(1, 0), original[0][1])
assert.equal(models.viewModel(0, 0).triangles.length, amber.triangles.length)
const m4 = readFileSync('public/models/frost.glb')
frost = m4.buffer.slice(m4.byteOffset, m4.byteOffset + m4.length)
assert.equal(await models.loadViewModel(1), true)
const frostMesh = models.viewModel(1, 0)
assert.notDeepEqual(frostMesh.triangles, amber.triangles)
assert.notDeepEqual(frostMesh.triangles, models.viewModel(1, 1).triangles)
assert(frostMesh.triangles.length < 18 * 10000 && frostMesh.triangles.every(Number.isFinite))
for (let i = 0; i < 4; i++) {
  assert.equal(models.viewModel(0, i).triangles.length, amber.triangles.length)
  assert.equal(models.viewModel(1, i).triangles.length, frostMesh.triangles.length)
  for (let slot = 2; slot < 4; slot++) assert.equal(models.viewModel(slot, i), original[i][slot])
}

// Render the actual weapon at rest, including face culling. Keep the reticle clear.
let pixels
const ctx = {
  createImageData(width, height) {
    return { data: new Uint8ClampedArray(width * height * 4) }
  },
  putImageData(img) { pixels = new Uint32Array(img.data.buffer) },
}
client.document.createElement = () => ({ style: {}, getContext: (name) => name === '2d' ? ctx : null })
const root = { clientWidth: 640, clientHeight: 360, style: {}, replaceChildren() {}, append() {} }
const render = client.get('engine/graphics').renderer(root)
render.begin(0, 0, 0, 0, 0)
assert(render.draw.inView(0, 0, 5, 1.75))
assert(render.draw.inView(0, 0, -1, 1.75))
assert(!render.draw.inView(0, 0, -5, 1.75))
assert(!render.draw.inView(30, 0, 5, 1.75))
render.begin(0, 0, 0, Math.PI / 2, 0)
assert(render.draw.inView(5, 0, 0, 1.75))
for (const slot of [0, 1]) {
  for (const kick of [0, 1]) {
    render.begin(0, 0, 0, 0, 0)
    render.weapon()
    render.draw(models.viewModel(slot, 0), .251, -.237, .66 - kick * .065, -.16, 1, true, .08 + kick * .043)
    render.end()
    assert.equal(pixels[180 * 640 + 320], 0)
    const filled = pixels.filter(Boolean).length / pixels.length
    assert(filled > .04 && filled < .25)
  }
}
console.log('Fallback, weapon slots, four skins, CPU rendering and clear reticle OK')

const { loadHero, drawHero } = client.get('assets/hero')
assert(await loadHero())
for (const down of [false,true]) {
  const calls = []
  drawHero((...args)=>calls.push(args),0,0,0,4,0,down)
  assert(calls.length >= (down ? 18 : 19))
  assert(calls.every(([m])=>m.triangles.every(Number.isFinite)))
}
const layers = models.viewModel(0,0).reload
assert.equal(layers.rig.bindings.reduce((n,[k])=>n+layers[k].triangles.length,0),amber.triangles.length)
const frostParts=frostMesh.reload
assert.equal(frostParts.rig.bindings.reduce((n,[k])=>n+frostParts[k].triangles.length,0),frostMesh.triangles.length)
assert(frostParts.Mag && frostParts.Bolt && frostParts.ThumbTip && frostParts.RearCuff)
const { reloadAK } = client.get('assets/shooting')
for (const t of [0,.27,.49,.72,1]) {
  const calls = []
  render.begin(0,0,0,0,0)
  render.weapon()
  reloadAK((...args)=>{ calls.push(args); render.draw(...args) },layers,t,.251,-.237,.66,-.16,.08)
  render.end()
  assert.equal(calls.length,layers.rig.bindings.length)
  assert(calls.every(([,x,y,z])=>[x,y,z].every(Number.isFinite)))
  assert(pixels.some(Boolean))
  if (t === .49) assert(calls.find(a=>a[0]===layers.Mag)[2] < -.54)
  if (t === 0 || t === 1) assert(calls.every(([,x,y,z])=>Math.hypot(x-.251,y+.237,z-.66)<1e-6))
}
console.log('Hero, rescue pose and AK reload phases OK')

const { point, solveChain, sub } = client.get('engine/rig')
const { akPose } = client.get('assets/shooting')
const { heroPose, locomotion } = client.get('assets/operator')
const { decodeRig } = client.get('engine/glb')
const file = readFileSync('public/models/hero.glb')
const operator = decodeRig(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),
  name=>name.split('.')[1],['Root','Body','HandL','HandR','Front','Load'])
const {rig} = operator(0xff8326)
const close = (a,b)=>assert(Math.hypot(...sub(a,b))<1e-5)
for (const target of [[1,1,0],[3,0,0],[0,0,0],[-2,0,0]]) {
  const a=[0,0,0], b=[1,0,0], c=[2,0,0]
  const [arm,forearm,end]=solveChain(a,b,c,a,target,[0,-1,0])
  close(point(arm,b),point(forearm,b))
  close(point(forearm,c),end)
  if (Math.hypot(...target)<=2) close(end,target)
}
for (let i=0;i<=40;i++) {
  const t=i/40
  const m=heroPose(rig,{time:t,phase:t*12,forward:1,speed:6,reload:t,air:t,fall:t})
  for (const matrix of Object.values(m)) assert(matrix.every(Number.isFinite))
  for (const k of ['L','R']) {
    const elbow='Elbow'+k,hand='Hand'+k
    close(point(m['Arm'+k],rig.pivots[elbow]),point(m[elbow],rig.pivots[elbow]))
    close(point(m[elbow],rig.pivots[hand]),point(m[hand],rig.pivots[hand]))
  }
  const fp=akPose(layers.rig,t)
  const {Thumb,ThumbTip}=layers.rig.pivots
  close(point(fp.Palm,Thumb),point(fp.Thumb,Thumb))
  close(point(fp.Thumb,ThumbTip),point(fp.ThumbTip,ThumbTip))
  if (i===7) assert.notDeepEqual(fp.Thumb,fp.ThumbTip)
  if (i===0 || i===40) assert.deepEqual(fp.Thumb,fp.ThumbTip)
  close(point(fp.Sleeve,layers.rig.pivots.Palm),point(fp.Palm,layers.rig.pivots.Palm))
}
const owner={}
locomotion(owner,0,0,0,0,0,0,false)
const moving=locomotion(owner,0,.1,0,0,.5,0,false)
assert(moving.speed>0)
assert.equal(locomotion(owner,1,.1,0,0,.5,0,false).speed,0)
const phase=moving.phase
assert.equal(locomotion(owner,0,.1,0,0,.5,0,false).phase,phase)
assert.equal(locomotion(owner,0,0,0,0,0,0,false).phase,0)
console.log('Rigid chain continuity, clamp, wrist, layered poses and independent clocks OK')
const local=client.game
Object.assign(local,{p:{hp:100,x:0,y:0,z:0,yaw:0,pitch:0},slot:0,mode:'play',kick:0,
  throwWait:0,reloading:0,weaponDelay:0,elapsed:0,bob:0})
const {drawGun,shotPulse}=client.get('assets/shooting')
const {handling,inspect}=client.get('assets/handling')
const drawFrame=()=>{
  render.begin(0,0,0,0,0)
  render.weapon()
  const motion=handling()
  drawGun(render.draw,models.viewModel(motion.visible,0),0,null,motion)
  render.end()
  return motion
}
assert(inspect())
local.elapsed=.6
assert.equal(drawFrame().look,1)
local.trigger=true
assert.equal(drawFrame().look,0)
local.trigger=false
local.p.x=.3
local.p.yaw=.1
local.elapsed+=.05
assert(drawFrame().yaw<0)
assert.equal(pixels[180*640+320],0)
for (const t of [.62,.58,.49,.3,.06]) {
  local.throwWait=t
  assert(drawFrame().throwing)
  assert(pixels.some(Boolean))
  assert(!inspect())
}
local.kick=1
assert(!drawFrame().throwing)
local.kick=0
assert(!drawFrame().throwing)
local.throwWait=0
for (let i=0;i<8;i++) {
  local.elapsed+=.124
  shotPulse()
}
assert(local.barrelHeat>=4)
local.slot=1
local.weaponDelay=.18
assert.equal(drawFrame().visible,0)
local.weaponDelay=.05
assert.equal(drawFrame().visible,1)
assert(!inspect())
console.log('Inspection, interruption, motion, throw, heat and switching OK')

// Frost: same operator rig and inputs, separate prop geometry, motion and visual heat.
local.weaponDelay=0
local.elapsed+=.3
assert(inspect())
local.elapsed+=.65
assert.equal(drawFrame().look,1)
local.reloading=.6
assert.equal(drawFrame().look,0)
const {reloadRifle}=client.get('assets/shooting')
for (const t of [0,.15,.36,.48,.72,.9,1]) {
  const calls=[]
  render.begin(0,0,0,0,0);render.weapon()
  reloadRifle((...args)=>{ calls.push(args); render.draw(...args) },frostParts,t,.251,-.237,.66,-.16,.08,0,true)
  render.end()
  assert.equal(calls.length,frostParts.rig.bindings.length)
  assert(calls.every(a=>a[9].every(Number.isFinite)))
  const m=k=>calls.find(a=>a[0]===frostParts[k])[9]
  const p=frostParts.rig.pivots
  close(point(m('Sleeve'),p.Palm),point(m('Palm'),p.Palm))
  close(point(m('Palm'),p.Thumb),point(m('Thumb'),p.Thumb))
  close(point(m('Thumb'),p.ThumbTip),point(m('ThumbTip'),p.ThumbTip))
  if(t===0 || t===1) assert(calls.every(([,x,y,z])=>Math.hypot(x-.251,y+.237,z-.66)<1e-6))
  if(t===.48) assert(m('Mag')[10]<m('Receiver')[10]-.45)
  assert(pixels.some(Boolean))
}
local.reloading=local.kick=local.throwWait=0
drawFrame()
local.throwWait=.64
assert(drawFrame().throwing)
local.kick=.7
assert(!drawFrame().throwing)
local.kick=0
assert(!drawFrame().throwing)
local.throwWait=0
const akHeat=local.barrelHeat
for (let i=0;i<6;i++) {local.elapsed+=.09;shotPulse()}
assert(local.frostHeat>=4)
assert.equal(local.barrelHeat,akHeat)
assert.equal(pixels[180*640+320],0)
console.log('M4 silhouette, articulated cassette, wrist/thumb continuity, inspect, throw and independent heat OK')
