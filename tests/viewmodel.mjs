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
