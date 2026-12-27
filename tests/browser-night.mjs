// Small deterministic pass through the production city renderer. No debug hooks in the game.
import assert from 'node:assert/strict'
import {build} from 'esbuild'
export async function nightCity(browser,url){
  const page=await browser.newPage({viewport:{width:480,height:270}})
  try{
    await page.route(url+'/night-check',route=>route.fulfill({contentType:'text/html',
      body:'<style>*{margin:0}main{position:relative;width:480px;height:270px}</style><main></main>'}))
    await page.goto(url+'/night-check')
    const code=await build({stdin:{resolveDir:process.cwd(),contents:`
      import {renderer} from './game/engine/graphics.js'
      import {quality} from './game/engine/quality.js'
      import {city} from './game/maps/city.js'
      import {loadDistrict} from './game/assets/district.js'
      import {loadBlock21} from './game/assets/block21.js'
      window.probe=async()=>{
        if(!await loadDistrict()||!await loadBlock21())throw Error('Could not load city')
        quality.level='high'
        const r=renderer(document.querySelector('main')),g=r.canvas.getContext('webgl')
        if(!g)throw Error('WebGL required for night graphics check')
        const delta=(a,b)=>a.reduce((v,t,i)=>v+(i%4<3&&Math.abs(t-b[i])>2?1:0),0)
        const shot=()=>{const a=new Uint8Array(g.drawingBufferWidth*g.drawingBufferHeight*4)
          g.readPixels(0,0,g.drawingBufferWidth,g.drawingBufferHeight,g.RGBA,g.UNSIGNED_BYTE,a);return a}
        const p={x:3.8,y:0,z:18,yaw:Math.PI/2,pitch:0}
        const render=(extra={},fog=false,black=false)=>{
          r.begin(p.x,1.6,p.z,p.yaw,p.pitch,fog,black,{time:5,actor:p,...extra});r.background(d=>city(d,p))
          return shot()
        }
        const idle=render(),fire=render({kick:1}),remote=render({partner:p,otherKick:1}),fog=render({},true),black=render({},false,true)
        Object.assign(p,{x:-1,z:-6,yaw:-.49,pitch:.092})
        const street=render()
        r.draw.shafts();const lit=shot()
        r.draw.shadowCaster(-2,.03,-1.5,1.76,.72,0,0);const dark=shot()
        return {flash:delta(idle,fire),remote:delta(idle,remote),same:delta(fire,remote),fog:delta(idle,fog),
          blackout:delta(idle,black),shafts:delta(street,lit),shadow:delta(lit,dark),error:g.getError()}
      }
    `},bundle:true,write:false})
    await page.addScriptTag({content:code.outputFiles[0].text})
    const result=await page.evaluate(()=>window.probe())
    for(const k of ['flash','remote','fog','blackout','shafts','shadow'])assert(result[k]>5,k+': '+JSON.stringify(result))
    assert.equal(result.same,0);assert.equal(result.error,0)
    console.log('Night WebGL on actual city: changed channels',result)
  }finally{await page.close()}
}
