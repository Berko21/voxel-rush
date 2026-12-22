import {env} from 'cloudflare:workers'
// Each season has independent personal bests. A run belongs to its starting season.
const season='night02:'
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}})
const fail=()=>json({error:'Некорректный результат'},400)
export async function GET(){
 const top=await env.DB!.prepare('SELECT name,score FROM records WHERE key GLOB ? ORDER BY score DESC,time ASC LIMIT 5').bind(season+'*').all()
 return json(top.results)
}
export async function POST(req:Request){
 if(!req.headers.get('content-type')?.startsWith('application/json') || Number(req.headers.get('content-length'))>1024)return fail()
 const body=await req.json().catch(()=>null) as {season?:string,name?:string,id?:string,kills:number,bossKills?:number,seconds:number,score:number}
 if(!body)return fail()
 const {id,score,kills,seconds,bossKills=0}=body, db=env.DB!,now=Date.now()
 if(typeof body.name==='string'){
   if(body.season!=='night02')return fail()
   const name=body.name.normalize('NFC').trim().replace(/ +/g,' ')
   if(!/^[\p{L}\p{N}_ .-]{1,16}$/u.test(name))return fail()
   const key=season+crypto.randomUUID()
   await db.batch([db.prepare('DELETE FROM games WHERE born < ?').bind(now-86400000),db.prepare('INSERT INTO games VALUES (?,?,?)').bind(key,name,now)])
   return json({id:key})
 }
 if(typeof id!=='string'||(!id.startsWith(season)||id.length!==36+season.length)||bossKills<0||bossKills>Math.floor(kills/10)||![score,seconds,kills,bossKills].every(Number.isSafeInteger)||seconds<0||seconds>86400||kills<0||kills>6+seconds*5||score<seconds*5+kills*100||score>seconds*5+kills*300+bossKills*1200||(score-seconds*5)%25!==0)return fail()
 const row=await db.prepare('SELECT name,born FROM games WHERE id=?').bind(id).first<{name:string,born:number}>()
 if(!row||now-row.born+3000<seconds*1000||now-row.born>86400000)return fail()
 await db.batch([
 db.prepare('INSERT INTO records (key,name,score,time) SELECT ?,name,?,? FROM games WHERE id=? ON CONFLICT(key) DO UPDATE SET name=excluded.name,score=excluded.score,time=excluded.time WHERE excluded.score>records.score').bind((id.startsWith(season)?season:'')+row.name.toLowerCase(),score,now,id),
 db.prepare('DELETE FROM games WHERE id=?').bind(id)])
 return GET()
}
