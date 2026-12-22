import {strict as assert} from 'node:assert'
import {plan,stats,supply,rarity} from '../public/arena.js?v=night02'
import {houses,blocked} from '../public/city.js?v=night02'
import * as meshes from '../public/world.js?v=night02'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {runInNewContext} from 'node:vm'
for(const v of Object.values(meshes).flat(2))if(v instanceof Float32Array)assert(v.length%24===0&&v.every(Number.isFinite))
for(const [wave,hp] of [[10,3600],[20,4725],[30,6150],[40,7200]]){
 assert.deepEqual(plan(wave),[wave/10+2])
 assert.equal(stats(plan(wave)[0],wave).hp,hp)
}
for(const [wave,bosses] of [[50,[4]],[60,[5,3]],[70,[3,4]],[80,[4,5,3]]])assert.deepEqual(plan(wave).filter(t=>t>=3),bosses)
assert(stats(4,20).speed>5.21)
for(const w of [1,5,10,15,20,25,30,40,55]){
 const count=[0,0,0,0]
 for(let i=0;i<1000;i++)count[rarity(w,i/1000)]++
 assert.deepEqual(count,w%5?[550,290,135,25]:w%10?[230,420,280,70]:[100,380,380,140])
}
let loot=[]
supply(loot,houses,1)
assert.equal(new Set(loot.map(o=>o.home)).size,4)
loot.pop()
supply(loot,houses,2);supply(loot,houses,3);assert.equal(loot.length,3)
supply(loot,houses,4);assert.equal(loot.length,4)
for(let w=5;w<100;w++){
 if(w%2===1)loot.pop()
 supply(loot,houses,w);assert(loot.length<=4)
 for(const o of loot){
  const h=houses.find(h=>o.home===h.id)
  assert(h&&!blocked(o.x,o.z,.5)&&Math.abs(o.x-h.x)<h.w&&Math.abs(o.z-h.z)<h.d)
 }
}
console.log('Models, boss schedule, HP, reward odds and medkit distribution OK')
// Test the production combat loop with inert UI, without a browser or network.
const bindings={},file=readFileSync('public/rush.js','utf8')
for(const [,items,path] of file.matchAll(/import \{(.+)\} from '(.+)'/g)){
 const module=await import(new URL(path,pathToFileURL(resolve('public/rush.js'))))
 for(const key of items.split(','))bindings[key]=module[key]
}
const noop=()=>{},el={style:{},firstChild:{style:{}},append:noop,addEventListener:noop,classList:{toggle:noop,add:noop},getContext:noop}
const context={...bindings,assert,document:{getElementById:()=>el,createElement:()=>el,querySelectorAll:()=>[],addEventListener:noop},matchMedia:()=>({matches:false}),location:{search:''},URLSearchParams,requestAnimationFrame:noop,addEventListener:noop,console,performance}
runInNewContext(file.replace(/^import .+$/gm,'')+`
sound=false
function setup(t,z){
 mode='play';stage=t>2?(t-2)*10:3
 hero=p={hp:100,max:100,immune:0,armor:0,x:0,z:0,y:0,yaw:0,speed:5.7,vy:0,kx:0,kz:0,sync:0,vamp:0,damage:1,rate:1,velocity:1,grenades:2}
 elapsed=points=kills=bob=hit=info=kick=hurt=shake=throwWait=siren=cool=reloading=weaponDelay=0
 bullets=[];loot=[];particles=[];rings=[];bombs=[];stains=[];slot=0;ammo=guns.map(g=>[g.mag,100]);waiting=[];rest=0
 const e={x:0,z,y:0,type:t,...stats(t,stage),wait:0,time:0,state:'walk',aim:0,swing:0,cycle:0,blink:0,phase:0}
 enemies=[e];field(p);return e
}
const run=n=>{for(let i=0;i<n;i++)tick(.01)}
let e=setup(2,9);run(80);assert.equal(e.state,'aim');assert.equal(bullets.length,0)
p.x=2;run(100);assert.equal(p.hp,100)
e=setup(2,9);run(180);assert(p.hp<100)
e=setup(3,9);run(1);assert.equal(e.state,'dashWarn');run(84);assert.equal(e.state,'dash')
run(55);assert.equal(e.state,'lift');run(130);assert(bullets.some(b=>b.stone))
const before=p.hp;run(60);assert(p.hp<before)
e=setup(4,3.2);run(1);assert.equal(e.state,'swing');assert(e.time>=.4&&e.time<.8)
run(20);keys.add('KeyS');run(31);keys.clear();assert.equal(p.hp,100)
e=setup(4,3.2);run(55);assert(p.hp<100)
e=setup(4,7);e.water=0;run(60);assert.equal(e.state,'jetWarn');run(40);assert(bullets.some(b=>b.water))
e=setup(6,9);run(60);assert(e.y>2);run(61);assert(p.hp<100&&p.sync===1&&Math.hypot(p.kx,p.kz)>0)
e=setup(6,9);run(4);p.x=4;run(119);assert.equal(p.hp,100);assert.equal(p.sync,0)
e=setup(6,9);run(4);p.immune=4;run(119);assert.equal(p.hp,100);assert.equal(p.sync,0)
const kit={x:0,z:0,k:0,home:0}
assert(collect(kit,500));p.hp=60;assert(!collect(kit,.01));assert.equal(p.hp,82)
const drop={x:20,z:0,k:1,life:30}
assert(collect(drop,29.5));assert(!collect(drop,.51))
for(let t=3;t<=6;t++){
 e=setup(t,9);p.hp=10000;p.max=10000;run(1500)
 assert([p.hp,p.z,p.x,e.x,e.z,e.y].every(Number.isFinite))
}
e=setup(0,2);e.x=2;elapsed=1;e.history=[{x:0,z:2,y:0,t:.91},{x:2,z:2,y:0,t:1}]
const prior=e.hp
const shot=()=>({x:0,y:1,z:1.4,age:0,vx:0,vy:0,vz:50,damage:10})
assert.equal(updateBullet(shot(),.02),true)
assert.equal(e.hp,prior)
assert.equal(updateBullet({...shot(),delay:.1},.02),false)
assert.equal(e.hp,prior-10)
console.log('Compensated shot and uncompensated miss OK')
console.log('Shooter delay, dodge, charge, throw, sweep, water, jump, knockback, pickups and long combat OK')
`,context)

