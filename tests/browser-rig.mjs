import { build } from 'esbuild'
import assert from 'node:assert/strict'

// Isolate model cost from map rendering, AI and networking. CI is not a real phone.
export async function mobileRig(browser, url) {
  const page = await browser.newPage({viewport:{width:740,height:360},hasTouch:true,isMobile:true})
  try {
    await page.route(url+'/rig-test',route=>route.fulfill({contentType:'text/html',
      body:'<meta name="viewport" content="width=device-width,initial-scale=1"><button id="ammo">AK</button><main></main>'}))
    await page.goto(url+'/rig-test')
    const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
      import { drawHero, loadHero } from './game/assets/hero.js'
      import { reloadRifle } from './game/assets/shooting.js'
      import { loadViewModel, viewModel } from './game/assets/viewmodel.js'
      import { renderer } from './game/engine/graphics.js'
      import { bindAmmo } from './game/player/input.js'
      import { game } from './game/engine/state.js'
      import { quality } from './game/engine/quality.js'
      Object.assign(game,{mode:'play',p:{hp:100},slot:0,elapsed:3,sound:false,throwWait:0})
      bindAmmo(document.querySelector('#ammo'))
      window.finishEquip=()=>{game.weaponDelay=0;game.inspectStart=null}
      window.readAmmo=()=>[game.slot,game.inspectStart??null]
      window.measure=async()=>{
        if (!await loadHero() || !await loadViewModel() || !await loadViewModel(1)) throw Error('Rig load failed')
        const r=renderer(document.querySelector('main'))
        const gl=r.canvas.getContext('webgl')
        const parts=[viewModel(0,0).reload,viewModel(1,0).reload]
        const out=[]
        for (const level of ['low','high']) {
          quality.level=level
          r.resize()
          const times=[]
          for (let i=0;i<32;i++) {
            const now=await new Promise(resolve=>requestAnimationFrame(resolve))
            if(i>=5) times.push(now)
            r.begin(0,1,0,0,0)
            for(let j=0;j<2;j++)
              drawHero(r.draw,j,j*1.8-1,0,3.6,3.4,false,{time:i/20,phase:i*.6,speed:5.7,reload:i/32})
            r.weapon()
            reloadRifle(r.draw,parts[i%2],i/32,.251,-.237,.66,-.16,.08,0,i%2===1)
            r.end()
          }
          if(gl && gl.getError()!==gl.NO_ERROR) throw Error('Rig WebGL error')
          out.push({level,renderer:gl?'WebGL':'CPU',fps:Math.round(1000*(times.length-1)/(times.at(-1)-times[0]))})
        }
        return out
      }
    `},bundle:true,write:false,platform:'browser'})
    await page.addScriptTag({content:bundle.outputFiles[0].text})
    const ammo=page.locator('#ammo')
    const bounds=await ammo.boundingBox()
    const session=await page.context().newCDPSession(page)
    const touchPoints=[{x:bounds.x+5,y:bounds.y+5}]
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
    await page.waitForFunction(()=>window.readAmmo()[1]===3,null,{timeout:3000})
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    assert.deepEqual(await page.evaluate(()=>window.readAmmo()),[0,3])
    await ammo.tap()
    assert.equal(await page.evaluate(()=>window.readAmmo()[0]),1)
    await page.evaluate(()=>window.finishEquip())
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
    await page.waitForFunction(()=>window.readAmmo()[1]===3,null,{timeout:3000})
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    assert.deepEqual(await page.evaluate(()=>window.readAmmo()),[1,3])
    const samples=await page.evaluate(()=>window.measure())
    assert(samples.every(s=>s.fps>0 && Number.isFinite(s.fps)))
    console.log('Mobile viewport, two animated heroes, AK and M4:',JSON.stringify(samples))
  } finally {
    await page.close()
  }
}
