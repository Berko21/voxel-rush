// Static GLB 2.0 profile for pre-transformed meshes with opaque base colours.
// Rigid skins use node extras. No external buffers, textures or glTF animation tracks.
function check(ok) {
  if (!ok) throw Error('Unsupported or damaged static GLB')
}

function parse(bytes) {
  const view = new DataView(bytes)
  const u32 = (p) => view.getUint32(p, true)
  check(bytes.byteLength >= 28 && bytes.byteLength <= 8 * 1024 * 1024)
  check(u32(0) === 0x46546c67 && u32(4) === 2 && u32(8) === bytes.byteLength)
  const size = u32(12)
  const bin = 28 + size
  check(size % 4 === 0 && bin <= bytes.byteLength && u32(16) === 0x4e4f534a)
  check(u32(bin - 4) === 0x004e4942 && bin + u32(bin - 8) === bytes.byteLength)
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, size)))
  check(doc.asset.version === '2.0' && !doc.extensionsRequired?.length)
  check(doc.buffers.length === 1 && !doc.buffers[0].uri && !doc.animations?.length)
  check(doc.buffers[0].byteLength <= bytes.byteLength - bin)
  function accessor(id, position) {
    const a = doc.accessors[id]
    const buffer = doc.bufferViews[a.bufferView]
    const indexTypes = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }
    const Type = position ? Float32Array : indexTypes[a.componentType]
    check(position ? a.type === 'VEC3' && a.componentType === 5126 : a.type === 'SCALAR' && Type)
    check(!a.sparse && !a.normalized && buffer.buffer === 0 && !buffer.byteStride)
    const length = a.count * (position ? 3 : 1)
    const start = buffer.byteOffset ?? 0, offset = a.byteOffset ?? 0
    check([start, offset, a.count, buffer.byteLength].every((n) => Number.isSafeInteger(n) && n >= 0))
    check(start + buffer.byteLength <= doc.buffers[0].byteLength)
    check(offset + length * Type.BYTES_PER_ELEMENT <= buffer.byteLength)
    return new Type(bytes, bin + start + offset, length)
  }
  return { doc, accessor }
}

// Bake the cool key light and warm rim into flat face colours once, for both renderers.
function face(out, start, p, a, b, c, base, metal, luminous, actor) {
  const u = p[b] - p[a], v = p[b+1] - p[a+1], w = p[b+2] - p[a+2]
  const i = p[c] - p[a], j = p[c+1] - p[a+1], k = p[c+2] - p[a+2]
  const x = v*k - w*j, y = w*i - u*k, z = u*j - v*i
  const length = Math.hypot(x,y,z) || 1
  const key = Math.max(0, (-.46*x + .81*y + (actor ? -.36 : .36)*z) / length)
  const rim = Math.max(0, (.79*x + .46*y + (actor ? .40 : -.40)*z) / length) ** 4
  const spec = metal * 74 * key ** 12
  const f = luminous ? 1 : .52 + .66 * key
  const r = Math.min(255, base[0] * f + spec + rim * 72)
  const g = Math.min(255, base[1] * f + spec + rim * 30)
  const blue = Math.min(255, base[2] * f + spec + rim * 12 + 4)
  // glTF looks down -Z. The game looks down +Z with clockwise front faces.
  for (const index of [a, c, b]) {
    out[start++] = p[index]
    out[start++] = p[index+1]
    out[start++] = -p[index+2]
    out[start++] = r
    out[start++] = g
    out[start++] = blue
  }
}

function readParts(bytes, articulated) {
  const { doc, accessor } = parse(bytes)
  const groups = new Map()
  let count = 0
  for (const id of doc.scenes[doc.scene ?? 0].nodes) {
    const node = doc.nodes[id]
    check(!node.children?.length && node.skin == null && !node.matrix &&
      !node.scale && !node.rotation && (articulated || !node.translation))
    const key = articulated ? node.name : ''
    const pivot = node.translation ?? [0, 0, 0]
    check(typeof key === 'string' && pivot.length === 3 && pivot.every(Number.isFinite))
    if (articulated) check(!groups.has(key))
    if (!groups.has(key)) groups.set(key, { pivot, extras: node.extras, parts: [], count: 0 })
    const group = groups.get(key)
    for (const prim of doc.meshes[node.mesh].primitives) {
      check((prim.mode ?? 4) === 4 && !prim.targets)
      const pos = accessor(prim.attributes.POSITION, true)
      const idx = prim.indices == null ? null : accessor(prim.indices, false)
      const n = idx ? idx.length : pos.length / 3
      count += n
      check(n % 3 === 0 && count <= 300000 && pos.every(Number.isFinite))
      check(!idx || idx.every((i) => i < pos.length / 3))
      const mat = doc.materials?.[prim.material] ?? {}
      const pbr = mat.pbrMetallicRoughness ?? {}
      check(!pbr.baseColorTexture && (mat.alphaMode ?? 'OPAQUE') === 'OPAQUE')
      const rgb = (pbr.baseColorFactor ?? [1,1,1,1]).slice(0,3).map((v) => 255 * v ** (1/2.2))
      group.count += n
      group.parts.push({ pos, idx, n, mat, rgb, metal: pbr.metallicFactor ?? 1 })
    }
  }
  check(count > 0)
  return groups
}

