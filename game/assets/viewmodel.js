import { decodeGLB, decodeRig } from '../engine/glb.js'
import { paint, weapons } from './models.js'

const assets = ['/models/ash.glb', '/models/frost.glb']
const rifles = []

// Resolve each slot independently so one missing asset never blocks the other.
export async function loadViewModel(slot = 0) {
  if (!assets[slot]) return false
  try {
    const response = await fetch(assets[slot])
    if (!response.ok) throw Error('GLB HTTP ' + response.status)
    const bytes = await response.arrayBuffer()
    const whole = decodeGLB(bytes)
    if (slot === 0) {
      const layers = decodeRig(bytes, (name,bone) => name.startsWith('09 ') ? 'RearCuff' : bone,
        ['Receiver','Mag','Bolt','Sleeve','Palm','Trigger','Thumb','Index','Finger0','Finger1','Finger2','Finger3'])
      rifles[0] = tint => {
        const mesh = whole(tint)
        mesh.reload ??= layers(tint)
        return mesh
      }
    } else rifles[slot] = whole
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
