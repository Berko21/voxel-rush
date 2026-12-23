import { decodeGLB } from '../engine/glb.js'
import { paint, weapons } from './models.js'

let ash
export async function loadViewModel() {
  try {
    const response = await fetch('/models/ash.glb')
    if (!response.ok) throw Error('GLB HTTP ' + response.status)
    ash = decodeGLB(await response.arrayBuffer())
    return true
  } catch (error) {
    console.warn('Using built-in rifle', error)
    return false
  }
}

export function viewModel(slot, skin) {
  return slot === 0 && ash ? ash(paint[skin]) : weapons[skin][slot]
}
