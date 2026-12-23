import assert from 'node:assert/strict'
import { route } from '../work/portable/LAN/server.mjs'
const call = async (path, body, status = 200) => {
  const res = await route(new Request('http://localhost/' + path, body && {
    method:'POST', headers:{ 'content-type':'application/json' }, body:JSON.stringify(body),
  }))
  assert.equal(res.status, status)
  return res.json()
}
const html = await (await route(new Request('http://localhost/?room=ABCD1234'))).text()
assert(html.includes('data-lan="1"'))
const msg = (action, who, packet, status) => call('api/room', {action, ...who, packet},status)
const h = await msg('create',{}, {profile:{nick:'A',skin:1}})
const g = await msg('join',{code:h.code},{profile:{nick:'B',skin:2}})
assert.equal(JSON.parse(g.packet).profile.nick,'A')
await msg('join',{code:h.code},{},409)
assert.equal(JSON.parse((await msg('host',h,{seq:3,stage:10})).packet).profile.skin,2)
await msg('host',h,{seq:2,stage:1})
const response = await msg('guest',g,{seq:1,shot:1})
assert.equal(JSON.parse(response.packet).stage,10)
assert.equal(JSON.parse((await msg('host',h,{seq:4})).packet).shot,1)
await msg('leave',h,{})
await msg('guest',g,{seq:2},410)
const round = await call('api/scores',{name:'Solo',season:'night02'})
const rows = await call('api/scores',{id:round.id,score:100,seconds:0,kills:1})
assert.deepEqual(rows,[{name:'Solo',score:100}])
console.log('LAN bundle: profiles, two clients, stale packet, room limits, leave and local scores OK')
