import assert from 'node:assert/strict'
import { createClient } from './client.mjs'
const db = new Map(), handlers = {}
const c = await createClient({
  addEventListener(type, callback) { (handlers[type] ??= []).push(callback) },
  localStorage: {getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)},
})
const {game,get,document} = c
const {mouse, setSensitivity, validSensitivity} = get('player/mouse')
const {turn} = get('player/input')
assert.equal(mouse.sensitivity, 100)
assert.equal(validSensitivity('wrong'),100)
assert.equal(validSensitivity(NaN),100)
assert.equal(validSensitivity(-300),10)
assert.equal(validSensitivity(7000),300)
game.mode = 'play'
game.p = {yaw:0,pitch:0}
game.render = {canvas:{}}
document.pointerLockElement = game.render.canvas
const input = (type, e) => handlers[type].forEach(fn => fn(e))
const motion = (dx,dy) => input('mousemove',{movementX:dx,movementY:dy,buttons:0})
motion(10,5)
const baseline = game.p.yaw
assert.ok(Math.abs(baseline - .026)<1e-12)
assert.ok(game.p.pitch<0)
setSensitivity(200)
game.p.yaw=0
for(const n of [2,3,5])motion(n,0)
assert.ok(Math.abs(game.p.yaw-2*baseline)<1e-12)
assert.equal(db.get('rush.mouseSensitivity'),'200')
const other = await createClient({localStorage:{getItem:k=>db.get(k)}})
assert.equal(other.get('player/mouse').mouse.sensitivity,200)
const broken = await createClient({localStorage:{getItem:()=>'{broken'}})
assert.equal(broken.get('player/mouse').mouse.sensitivity,100)
const denied = await createClient({localStorage:{getItem(){throw Error()},setItem(){throw Error()}}})
denied.get('player/mouse').setSensitivity(75)
assert.equal(denied.get('player/mouse').mouse.sensitivity,75)
game.touch=true
const previous=game.p.yaw
motion(100,0)
assert.equal(game.p.yaw, previous)
turn(15,0,2.65/720)
assert.ok(Math.abs(game.p.yaw-previous-15*2.65/720)<1e-12)
game.touch=false
document.pointerLockElement=null
motion(100,0)
assert.ok(Math.abs(game.p.yaw-previous-15*2.65/720)<1e-12)
console.log('Mouse deltas scale immediately per count, independent of event grouping; touch, invalid and unavailable storage OK')

// Local modality reuses the existing guest profile, including round-trip changes.
game.mode='menu'
game.room={me:{touch:false}}
input('pointerdown',{pointerType:'touch',pointerId:4,button:0})
assert.equal(game.room.me.touch,true)
input('pointerdown',{pointerType:'mouse',pointerId:1,button:0})
assert.equal(game.room.me.touch,false)
const room={peer:{touch:false}}
const receive=get('multiplayer/sync').readInput
receive(room,{profile:{touch:true}})
assert.equal(room.peer.touch,true)
receive(room,{profile:{touch:'unexpected'}})
assert.equal(room.peer.touch,true)
receive(room,{profile:{touch:false}})
assert.equal(room.peer.touch,false)
console.log('Guest controller switches round-trip via existing profile field')
