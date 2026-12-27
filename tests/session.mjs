import { strict as assert } from 'node:assert'
import { createClient } from './client.mjs'
const { game, document, get } = await createClient()
const element = (id) => document.getElementById(id)
const noop = () => {}
let draws = 0, resizes = 0
game.render = {
  canvas: {},
  resize: () => resizes++,
  begin: noop,
  end: noop,
  weapon: noop,
  background: (fn) => fn(game.render.draw),
  draw(model, ...args) {
    draws++
    assert(model.length > 0)
    for (const value of args) if (typeof value === 'number') assert(Number.isFinite(value))
  },
}
const { quality } = get('engine/quality')
assert.equal(quality.level, 'high')
element('graphics').onclick()
element('quality-medium').onclick()
assert.equal(quality.level, 'medium')
assert.equal(quality.scale, 0.8)
element('qualityDone').onclick()
element('nick').value = 'Test'
element('start').onclick()
assert.equal(game.stage, 1)
assert.equal(game.mode, 'play')
assert.equal(game.loot.length, 4)
get('engine/loop').frame(Math.floor(game.last) + 16)
assert(draws > 0)
assert.match(element('stats').innerHTML, /Волна 1/)
for (let i = 0; i < 25; i++) get('engine/loop').frame(game.last + 20)
assert.equal(element('network').textContent, '50 FPS')
element('pause').onclick()
const before = resizes
element('quality-low').onclick()
assert.equal(quality.scale, 0.6)
assert.equal(resizes, before + 1)
assert.equal(game.mode, 'paused')
element('resume').onclick()
assert.equal(game.mode, 'play')
get('engine/loop').frame(game.last + 20)
assert.equal(element('network').textContent, '… FPS')
const { performanceLabel } = get('ui/hud')
assert.equal(performanceLabel(60, { direct: true, rtt: 36.8 }), '60 FPS · P2P · 37 мс')
assert.equal(performanceLabel(30, { direct: false }), '30 FPS · Сервер · … мс')
const { drawHud } = get('ui/hud')
game.event = 'fog'
game.rest = 0
drawHud(20, 0)
assert.equal(element('radar').hidden, true)
game.friend = { ...game.hero, nick: 'Duo' }
drawHud(20, 0)
assert.equal(element('radar').hidden, true)
assert.equal(element('partner').hidden, false)
game.rest = 5
drawHud(20, 0)
assert.equal(element('radar').hidden, false)
game.rest = 0
game.event = ''
game.friend = null
drawHud(20, 0)
assert.equal(element('radar').hidden, false)
const active = game.p
const ammo = game.ammo
game.friend = { ...active }
game.gear = { ammo: [[3, 5]], slot: 1 }
const { asPartner } = get('multiplayer/team')
assert.throws(
  () =>
    asPartner(() => {
      assert.equal(game.p, game.friend)
      game.slot = 2
      throw new Error('cancel')
    }),
  /cancel/,
)
assert.equal(game.p, active)
assert.equal(game.slot, 0)
assert.equal(game.gear.slot, 2)
assert.equal(game.ammo, ammo)
console.log('Solo, HUD, scene, pause, resume and partner inventory restoration OK')

