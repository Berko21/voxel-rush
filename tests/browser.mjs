import { desktopMouse } from './browser-mouse.mjs'
import { nightCity } from './browser-night.mjs'
import { mobileRig } from './browser-rig.mjs'
import { mobileRewards } from './browser-perks.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { unstable_dev as startWorker } from 'wrangler'

const config = 'dist/server/wrangler.json'
const state = mkdtempSync(join(tmpdir(), 'voxel-test-'))
const errors = []
let worker, browser

async function player(url, name) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.setDefaultTimeout(15000)
  // Exercise the server relay deterministically, without external STUN traffic.
  await page.addInitScript(() => { window.RTCPeerConnection = undefined })
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + new URL(r.url()).pathname)
  })
  page.on('console', msg => {
    if (msg.text().includes('Using built-in')) errors.push(msg.text())
  })
  await page.goto(url)
  await page.locator('#embers b').first().waitFor({ state: 'attached' })
  await page.locator('#nick').fill(name)
  return page
}

try {
  for (const file of readdirSync('drizzle').filter(f => f.endsWith('.sql')).sort()) {
    execFileSync(process.execPath, [
      'node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'DB', '--local',
      '--config', config, '--persist-to', state, '--file', join('drizzle', file),
    ], { stdio: 'inherit' })
  }
  worker = await startWorker('dist/server/index.js', {
    ip: '127.0.0.1', port: 0, inspectorPort: 0, local: true, config, persistTo: state,
    experimental: { disableExperimentalWarning: true, watch: false, disableDevRegistry: true },
  })
  const url = 'http://127.0.0.1:' + worker.port
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN || undefined })
  await desktopMouse(browser,url)
  await nightCity(browser,url)
  await mobileRig(browser,url)
  await mobileRewards(browser, url)
  const host = await player(url, 'Host')
  await host.locator('#collection').click()
  assert.equal(await host.locator('#recipes article').count(), 33)
  await host.locator('#tab3').click()
  assert.equal(await host.locator('#recipes .mystery').count(), 6)
  await host.locator('#close').click()
  const models = readdirSync('public/models').filter(f => f.endsWith('.glb')).sort()
  assert.ok(models.length > 0)
  await host.waitForFunction(names => names.every(name =>
    performance.getEntriesByName(location.origin + '/models/' + name).length > 0
  ), models)
  const scores = host.waitForResponse(r => r.url() === url + '/api/scores' && r.ok())
  await host.locator('#start').click()
  await scores
  await host.locator('#hud').waitFor()
  await host.locator('#screen canvas').first().waitFor()
  await host.keyboard.press('p')
  await host.locator('#resume').click()
  await host.locator('#hud').waitFor()
  await host.keyboard.press('p')
  await host.locator('#exit').click()
  console.log('Chromium: GLB downloads, solo, scores API, pause and resume OK')

  const guest = await player(url, 'Guest')
  for (const [page, skin] of [[host, 1], [guest, 2]]) {
    await page.locator('#duo').click()
    await page.locator('[data-skin="' + skin + '"]').click()
  }
  await host.locator('#create').click()
  const code = await host.locator('#code').innerText()
  assert.match(code, /^[0-9A-F]{8}$/)
  await guest.locator('#roomcode').fill(code)
  await guest.locator('#join').click()
  await host.locator('#begin').waitFor()
  assert.match(await host.locator('#who').innerText(), /Guest · Яд/)
  assert.match(await guest.locator('#who').innerText(), /Host · Лёд/)
  await host.locator('#begin').click()
  for (const [page, nick] of [[host, 'Guest'], [guest, 'Host']]) {
    await page.locator('#hud').waitFor()
    await page.locator('#partner').filter({ hasText: nick }).waitFor()
  }
  if (process.env.DUO_SOCKET === '1') {
    for (const page of [host, guest])
      await page.locator('#network').filter({ hasText: '· WS ·' }).waitFor()
  }
  assert.deepEqual(errors, [])
  console.log('Chromium: two profiles, room, relay, both players in battle OK')
} finally {
  if (errors.length) console.error(errors)
  await browser?.close()
  await worker?.stop()
  rmSync(state, { recursive: true, force: true })
}
