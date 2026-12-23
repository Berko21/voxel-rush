// Offline bridge between JS terrain and the editable Blender overview.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createClient } from '../tests/client.mjs'

const { get } = await createClient()
const { city, chunks } = get('maps/city')
async function local(url) {
  const bytes = readFileSync('public' + url)
  return { ok: true, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }
}
if (!await get('assets/district').loadDistrict(local) || !await get('assets/block21').loadBlock21(local))
  throw Error('Rebuild the city models before rendering')

const jobs = [], buffers = []
for (const { x, z, id, sign, kind } of chunks) {
  const name = String(id).padStart(2, '0') + ' ' + (sign || kind || 'Park')
  // Keep the close-up geometry from this lot. Exclude the sky and distant backdrop.
  city((mesh, a, _, c) => {
    if (a !== x || c !== z) return
    const data = mesh.triangles || mesh
    jobs.push({ name, x, z, count: data.length, size: mesh.triangles ? 3 : 4 })
    buffers.push(Buffer.from(data.buffer, data.byteOffset, data.byteLength))
  }, { x: x - 4, z: z - 9, yaw: 0, pitch: 0 })
}
mkdirSync('work', { recursive: true })
writeFileSync('work/citydata.json', JSON.stringify(jobs))
writeFileSync('work/citydata.bin', Buffer.concat(buffers))
