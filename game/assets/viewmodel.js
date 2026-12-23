import { decodeGLB } from '../engine/glb.js'
import { paint, weapons } from './models.js'

const assets = ['/models/ash.glb', '/models/frost.glb']
const rifles = []

// Resolve each slot independently so one missing asset never blocks the other.
export async function loadViewModel(slot = 0) {
  if (!assets[slot]) return false
  try {
    const response = await fetch(assets[slot])
    if (!response.ok) throw Error('GLB HTTP ' + response.status)
    rifles[slot] = decodeGLB(await response.arrayBuffer())
    return true
  } catch (error) {
    console.warn('Using built-in rifle', assets[slot], error)
    return false
  }
}

export function preloadRifles() {
  assets.forEach((_, slot) => void loadViewModel(slot))
}

export function viewModel(slot, skin) {
  return rifles[slot]?.(paint[skin]) ?? weapons[skin][slot]
}