const lights = new Set(['Phosphor', 'Scanner', 'Infrared', 'Hot', 'Sulphur', 'Embers', 'Rose', 'Lime'])

function bake({ parts, count }, tint, actor) {
  check(count > 0)
  const triangles = new Float32Array(count * 6)
  let at = 0
  for (const { pos, idx, n, mat, rgb, metal } of parts) {
    const base = mat.name === 'Suit' && tint != null ? [tint >> 16, (tint >> 8) & 255, tint & 255] : rgb
    const vertex = (j) => 3 * (idx ? idx[j] : j)
    const lit = lights.has(mat.name)
    for (let t = 0; t < n; t += 3) {
      face(triangles, at, pos, vertex(t), vertex(t+1), vertex(t+2), base, metal, lit, actor)
      at += 18
    }
  }
  return { triangles }
}

export function decodeGLB(bytes) {
  const group = readParts(bytes, false).get('')
  const cache = new Map()
  return (tint) => {
    if (!cache.has(tint)) cache.set(tint, bake(group, tint, false))
    return cache.get(tint)
  }
}

// Each root has a translated pivot, with local vertices already relative to it.
export function decodeActor(bytes, name, parts) {
  const groups = readParts(bytes, true)
  return parts.map((part) => {
    const group = groups.get(name + '.' + part)
    check(group)
    const [x, y, z] = group.pivot
    return { part, x, y, z: -z, mesh: { ...bake(group, null, true), part } }
  })
}

// Both layers use the lot origin, with no animated pivots or additional transforms.
export function decodeBlocks(bytes, names) {
  const groups = readParts(bytes, true)
  const blocks = new Map()
  function layer(name, key) {
    const group = groups.get(name + '.' + key)
    check(group && group.pivot.every(n => n === 0))
    return bake(group, null, false)
  }
  for (const name of names) {
    blocks.set(name, { shell: layer(name, 'Shell'), detail: layer(name, 'Detail') })
  }
  return blocks
}

export function decodeBlock(bytes, name) {
  return decodeBlocks(bytes, [name]).get(name)
}

// Rush rigid skin profile. The artist exports bind coordinates once per skeleton.
// Validate hierarchy before caching any GPU geometry. A mesh belongs to one joint.
export function decodeRig(bytes, select, required) {
  const layers = new Map(), cache = new Map()
  const groups = readParts(bytes,true)
  const meta = [...groups.values()].filter(group => group.extras?.rushRig)
  check(meta.length === 1)
  const spec = JSON.parse(meta[0].extras.rushRig)
  const pivots = Object.create(null), order = [], bindings = []
  for (const [key,[parent,...pivot]] of Object.entries(spec)) {
    check(/^[A-Za-z][A-Za-z0-9]*$/.test(key) && (order.length ? !!pivots[parent] : parent === ''))
    check(order.length < 96 && pivot.length === 3 && pivot.every(Number.isFinite))
    pivots[key] = pivot
    order.push([key,parent,pivot])
  }
  for (const [name,group] of groups) {
    const bone = group.extras?.rushBone
    check(pivots[bone] && group.pivot.every(n => n === 0))
    const key = select(name,bone)
    if (!layers.has(key)) {
      layers.set(key,{count:0,parts:[],bone})
      bindings.push([key,bone])
    }
    const layer = layers.get(key)
    check(bone === layer.bone)
    layer.count += group.count
    layer.parts.push(...group.parts)
  }
  check(required.every(k => pivots[k]))
  const rig = {pivots,order,bindings}
  return tint => {
    if (!cache.has(tint)) {
      const model = Object.create(null)
      for (const [key,layer] of layers) model[key] = bake(layer,tint,false)
      model.rig = rig
      cache.set(tint,model)
    }
    return cache.get(tint)
  }
}
