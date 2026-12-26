import assert from 'node:assert/strict'
import { createClient } from './client.mjs'
const {game,get,document} = await createClient()
game.render = {canvas:{},resize(){}}
document.getElementById('nick').value='Events'
const {start}=get('engine/session')
const {wave,cycle}=get('enemies/waves')
const {events,rollEvent,meteorRadius}=get('balance/events')
const {eventTick}=get('enemies/events')
const {encounter}=get('engine/encounter')
const {stats}=get('balance/enemies')
const {collect}=get('player/pickups')
const {kill}=get('engine/damage')
const {fire}=get('weapons/guns')
const {guns}=get('balance/weapons')
const {localMotion}=get('player/motion')
const {jump}=get('player/input')
function enter(name) {
  start()
  game.enemies=[]
  const i=Object.keys(events).indexOf(name)
  const rolls=name==='council'?[.015]:[.1,(i+.5)/13]
  wave(name==='council'?40:41,()=>rolls.shift()??.1)
  assert.equal(game.event,name)
  assert.ok(encounter())
  assert.ok(document.getElementById('dialogue').innerHTML.includes(events[name][0]))
  game.intro=0
}
const counts = {}
for(let i=0;i<10000;i++){
  const key=rollEvent(40,'',()=>i/10000)
  counts[key]=(counts[key]||0)+1
}
assert.deepEqual(counts,{echo:100,council:100,'':9800})
for(let n=3;n<=41;n++){
  const outcomes = new Set()
  for(let i=0;i<130;i++){
    const values=[0,i/130]
    outcomes.add(rollEvent(n,'',()=>values.shift()))
  }
  assert.equal(outcomes.has('horde'), n===41)
  if(n%10) assert.equal(outcomes.size,n===41?13:12)
}
enter('council')
assert.deepEqual(Array.from(game.enemies,e=>e.type),[3,4,5,6])
for(const e of game.enemies) assert.equal(e.hp,Math.round(stats(e.type,40).hp*.4))
enter('horde')
game.enemies=[]
game.waiting=[]
game.spawnIn=0
cycle(.01)
assert.equal(game.enemies.length,1)
game.eventTime=59.98
cycle(.01)
assert.equal(game.mode,'play')
cycle(.01)
assert.equal(game.mode,'upgrade')
assert.equal(game.enemies.length,0)
enter('meteor')
eventTick(.5)
assert.equal(game.meteors.length,4)
for (const m of game.meteors) {
  assert.ok(Math.hypot(m.x-game.p.x,m.z-game.p.z)<=14.01)
  assert.ok(!get('maps/city').blocked(m.x,m.z))
}
const m={x:game.p.x,z:game.p.z,left:1.6}
game.meteors=[m]
const calls=[]
get('assets/events').drawMeteor((...args)=>calls.push(args),m)
assert.equal(calls[0][5],meteorRadius)
const [a,b]=game.enemies
for(const [e,d] of [[a,2.95],[b,3.05]]) Object.assign(e,{x:m.x,z:m.z+d,hp:9999})
eventTick(1.6)
assert.ok(a.hp<9999 && b.hp===9999 && game.p.hp===70)
calls.length=0
get('assets/events').drawMeteor((...args)=>calls.push(args),m)
assert.equal(calls[1][5],meteorRadius)
game.p.immune=0
game.nextEvent=99
const hp=a.hp
eventTick(.49)
assert.equal(game.p.hp,70)
eventTick(.01)
assert.equal(game.p.hp,65)
assert.equal(a.hp,hp-24)
assert.equal(b.hp,9999)
assert.ok(get('upgrades/elements').statusFlags(a)&1)
for(let i=0;i<6;i++) eventTick(.5)
assert.equal(game.meteors.length,0)
assert.equal(a.hp,hp-168)
enter('bounty')
assert.equal(game.enemies[0].hp,5*stats(2,41).hp)
enter('gravity')
jump()
let peak=0
for(let i=0;i<300;i++){localMotion(.01);peak=Math.max(peak,game.p.y)}
assert.ok(peak>3.2 && peak<3.4)
enter('overdrive')
const before=game.ammo[game.slot][0]
fire()
assert.equal(game.ammo[game.slot][0],before)
assert.equal(game.cool,guns[game.slot].delay/2)
enter('vampire')
game.p.hp=50
assert.equal(collect({...game.p,k:0,home:0},.01),true)
kill(game.enemies[0],false)
assert.equal(game.p.hp,55)
enter('tiny')
assert.equal(game.enemies[0].hp,Math.ceil(stats(0,41).hp*.6))
Object.assign(game.enemies[0],{x:0,z:1,y:0})
const shot=y=>({x:0,y,z:.8,vx:0,vy:0,vz:20,damage:1,age:0})
assert.equal(get('weapons/projectiles').updateBullet(shot(1.4),.01),true)
assert.equal(get('weapons/projectiles').updateBullet(shot(.55),.01),false)
enter('supply')
const crates=game.loot.filter(o=>o.k===3)
assert.equal(crates.length,3)
const crate=crates[0]
Object.assign(game.p,{x:crate.x,z:crate.z,armor:0})
assert.equal(collect(crate,.01),true)
crate.fall=0
assert.equal(collect(crate,.01),false)
assert.equal(game.p.armor,35)
enter('anomaly')
const previous=game.enemies.map(e=>e.x)
eventTick(9.9)
assert.equal(game.enemies[0].x,previous[0])
eventTick(.11)
game.enemies.forEach((e,i)=>assert.ok(previous.includes(e.x)&&previous[i]!==e.x))
console.log('Event pool, two 1% boss outcomes, wave 41 boundary, survival, meteor radius and combat rules OK')
