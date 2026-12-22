import {blocked,clear,move,edge} from './city.js?v=night02'
const {abs,min,max,hypot,floor,sin,cos,PI,atan2}=Math
export const names=['Бегун','Дрон','Стрелок','Ернариус','Кириллица','Чиназавр','Бали']
export const hints=['','','','Уходи с линии рывка, затем уклонись от глыбы','Держись за пределами взмаха трубы','Прыгай дважды. На третьем ударе встань перед боссом','Выйди из круга до приземления. Удар отбрасывает!']
export const scale=[1,1,1.02,1.54,1.49,1.33,1.53]
export const radius=[.38,.47,.41,.83,.61,.58,.85]
export function plan(w){
 if(w===40)return [6]
 const list=[]
 if(w%10===0){
  const count=w>50?(w>=80?3:2):1
  for(let i=0;i<count;i++)list.push(3+((w/10-1+i)%3))
 }
 const n=w%10===0?(w>30?min(15,3+floor(w/12)):0):4+min(w,16)+floor(max(0,w-16)/3)
 for(let i=0;i<n;i++)list.push(w>1&&i%5===3?2:i%4===2?1:0)
 return list
}
export function stats(t,w){
 let m=w-1,speed=1+.085*min(m,10)+.023*min(30,max(0,m-10))+.003*max(0,m-40)
 if(t>2){
  const hp=Math.round(1.5*Math.round([2400,3150,4100,4800][t-3]*(1+max(0,w-(t-2)*10)*.023)*(w>50?.79:1)))
  return {hp,speed:[3.64,5.95,3.82,4.26][t-3]+min(1,w*.012),power:[28,32,26,33][t-3]+floor(w/5)}
 }
 return {hp:Math.round([62,48,108][t]*(1+.106*m)),speed:[2.47,2.7,2.93][t]*speed,power:Math.round([10,9,13][t]*(1+.055*m))}
}
const side=edge*2,N=side*side,wall=new Uint8Array(N),fifo=new Int32Array(N)
const paths=new WeakMap()
let dist=new Int32Array(N)
const idx=(x,z)=>floor(x+edge)+floor(z+edge)*side,X=i=>i%side-edge+.5,Z=i=>floor(i/side)-edge+.5
const steps=[-1,1,-side,side]
for(let i=0;i<N;i++)wall[i]=Number(blocked(X(i),Z(i),.86))

export function field(p){
 const goal=idx(p.x,p.z)
 let cache=paths.get(p)
 if(!cache){cache={goal:-1,dist:new Int32Array(N)};paths.set(p,cache)}
 dist=cache.dist
 if(goal===cache.goal)return
 cache.goal=goal
 let k=goal
 if(wall[k]){
  let best=Infinity
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
   const n=k+i+j*side
   if(n<0||n>=N||wall[n])continue
   let v=hypot(X(n)-p.x,Z(n)-p.z)
   if(v<best&&clear(p.x,p.z,X(n),Z(n),.29)){best=v;goalNode=n}
  }
  if(best<Infinity)k=goalNode
 }
 dist.fill(1e6);dist[k]=0;fifo[0]=k
 let tail=1
 for(let j=0;j<tail;j++){
  const a=fifo[j]
  for(let l=0;l<4;l++){
   const b=a+steps[l]
   if(!wall[b]&&dist[b]>dist[a]+1){dist[b]=dist[a]+1;fifo[tail++]=b}
  }
 }
}
let goalNode
export function spawnPoint(p,others,t,r=Math.random,initial=null){
 let best=null,value=-Infinity
 for(let j=0;j<144;j++){
  const a=p.yaw+(j===0&&initial!=null?initial:r()*PI*2),d=t>=3?9+r()*.96:7.1+r()*2.85
  let x=p.x+sin(a)*d,z=p.z+cos(a)*d
  if(blocked(x,z,max(.94,radius[t]))||dist[idx(x,z)]>9999)continue
  if(others.some(o=>hypot(o.x-x,o.z-z)<(t>2?3.5:1.9)))continue
  const visible=clear(x,z,p.x,p.z,.05,1.53)
  let score=(visible?5:0)+cos(a-p.yaw)*(t>2?2:.28)+r()*.3-dist[idx(x,z)]*.04
  if(j===0&&initial!=null&&visible)return {x,z}
  if(score>value){best={x,z};value=score}
  if(j>25&&best&&value>3)break
 }
 return best
}
export function steer(o,p,dt,factor=1){
 const rad=radius[o.type]
 let dx=p.x-o.x,dz=p.z-o.z
 if(!clear(o.x,o.z,p.x,p.z,rad)){
  const root=idx(o.x,o.z)
  let best=Infinity,candidate=-1
  for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){
   const n=root+u+v*side
   if(n<0||n>=N||wall[n]||dist[n]>=1e6)continue
   const l=hypot(X(n)-o.x,Z(n)-o.z)
   const cost=dist[n]+l*.4+hypot(X(n)-p.x,Z(n)-p.z)*.07
   if(l>.16&&cost<best&&clear(o.x,o.z,X(n),Z(n),rad)){best=cost;candidate=n}
  }
  if(candidate>=0){dx=X(candidate)-o.x;dz=Z(candidate)-o.z}
 }
 const s=o.speed*factor*dt/max(.05,hypot(dx,dz))
 move(o,dx*s,dz*s,rad)
}
export function shockHit(r,p){
 const u=p.x-r.x,v=p.z-r.z,d=hypot(u,v)
 if(abs(r.radius-d)>.35+r.radius*.035)return false
 if(!r.high)return p.y<.48
 return (sin(r.angle)*u+cos(r.angle)*v)<d*.852
}

export const sweep=3.96, landing=3.65, blast=2.15
export function rarity(w,v){
 const [a,b,c]=w%5?[.55,.84,.975]:w%10?[.23,.65,.93]:[.1,.48,.86]
 return v<a?0:v<b?1:v<c?2:3
}
export function supply(loot,houses,w,r=Math.random){
 if((w-1)%3)return
 const homes=houses.filter(h=>!loot.some(o=>o.home===h.id))
 let count=loot.filter(o=>o.k===0).length
 while(count<4&&homes.length){
  const h=homes.splice(floor(r()*homes.length),1)[0]
  const x=h.x+(r()-.5)*(h.w*2-4),z=h.z+(r()-.5)*(h.d*2-4)
  if(!blocked(x,z,.6)){loot.push({x,z,k:0,home:h.id});count++}
 }
}
