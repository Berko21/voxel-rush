import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Isolate the end-of-wave transition without adding debug hooks to the shipped game.
export async function mobileRewards(browser, url) {
  const page = await browser.newPage({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true })
  page.setDefaultTimeout(7000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  try {
    await page.setContent('<base href="' + url + '/"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<main><div id="hud"><div id="stick"><i></i></div><div id="message"></div></div>' +
      '<div id="overlay" hidden><div id="panel"><button id="close"></button><div id="modal"></div></div></div></main>')
    await page.addStyleTag({ path: 'app/globals.css' })
    const bundle = await build({
      stdin: {
        contents: `
          import { game } from './game/engine/state.js'
          import { bindSelectionInput } from './game/upgrades/input.js'
          import { upgrade } from './game/upgrades/choices.js'
          game.p = game.hero = {hp:100,max:100,armor:0,levels:{}}
          Object.assign(game, {slot:0,touch:true,sound:false,stage:2,mode:'play',trigger:true})
          bindSelectionInput()
          window.checkMode = () => game.mode
          import { close } from './game/ui/dom.js'
          import { showDeal } from './game/upgrades/choices.js'
          window.duoChoice = () => {
            game.p.levels = {}
            game.friend = {hp:100}
            game.room = {side:'guest',link:{wake(){}}}
            document.getElementById('overlay').onclick = e => {
              if (e.target.id === 'overlay') close()
            }
            showDeal(game.room, {cards:[makeCard(game.p, perks[1], 0)]})
          }
          window.fourth = () => {
            game.p.levels = {220:1}
            game.mode = 'play'
            upgrade()
          }
          window.swaps = () => {
            game.p.levels = {6:1,24:1,25:1,26:1,27:1,28:1,30:1}
            game.mode = 'upgrade'
            renderOffer([makeCard(game.p, perks[66], 1)], (i, id) => { window.removed = id })
          }
          import { makeCard, perks } from './game/balance/perks.js'
          import { renderOffer } from './game/upgrades/panel.js'
          window.dispatchEvent(new PointerEvent('pointerdown', { pointerId:90, pointerType:'touch' }))
          upgrade()
        `,
        resolveDir: process.cwd(),
      },
      bundle: true, write: false, format: 'iife',
    })
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    const cards = page.locator('[data-pick]')
    const ok = page.locator('#confirmPick')
    assert.equal(await cards.count(), 3)
    await page.waitForTimeout(550)
    await cards.first().tap()
    assert.ok(await ok.isDisabled())
    await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerup', { pointerId:90, pointerType:'touch' })))
    await cards.first().tap()
    assert.equal(await cards.first().getAttribute('aria-pressed'), 'true')
    await cards.nth(1).tap()
    assert.equal(await cards.first().getAttribute('aria-pressed'), 'false')
    assert.equal(await cards.nth(1).getAttribute('aria-pressed'), 'true')
    assert.equal(await page.evaluate(() => window.checkMode()), 'upgrade')
    await ok.tap()
    assert.equal(await page.evaluate(() => window.checkMode()), 'play')
    await page.evaluate(() => window.fourth())
    await page.waitForTimeout(550)
    assert.equal(await cards.count(), 4)
    await cards.nth(3).tap()
    assert.equal(await cards.nth(3).getAttribute('aria-pressed'), 'true')
    await ok.tap()
    assert.equal(await page.evaluate(() => window.checkMode()), 'play')
    await page.evaluate(() => window.swaps())
    await page.waitForTimeout(550)
    await cards.first().tap()
    assert.ok(await ok.isDisabled())
    const remove = page.locator('[data-remove="6"]')
    await remove.tap()
    assert.equal(await remove.evaluate(el => getComputedStyle(el).color), 'rgb(98, 200, 255)')
    assert.match(await page.locator('#preview').innerText(), /За каждое убийство [+]1 HP/)
    assert.match(await page.locator('#preview').innerText(), /Пропадёт «Демон»/)
    await page.locator('#decline').tap()
    assert.ok(await ok.isDisabled())
    await cards.first().tap()
    await remove.tap()
    await ok.tap()
    assert.equal(await page.evaluate(() => window.removed), 6)
    await page.evaluate(() => window.duoChoice())
    await page.waitForTimeout(550)
    await cards.first().tap()
    await ok.tap()
    await page.touchscreen.tap(4, 4)
    assert.equal(await page.evaluate(() => window.checkMode()), 'upgrade')
    await page.locator('#askLeave').tap()
    await page.locator('#stay').tap()
    assert.ok(await page.locator('#ready').isVisible())
    console.log('Chromium: held touch, preview, change and deliberate confirmation OK')
  } finally {
    await page.close()
    assert.deepEqual(errors, [])
  }
}
