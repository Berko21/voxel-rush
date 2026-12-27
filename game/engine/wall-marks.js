// Local paint layer: sample the visible facade, not a dark sticker floating in a doorway.
// Marks never participate in hit tests. Legacy peers can ignore the optional short FX list.
import { model } from './graphics.js'
import { game } from './state.js'
import { chunks } from '../maps/city.js'
import { drawDistrict } from '../assets/district.js'
import { drawBlock21 } from '../assets/block21.js'

const stamps=Array.from({length:5},(_,s)=>model(b=>{
  const n=9, xy=(j,r,depth)=>{
    const a=j/n*2*Math.PI
    r*=1+.17*Math.sin(3*a+s*3.1)+.12*Math.cos(5*a+s)
    return [Math.cos(a)*r,Math.sin(a)*r*.86,depth]
  }
  for(let j=0;j<n;j++){
    const a=j+1
    // Front-facing local +Z (CW). Small bright chips, broken rim, dark recess.
    b.quad([xy(j,.113,0),xy(a,.113,0),xy(a,.065,0),xy(j,.065,0)],
      (j+s)%4===0?0x8e8382:(j+s)%3===0?0x504a50:0x343647)
    b.quad([xy(j,0,.001),xy(j,.069,.001),xy(a,.069,.001),xy(j,0,.001)],0x19202b)
  }
}))

const bins=new WeakMap()
function surface(mesh,axis,u,y,base,outward) {
  // Axis-parallel projection of triangles; index once per shared GLB / fallback.
  let grid=bins.get(mesh)
  if(!grid){
    grid=[new Map(),new Map()];bins.set(mesh,grid)
    const a=mesh.triangles||mesh,step=mesh.triangles?18:24
    for(let i=0;i<a.length;i+=step)for(const tri of (step===18?[[0,6,12]]:[[0,6,12],[0,12,18]])){
      const t=tri.map(k=>i+k)
      if(t.every(k=>a[k+1]>6.1)||t.every(k=>a[k+1]<.08))continue
      for(const ax of [0,2]){
        const tAt=t.map(k=>a[k+ax])
        if(Math.max(...tAt)-Math.min(...tAt)>.42)continue
        const v=t.map(k=>a[k+2-ax]),h=t.map(k=>a[k+1])
        const d=(v[1]-v[0])*(h[2]-h[0])-(v[2]-v[0])*(h[1]-h[0])
        if(Math.abs(d)<.000001)continue
        const item=[v[0],h[0],v[1]-v[0],h[1]-h[0],v[2]-v[0],h[2]-h[0],d,...tAt]
        for(let x=Math.floor(Math.min(...v));x<=Math.floor(Math.max(...v));x++)for(let z=Math.max(0,Math.floor(Math.min(...h)));z<=Math.min(6,Math.floor(Math.max(...h)));z++){
          const gridKey=x+z*48,bank=grid[ax/2]
          if(!bank.has(gridKey))bank.set(gridKey,[])
          bank.get(gridKey).push(item)
        }
      }
    }
  }
  let best
  for(const [uu,yy,a,b,c,d,den,p,q,r] of grid[axis/2].get(Math.floor(u)+48*Math.floor(y))||[]){
    const f=((u-uu)*d-(y-yy)*c)/den,g=(a*(y-yy)-b*(u-uu))/den
    if(f<-.0001||g<-.0001||f+g>1.0001)continue
    const at=p+f*(q-p)+g*(r-p)
    if(Math.abs(at-base)>.68)continue
    if(best===undefined||(at-best)*outward>0)best=at
  }
  return best
}
export function resetMarks(){game.wallMarks=[];game.wallSeq=0}
export function wallContact(b,dt){
  if(b.y<.12||b.y>5.9)return
  const ix=Math.floor((b.x+84)/28),iz=Math.floor((b.z+84)/28)
  if(ix<0||ix>5||iz<0||iz>5)return
  const part=chunks[ix*6+iz];if(part.park)return
  for(const axis of [0,2]){
    const coord=axis===0?b.x-part.x:b.z-part.z,half=axis===0?7:part.d
    if(Math.abs(Math.abs(coord)-half)>.33)continue
    const vel=axis===0?b.vx:b.vz,side=Math.sign(coord)
    if(!vel)continue
    const outward=-Math.sign(vel),base=half*side
    // Inside and outside faces, tested against the pre-existing solid hit.
    const shift=Math.max(-dt*1.5,Math.min(dt*.6,(base+outward*.275-coord)/vel))
    const u=axis===0?b.z-part.z+b.vz*shift:b.x-part.x+b.vx*shift,y=b.y+b.vy*shift
    if(y<.1||Math.abs(u)>(axis===0?part.d:7)-.075 || (Math.abs(u)<2.44 && y<4.87))continue
    let best
    const accept=mesh=>{
      const p=surface(mesh,axis,u,y,base,outward)
      if(p!==undefined&&(best===undefined||(p-best)*outward>0))best=p
    }
    if(part.id===21)drawBlock21(accept,part,0);else drawDistrict(accept,part,0)
    if(best===undefined)continue
    const at=best+outward*.012,x=part.x+(axis===0?at:u),z=part.z+(axis===2?at:u)
    const normal=axis===0?(outward>0?1:3):(outward>0?0:2)
    const id=game.wallSeq=(game.wallSeq||0)+1
    add([id,+x.toFixed(3),+y.toFixed(3),+z.toFixed(3),normal,+(game.elapsed||0).toFixed(2)])
    return
  }
}
function add(mark){
  const pool=game.wallMarks??=[]
  if(pool.length>=72)pool.shift()
  pool.push(mark)
}
export function recentMarks(){
  const pool=game.wallMarks
  if(!pool?.length||game.elapsed-pool.at(-1)[5]>.30)return
  return pool.slice(-4).filter(m=>game.elapsed-m[5]<=.30)
}
export function readMarks(rows){
  if(!Array.isArray(rows))return
  for(const m of rows.slice(-4)){
    if(!Array.isArray(m)||m.length!==6||!m.every(Number.isFinite))continue
    const [id,x,y,z,n,t]=m
    if(!Number.isSafeInteger(id)||id<=(game.wallSeq||0)||Math.abs(x)>84||Math.abs(z)>84||
      y<0||y>6||!Number.isInteger(n)||n<0||n>3||Math.abs(game.elapsed-t)>1)continue
    game.wallSeq=id;add(m.slice())
  }
}
export function drawMarks(draw){
  for(const [id,x,y,z,n,t] of game.wallMarks||[]){
    if(game.elapsed-t>65||!draw.inView?.(x,y,z,.22))continue
    draw(stamps[id%5],x,y,z,n*Math.PI/2,.83+(id%7)*.065)
  }
}
