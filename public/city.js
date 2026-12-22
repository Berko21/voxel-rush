import {model,shade} from './graphics.js?v=night02'
const {abs,cos,sin,min,max,hypot,floor,ceil}=Math
export const edge=84, houses=[], obstacles=[], chunks=[]
const size=edge*2,bins=new Map(),gridKey=(x,z)=>floor(x/5)+100*floor(z/5)
let seed=4928
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function solid(x,z,w,d,h=6){
 const item={x,z,w:w/2,d:d/2,h}
 obstacles.push(item)
 for(let i=floor((x-w/2-2)/5);i<=floor((x+w/2+2)/5);i++)for(let j=floor((z-d/2-2)/5);j<=floor((z+d/2+2)/5);j++){
  let k=i+100*j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(item)
 }
}
export function blocked(x,z,r=0,y=0){
 if(abs(x)+r>=edge||abs(z)+r>=edge)return true
 const bucket=bins.get(gridKey(x,z))
 if(bucket)for(const a of bucket)if(y<a.h&&abs(a.x-x)<a.w+r&&abs(a.z-z)<a.d+r)return true
 return false
}
export function clear(x,z,a,b,r=0,y=0,end=y){
 const n=ceil(hypot(a-x,b-z)/.34)
 for(let j=1;j<n;j++)if(blocked(x+(a-x)*j/n,z+(b-z)*j/n,r,y+(end-y)*j/n))return false
 return true
}
export function move(o,dx,dz,r){
 if(!blocked(o.x+dx,o.z,r))o.x+=dx
 if(!blocked(o.x,o.z+dz,r))o.z+=dz
}
const letters={
 A:'010101111101101',B:'110101110101110',C:'111100100100111',E:'111100110100111',F:'111100110100100',G:'111100101101111',H:'101101111101101',I:'111010010010111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'111101101101111',P:'111101111100100',R:'110101110101101',S:'111100111001111',T:'111010010010010',U:'101101101101111',V:'101101101101010',X:'101101010101101',Z:'111001010100111'
}
const signs=['CAFE','HOTEL','BAR','MARKET','BANK','CLUB','PIZZA','METRO','RUSH','KINO','POST','SHOP']
const paints=[0x874f42,0x957862,0x336265,0x764550,0x536180,0x50415a,0x84694f,0x395567]
const neon=[0x72f9fd,0xffbf4b,0xff537c,0xffe99e]
function lot(x,z,id){
 const park=[2,9,12,23,26,33].includes(id),w=7,d=id%3?7:6,floors=1+floor(rng()*3)
 let col=paints[(id*3+floor(id/6))%8],accent=neon[id%4],word=signs[(id+floor(id/6)*3)%signs.length]
 if(!park)houses.push({x,z,w,d,id})
 const mesh=model(b=>{
  const rect=(x,z,w,d,c,y=.018)=>b(x,y-.005,z,w,.01,d,c,2)
  function tree(a,c){
   solid(x+a,z+c,.72,.72,5)
   rect(a-.7,c+.9,3,2.7,0x535059,.045)
   b.hull(a,0,c,[[0,.52,.46],[1,.29,.32],[3.6,.16,.15]],0x513834,6)
   const leaf=id%3===1?0x943b27:0x216051
   b.gem(a,3.25,c,1.9,1.67,1.7,leaf,7)
   b.gem(a-.59,4.45,c,1.38,1.48,1.2,shade(leaf,1.18),6)
  }
  rect(0,0,28.01,28.01,0x283344,0)
  for(let v=0;v<2;v++)for(let j=-12;j<=12;j+=4){
   let l=v?-14:j,k=v?j:-14
   rect(l,k,v?.16:2,v?2:.16,0xf1b35b,.008)
   for(let side of [-1,1])rect(l+(v?side*3:0),k+(v?0:side*3),v?.085:3.96,v?3.96:.085,0xb7abb0,.009)
  }
  for(let i=-2;i<=2;i++)for(let v of [-1,1]){
   rect(i*.99,11.85*v,.59,1.3,0xdac9b4,.012)
   rect(11.85*v,i*.99,1.3,.59,0xdac9b4,.012)
  }
  rect(0,0,20.9,20.9,0x8891a1)
  rect(0,0,20.5,20.5,park?0x668354:0x575767,.026)
  for(let j=-9;j<=9;j+=2){
   rect(j,0,.033,20.4,park?0x658652:0x756d73,.03)
   rect(0,j,20.4,.033,park?0x658652:0x756d73,.03)
  }
  if(!park){
   rect(-1,1,w*2+3,d*2+3,0x6d6471,.034)
   rect(0,0,2*w,2*d,0x5d5260,.038)
   rect(0,0,4.45,2*d,0x897b77,.04)
   rect(0,0,2*w,4.45,0x897b77,.041)
   for(let axis=0;axis<2;axis++)for(let s of [-1,1]){
    const half=axis?d:w,out=axis?w:d
    const wall=(a,y,l,u,h,t,c,style=0)=>axis?b(s*(out+l),y,a,t,h,u,c,style):b(a,y,s*(out+l),u,h,t,c,style)
    for(const k of [-1,1]){
     let span=half-2.35,at=k*(half+2.35)*.5
     if(axis)solid(x+s*out,z+at,.55,span)
     else solid(x+at,z+s*out,span,.55)
     wall(at,2.75,0,span,5.5,.55,col)
     wall(at,.43,0,span,.78,.62,0x483e52)
     wall(at,2.54,0,span-.88,2.66,.61,0x252940)
     wall(at,2.54,0,span-1.14,2.36,.64,id%3?0x3a536d:0x76495e)
     wall(at,2.5,0,.13,2.55,.68,0x1e2c3d)
     wall(at,3.44,0,span-1.09,.13,.68,0xa78984)
     wall(k*2.42,2.42,0,.24,4.8,.81,0x24243e)
     wall(k*2.42,4.2,0,.14,1.12,.84,accent,1)
     wall(at,1.13,0,span-.6,.18,.89,0xc9ad95)
    }
    wall(0,5.15,0,4.78,.7,.56,col)
    wall(0,5.53,0,half*2+.75,.38,1.04,0x332f46)
    wall(0,5.79,0,half*2+.82,.12,.89,accent,1)
    wall(0,4.93,.75,5.4,.23,1.32,0x313049)
    wall(0,4.97,1.41,5.42,.17,.065,accent,1)
    wall(0,4.89,-.34,3.15,.18,.05,0x6fffd6,1)
    if(!axis){
     wall(0,6.89,.59,word.length*1.14+.61,1.94,.4,0x27263d)
     for(let j=0;j<word.length;j++){
      const bits=letters[word[j]]
      for(let k=0;k<15;k++)if(bits[k]==='1')wall(-s*((j-word.length/2)*4+k%3+.98)*.28,7.45-floor(k/3)*.28,.83,.284,.282,.12,accent,1)
     }
    }
    for(let j=0;j<floors;j++){
     let h=7.7+j*3.65
     wall(0,h,0,2*half+.42,3.69,.42,shade(col,.89))
     for(let i=-2;i<=2;i++){
      const a=i*2.35
      wall(a,h,.23,1.69,2.14,.17,0x282940)
      wall(a,h,.34,1.4,1.84,.08,rng()<.36?0xffb359:0x20354e,1)
      wall(a,h,.4,.09,1.91,.06,0x302942)
      wall(a,h-.99,.38,1.88,.18,.49,0xecd2a3)
     }
    }
   }
   b(0,5.7,0,2*w,.32,2*d,0x46384c)
   b(0,5.49,0,4,.09,.38,0xffdfae,1)
   const high=5.92+floors*3.65
   b(0,high,0,w*2+1,.6,d*2+1,0x393346)
   b(0,high+.42,0,w*2+.6,.28,d*2+.6,0xd6ae90)
   b(-2,high+1.3,1,4,2,3,0x696279)
   b(-2,high+3,1,.18,5,.18,0x3b3244)
   b(-2,high+5.5,1,.36,.36,.36,0xff3451,1)
  }else{
   rect(0,0,4.8,20,0xbf9972,.035);rect(0,0,20,4.8,0xbf9972,.036)
   for(let k of [-1,1])for(let j of [-1,1]){
    tree(k*6,j*6)
    b(k*5,.38,j*4,3,.68,1,0x38704c);solid(x+k*5,z+j*4,3,1,.73)
   }
   for(let i=0;i<30;i++)rect((rng()-.5)*19,(rng()-.5)*19,.24,.24,0xecc469,.039)
  }
  tree(-8.53,8.51);tree(8.53,-8.51)
  for(let k of [-1,1]){
   let u=k*9.31,v=k*9.31
   b(u,2.45,v,.28,4.9,.28,0x28283b);b(u,.4,v,.54,.8,.54,0x353146)
   b(u+k*.52,4.92,v,1.42,.28,.46,0x212938);b(u+k*.84,4.75,v,.73,.12,.41,0xffdf86,1)
   solid(x+u,z+v,.45,.45,5)
   rect(u-.39,v+.41,1.36,1.44,0x635963,.044)
  }
  if(id%3!==1){
   const a=id%2?-11.75:11.75,c=id%2?-5:5,paint=[0xeb9b36,0x377c98,0xd6554e,0xcad4da][id%4]
   solid(x+a,z+c,2.14,4.4,1.83)
   rect(a-.13,c+.16,2.61,4.9,0x2a2b3b,.024)
   b.hull(a,0,c,[[.3,.99,2.2],[.72,1.12,2.35],[1.12,1.02,2.24],[1.15,0,0]],paint,8)
   b.hull(a,0,c,[[1,1,1.95],[1.73,.92,1.39,0,-.21]],0x2c4354,8)
   b(a,1.76,c-.23,1.94,.18,2.6,paint);b(a,1.38,c-.15,1.86,.67,.18,paint)
   for(let u of [-1,1])for(let v of [-1,1]){
    b(a+u*.98,.42,c+v*1.35,.3,.82,.87,0x242537)
    b(a+u*1.01,.42,c+v*1.35,.31,.43,.46,0x8f94a5)
    b(a+u*.7,.84,c+v*2.19,.49,.27,.08,v===1?0xff3c34:0xffefba,1)
   }
  }
 })
 chunks.push({x,z,mesh})
}
for(let a=0;a<6;a++)for(let b=0;b<6;b++)lot(a*28-70,b*28-70,a*6+b)
const horizon=model(b=>{
 for(let k of [-1,1])for(let j=0;j<2;j++){
  b(j?k*84.5:0,1.36,j?0:k*84.5,j?1:169,3,j?169:1,0x534456)
  b(j?k*84.5:0,2.89,j?0:k*84.5,j?1.03:169,.16,j?169:1.03,0xff9d43)
  for(let i=-84;i<=84;i+=8){
   let h=5+rng()*19
   b(j?k*94:i,h/2,j?i:k*94,7,h,7,0x665779)
  }
 }
})
const sky=model(b=>{
 b.gem(13,34,100,6.1,6.1,6.1,0xc7e7ff,14,true)
 for(let i=0;i<21;i++)b.gem(sin(i*2.4)*84,32+rng()*19,cos(i*2.4)*84,10+rng()*19,1.4,7,i%2?0x213445:0x24394c,6,true)
})
export function city(draw,p){
 draw(sky,p.x,0,p.z);draw(horizon)
 const f=cos(p.yaw),s=sin(p.yaw),t=innerWidth/innerHeight*.8
 for(const part of chunks){
  const a=part.x-p.x,b=part.z-p.z,z=a*s+b*f
  if(z< -21||hypot(a,b)>78)continue
  if(abs(p.pitch)<.65&&abs(a*f-b*s)>max(0,z)*t+23*(1+t))continue
  draw(part.mesh,part.x,0,part.z)
 }
}