const { wave } = get('enemies/waves')
const { rollEvent, applyEvent } = get('balance/events')
const { loadNPC } = get('assets/npcs')
const { readFileSync } = await import('node:fs')
const { encounter } = get('engine/encounter')
const { spawnPoint, field } = get('enemies/navigation')
const { plan } = get('balance/enemies')
assert.equal(plan(1).length,7)
assert.equal(plan(6).length,14)
assert.equal(rollEvent(10,'moon',()=>.00999),'echo')
assert.equal(rollEvent(10,'',()=>.01),'council')
assert.equal(rollEvent(3,'moon',()=>0),'')
for(const [i,name] of ['moon','elite','gold','fog'].entries()) {
  const rolls=[.2,(i+.1)/15.5]
  assert.equal(rollEvent(3,'',()=>rolls.shift()),name)
}
const elite={hp:100,power:10}
applyEvent(elite,'elite',1)
assert.equal(elite.hp,175)
const origin={x:0,z:0,hp:100,yaw:0}, other={...origin,x:12}
field(origin)
let seed=29
const random=()=> (seed=seed*16807%2147483647)/2147483647
const quadrants = new Set()
for(let i=0;i<80;i++) {
  const {x,z}=spawnPoint(origin,[],i%7,random,i*2.399963,[origin,other])
  const d=Math.hypot(x,z)
  assert.ok(d>=18 && d<=28 && Math.hypot(x-other.x,z)>=18)
  quadrants.add(Math.sign(x)+','+Math.sign(z))
}
assert.equal(quadrants.size,4)
game.friend = null
game.p = game.hero
game.render.draw = (model,...args) => {
  const points = model.triangles || model
  assert.ok(points.length && points.every(Number.isFinite))
  assert.ok(args.every(x => typeof x !== 'number' || Number.isFinite(x)))
}
for(let t=3;t<=6;t++) {
  assert(await loadNPC(t,async url=>{
    const b=readFileSync('public'+url)
    return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  }))
  game.enemies=[]
  game.eventHistory = {} // Each portrait pair is tested in a fresh rotation.
  wave(10*(t-2),()=>0)
  assert.equal(game.enemies.length,2)
  assert.equal(game.enemies[1].type,t)
  assert.ok(encounter())
  assert.match(element('dialogue').innerHTML,/А ты кто/)
  const elapsed=game.elapsed
  game.intro=2
  get('engine/loop').tick(.01)
  assert.equal(game.elapsed,elapsed)
  encounter()
  assert.match(element('dialogue').innerHTML,/1%/)
  const meshes=[]
  for(const actor of game.enemies) {
    const calls=[]
    get('engine/scene').drawActor(m=>calls.push(m),actor,0)
    meshes.push(calls.includes(get('assets/models').champions[t-3]))
  }
  assert.deepEqual(meshes,[false,true])
}
console.log('Distant spawns, event rolls, all four GLB and legacy boss pairs and dialogue OK')

const { flames } = get('assets/fire')
const meshes = []
const sample = mesh => meshes.push(mesh)
const zone = {x:game.p.x, z:game.p.z}
get('engine/quality').setQuality('high')
for (const t of [0, .5, 1.5]) {
  game.elapsed = t
  flames(sample, zone, 2.5)
}
assert.notEqual(meshes[0], meshes[1])
assert.equal(meshes[0], meshes[2])
get('engine/quality').setQuality('low')
flames(sample, zone, 2.5)
assert.ok(meshes[3].length < meshes[0].length)
flames(sample, {...zone,y:0,id:1}, 1, true)
assert.ok(meshes.every(m => m.every(Number.isFinite)))
flames(sample, {...zone,x:zone.x+50}, 2.5)
assert.equal(meshes.length, 5)
console.log('Animated flame loop, mesh reuse, quality and culling OK')

const { drawElements } = get('assets/elements')
const target = {x:0,y:0,z:3,type:0,id:7}
const poses = (flags, distance = 4, actor = target) => {
  const calls = []
  drawElements((...args) => calls.push(args),actor,flags,1,distance)
  return calls
}
for (const flag of [2,4,8]) {
  let length = 0
  for (const level of ['low','medium','high']) {
    get('engine/quality').setQuality(level)
    const [[mesh]] = poses(flag)
    assert.ok(mesh.length > length && mesh.every(Number.isFinite))
    length = mesh.length
    assert.equal(poses(flag)[0][0], mesh)
    game.elapsed += .21
    assert.notEqual(poses(flag)[0][0], mesh)
  }
}
assert.equal(poses(15).length,3)
assert.equal(poses(1).length,0)
assert.equal(poses(14,32).length,0)
assert.equal(poses(14,5,{...target,type:1,y:2})[0][8],.45)
assert.ok(poses(14,21)[0][0].length < poses(14)[0][0].length)
console.log('Ice, shock and poison animation, stacking, quality, drone scale and cache OK')

