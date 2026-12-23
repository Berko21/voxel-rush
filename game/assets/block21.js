import { showDetails } from './district.js'
import { decodeBlock } from '../engine/glb.js'

let block

export async function loadBlock21(request = fetch) {
  try {
    const response = await request('/models/block21.glb')
    if (!response.ok) return false
    block = decodeBlock(await response.arrayBuffer(), 'Block21')
    return true
  } catch (error) {
    console.warn('Using built-in house 21', error)
    return false
  }
}

export function drawBlock21(draw, part, distance) {
  draw(block?.shell ?? part.fallback, part.x, 0, part.z)
  if (block && showDetails(distance)) draw(block.detail, part.x, 0, part.z)
}