// Separate browser-like contexts connected only via serialized messages.
function client(side){
 return runInNewContext(file.replace(/^import .+$/gm,'')+`
 sound=false;mode='play';stage=1;total=0
 hero=p={hp:76,max:100,immune:0,armor:0,x:0,z:0,y:0,yaw:0,pitch:0,speed:5.7,vy:0,kx:0,kz:0,sync:0,vamp:0,damage:1,rate:1,velocity:1,grenades:2}
 friend={...p,x:1.4,hp:85}
 elapsed=points=kills=bob=hit=info=kick=hurt=shake=throwWait=siren=cool=reloading=weaponDelay=0
 bullets=[];loot=[];particles=[];rings=[];bombs=[];stains=[];enemies=[];slot=0;ammo=guns.map(g=>[g.mag,100]);waiting=[];rest=0
 gear={ammo:guns.map(g=>[g.mag,100]),slot:0,throwWait:0,reloading:0,cool:0,weaponDelay:0,kick:0}
 room={side,active:true,ack:{shot:0,reload:0,grenade:0},actions:{shot:0,reload:0,grenade:0,slot:0},peer:{nick:'Duo',skin:0},link:{wake(){}}}
 render={canvas:{}}
 ;({
  deal(w){
   stage=w;rest=5;upgrade()
   assert.equal(room.deal.host.length,3);assert.equal(room.deal.guest.length,3)
   assert.notEqual(room.deal.host,room.deal.guest)
   room.deal.host[0]={id:0,tier:0,n:12}
   room.deal.guest[1]={id:3,tier:0,n:10}
  },
  frame(){return JSON.parse(JSON.stringify(packet(room)))},
  receive(s){guest()?readState(room,s):readInput(room,s)},
  choose(i){pick(guest()?room.deal.guest:room.deal.host,i)},
  inspect(){return {mode,stage,p,friend,rest}},
  simulate(dt){tick(dt)}
 })
 `,{...context,side})
}
const host=client('host'),guest=client('guest')
let previous
for(const w of [1,3,5,10]){
 host.deal(w)
 guest.receive(host.frame())
 assert.equal(guest.inspect().mode,'upgrade')
 if(previous)host.receive(previous)
 if(w<5)host.choose(0)
 assert.equal(host.inspect().mode,'upgrade')
 guest.choose(1);guest.choose(0)
 previous=guest.frame()
 assert.equal(previous.pick.index,1)
 // Drop the first transmission, then resend the choice.
 host.receive(guest.frame())
 if(w>=5){
  assert.equal(host.inspect().mode,'upgrade')
  host.receive(guest.frame());host.choose(0)
 }
 host.receive(previous)
 assert.equal(host.inspect().mode,'play')
 guest.receive(host.frame())
 assert.equal(guest.inspect().mode,'play')
 assert.equal(guest.inspect().rest,5)
 assert.equal(host.inspect().p.damage,1)
 assert.equal(guest.inspect().p.armor,0)
 assert.equal(guest.inspect().p.damage,host.inspect().friend.damage)
}
assert.equal(host.inspect().p.armor,48);assert(Math.abs(guest.inspect().p.damage-1.4)<1e-8)
console.log('Two clients: independent perks, both selection orders, duplicate, lost and stale picks OK')
