import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createClient } from './client.mjs'

const { get } = await createClient()
const { decodeGLB } = get('engine/glb')
const bytes = readFileSync('public/models/ash.glb')
const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)
const mesh = decodeGLB(data)
const amber = mesh(0xff8326)
assert.equal(mesh(0xff8326), amber)
assert.notDeepEqual(mesh(0x38eaff).triangles, amber.triangles)
assert.equal(amber.triangles.length % 18, 0)
assert(amber.triangles.length > 0 && amber.triangles.length < 18 * 10000)
assert(amber.triangles.every(Number.isFinite))
assert.throws(() => decodeGLB(data.slice(0, -8)))
assert.throws(() => decodeGLB(new ArrayBuffer(64)))
console.log('GLB, palette, cache and invalid input OK', amber.triangles.length / 18, 'triangles')

// Check async delivery, failure recovery and switching away from the rifle.
const { viewModel } = get('assets/viewmodel')
const { weapons } = get('assets/models')
assert.equal(viewModel(0, 0), weapons[0][0])
let valid = false
let frost
const client = await createClient({
  console: { warn() {} },
  fetch: async (url) => {
    if (url === '/models/hero.glb') {
      const file = readFileSync('public/models/hero.glb')
      return { ok: true, arrayBuffer: async () => file.buffer.slice(file.byteOffset,file.byteOffset+file.length) }
    }
    if (url === '/models/frost.glb') return { ok: !!frost, arrayBuffer: async () => frost }
    assert.equal(url, '/models/ash.glb')
    return { ok: true, arrayBuffer: async () => valid ? data : data.slice(0, 12) }
  },
  window: { addEventListener() {} },
})
const models = client.get('assets/viewmodel')
const original = client.get('assets/models').weapons
assert.equal(await models.loadViewModel(), false)
assert.equal(models.viewModel(0, 0), original[0][0])
valid = true
assert.equal(await models.loadViewModel(), true)
assert.equal(await models.loadViewModel(1), false)
assert.equal(models.viewModel(1, 0), original[0][1])
assert.equal(models.viewModel(0, 0).triangles.length, amber.triangles.length)
const m4 = readFileSync('public/models/frost.glb')
frost = m4.buffer.slice(m4.byteOffset, m4.byteOffset + m4.length)
assert.equal(await models.loadViewModel(1), true)
const frostMesh = models.viewModel(1, 0)
assert.notDeepEqual(frostMesh.triangles, amber.triangles)
assert.notDeepEqual(frostMesh.triangles, models.viewModel(1, 1).triangles)
assert(frostMesh.triangles.length < 18 * 10000 && frostMesh.triangles.every(Number.isFinite))
for (let i = 0; i < 4; i++) {
  assert.equal(models.viewModel(0, i).triangles.length, amber.triangles.length)
  assert.equal(models.viewModel(1, i).triangles.length, frostMesh.triangles.length)
  for (let slot = 2; slot < 4; slot++) assert.equal(models.viewModel(slot, i), original[i][slot])
}

// Render the actual weapon at rest, including face culling. Keep the reticle clear.
let pixels
const ctx = {
  createImageData(width, height) {
    return { data: new Uint8ClampedArray(width * height * 4) }
  },
  putImageData(img) { pixels = new Uint32Array(img.data.buffer) },
}
client.document.createElement = () => ({ style: {}, getContext: (name) => name === '2d' ? ctx : null })
const root = { clientWidth: 640, clientHeight: 360, style: {}, replaceChildren() {}, append() {} }
const render = client.get('engine/graphics').renderer(root)
render.begin(0, 0, 0, 0, 0)
assert(render.draw.inView(0, 0, 5, 1.75))
assert(render.draw.inView(0, 0, -1, 1.75))
assert(!render.draw.inView(0, 0, -5, 1.75))
assert(!render.draw.inView(30, 0, 5, 1.75))
render.begin(0, 0, 0, Math.PI / 2, 0)
assert(render.draw.inView(5, 0, 0, 1.75))
for (const slot of [0, 1]) {
  for (const kick of [0, 1]) {
    render.begin(0, 0, 0, 0, 0)
    render.weapon()
    render.draw(models.viewModel(slot, 0), .251, -.237, .66 - kick * .065, -.16, 1, true, .08 + kick * .043)
    render.end()
    assert.equal(pixels[180 * 640 + 320], 0)
    const filled = pixels.filter(Boolean).length / pixels.length
    assert(filled > .04 && filled < .25)
  }
}
console.log('Fallback, weapon slots, four skins, CPU rendering and clear reticle OK')

const { loadHero, drawHero } = client.get('assets/hero')
assert(await loadHero())
for (const down of [false,true]) {
  const calls = []
  drawHero((...args)=>calls.push(args),0,0,0,4,0,down)
  assert.equal(calls.length,down ? 3 : 5)
  assert(calls.every(([m])=>m.triangles.every(Number.isFinite)))
}
const layers = models.viewModel(0,0).reload
assert.equal(layers.body.triangles.length + layers.arm.triangles.length +
  layers.mag.triangles.length,amber.triangles.length)
assert(!frostMesh.reload)
const { reloadAK } = client.get('assets/shooting')
for (const t of [0,.27,.49,.72,1]) {
  const calls = []
  render.begin(0,0,0,0,0)
  render.weapon()
  reloadAK((...args)=>{ calls.push(args); render.draw(...args) },layers,t,.251,-.237,.66,-.16,.08)
  render.end()
  assert.equal(calls.length,3)
  assert(calls.every(([,x,y,z])=>[x,y,z].every(Number.isFinite)))
  assert(pixels.some(Boolean))
  if (t === .49) assert(calls[1][2] < calls[0][2] - .5)
  if (t === 0 || t === 1) assert(calls.every(([,x,y,z])=>x===.251 && y===-.237 && z===.66))
}
console.log('Hero, rescue pose and AK reload phases OK')