const {shotPulse,drawGun,tracer,chip} = get('assets/shooting')
const {confirmHit} = get('engine/feedback')
game.hit = 0
for (const kind of [0,1,2,0]) confirmHit(kind)
assert.equal(game.hitKind,2)
game.hit = 0
confirmHit(0)
assert.equal(game.hitKind,0)
game.shells = []
game.kick = 1
game.bob = 0
const record = []
const collectDraw = (...args) => record.push(args)
for (game.slot=0; game.slot<4; game.slot++) {
  shotPulse()
  drawGun(collectDraw,{},0)
}
assert.equal(game.shells.length,4)
for (let i=0;i<10;i++) shotPulse()
assert.equal(game.shells.length,5)
game.elapsed += .4
game.kick = game.slot = 0
const shotCount = record.length
drawGun(collectDraw,{},0)
assert.equal(record.length,shotCount+1)
tracer(collectDraw,{x:game.p.x,y:1,z:game.p.z+6,vx:0,vy:2,vz:60})
chip(collectDraw,{x:1,y:1,z:2,vx:0,vy:4,vz:1,life:.2})
assert.equal(record.length,shotCount+3)
for (const [mesh,...args] of record) {
  if (mesh.length) assert.ok(mesh.every(Number.isFinite))
  assert.ok(args.every(n => typeof n === 'boolean' || Number.isFinite(n)))
}
console.log('Local shot pulses, capped shell ejection, tracer, spark and kill marker priority OK')

const { explosion, resetImpacts, grenadeRadius, packImpacts } = get('engine/impacts')
const { drawImpacts } = get('assets/impacts')
const renderImpacts = () => {
  const calls = []
  drawImpacts((...args) => calls.push(args),get('engine/scene').drawActor)
  assert.ok(calls.every(([m,...args]) => m.every(Number.isFinite) &&
    args.every(n => typeof n === 'boolean' || Number.isFinite(n))))
  return calls
}
resetImpacts()
game.elapsed = 1
const at = {x:game.p.x+5,y:1,z:game.p.z}
explosion(at,grenadeRadius,true)
game.elapsed += .21
assert.ok(renderImpacts().some(c => Math.abs(c[5]-grenadeRadius)<.001))
assert.equal(packImpacts(),undefined)
game.elapsed += .7
assert.equal(renderImpacts().length,0)
for (let i=0;i<25;i++) explosion(at,3)
assert.equal(game.impacts.length,16)
assert.equal(packImpacts().length,8)
resetImpacts()
explosion(at,grenadeRadius,true)
for (let i=0;i<32;i++) get('engine/impacts').fall({...at,type:0},game.p)
assert.equal(packImpacts()[0][1],4)
assert.equal(packImpacts().length,8)
resetImpacts()
console.log('Grenade radius, transient geometry, network window and chain reaction limits OK')

// A second finger may never produce click while the joystick is held.
{
  const handlers = {}
  const mobile = await createClient({ addEventListener(name, fn) { handlers[name] = fn } })
  const state = mobile.game
  const stick = mobile.document.getElementById('stick')
  const button = mobile.document.getElementById('toss')
  stick.closest = selector => selector === '#stick'
  stick.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 })
  button.closest = selector => selector === 'button'
  Object.assign(state, { mode: 'play', intro: 0, throwWait: 0, bombs: [],
    p: { hp: 100, grenades: 3, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, damage: 1 } })
  const walk = { pointerId: 1, pointerType: 'touch', button: 0, target: stick, clientX: 50, clientY: 0 }
  const tap = { ...walk, pointerId: 2, isPrimary: false, target: button, preventDefault: noop }
  handlers.pointerdown(walk)
  assert.equal(state.az, 1)
  function pressGrenade() {
    button.onpointerdown?.(tap)
    handlers.pointerdown(tap)
    handlers.pointerup(tap)
    assert.equal(state.walkId, 1)
    assert.equal(state.az, 1)
  }
  pressGrenade()
  assert.equal(state.bombs.length, 1)
  assert.equal(state.p.grenades, 2)
  pressGrenade()
  assert.equal(state.bombs.length, 1)
  state.throwWait = 0
  button.onclick?.({ detail: 1 })
  assert.equal(state.bombs.length, 1)
  state.room = { side: 'guest', actions: { grenade: 0 }, link: { wake: noop } }
  pressGrenade()
  assert.equal(state.room.actions.grenade, 1)
  handlers.pointerup(walk)
  assert.equal(state.az, 0)
  console.log('Grenade while holding joystick, cooldown, delayed click and guest input OK')
}
