import {env} from 'cloudflare:workers'
function out(data:unknown,status=200){
 return Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
 if(!req.headers.get('content-type')?.startsWith('application/json')||Number(req.headers.get('content-length'))>94000)return out({},400)
 const body=await req.json().catch(()=>null) as {action:string,code?:string,key?:string,packet:object} | null
 if(!body||typeof body.action!=='string'||typeof body.packet!=='object')return out({},400)
 const {action,code,key,packet}=body,db=env.DB!,now=Date.now()
 const data=JSON.stringify(packet)
 if(data.length>90000||!packet||!['host','create'].includes(action)&&data.length>16500)return out({},400)
 const expired=now-60000
 if(action==='create'){
  const id=crypto.randomUUID().slice(0,8).toUpperCase(),token=crypto.randomUUID()
  await db.batch([db.prepare('DELETE FROM rooms WHERE updated<?').bind(expired),
   db.prepare('INSERT INTO rooms(code,host,state,updated) VALUES(?,?,?,?)').bind(id,token,data,now)])
  return out({code:id,key:token,socket:!!env.ARENA})
 }
 if(typeof code!=='string'||!/^[A-F0-9]{8}$/.test(code))return out({},400)
 if(action==='join'){
  const token=crypto.randomUUID()
  const row=await db.prepare('UPDATE rooms SET guest=?,input=?,joined=? WHERE code=? AND guest IS NULL AND updated>? RETURNING state AS packet').bind(token,data,now,code,expired).first()
  return row?out({...row,key:token,code,socket:!!env.ARENA}):out({},409)
 }
 if(typeof key!=='string'||key.length!==36||!['host','guest','leave'].includes(action))return out({},400)
 if(action==='leave'){
  await db.batch([db.prepare('DELETE FROM rooms WHERE code=? AND host=?').bind(code,key),
   db.prepare('UPDATE rooms SET input=?,joined=? WHERE code=? AND guest=?').bind('{"left":true}',now,code,key)])
  return out({})
 }
 // Concurrent requests may arrive in reverse order.
 const seq=(packet as {seq?:number}).seq
 if(!Number.isSafeInteger(seq)||!seq||seq<1)return out({},400)
 const sql=action==='host'
  ? "UPDATE rooms SET state=CASE WHEN coalesce(json_extract(state,'$.seq'),0)<? THEN ? ELSE state END,updated=? WHERE code=? AND host=? AND updated>? RETURNING input AS packet,joined AS stamp"
  : "UPDATE rooms SET input=CASE WHEN coalesce(json_extract(input,'$.seq'),0)<? THEN ? ELSE input END,joined=? WHERE code=? AND guest=? AND updated>? AND coalesce(json_extract(input,'$.left'),0)=0 RETURNING state AS packet,updated AS stamp"
 const row=await db.prepare(sql).bind(seq,data,now,code,key,expired).first<{packet:string,stamp:number}>()
 return row?out({packet:row.packet,age:row.stamp?now-row.stamp:0}):out({},410)
}
