import { decodeActor } from '../engine/glb.js'

const definitions = [
  ['runner', ['Body', 'LegL', 'LegR', 'ArmL', 'ArmR']],
  ['drone', ['Body', 'FanL', 'FanR']],
  ['shooter', ['Body', 'LegL', 'LegR', 'Weapon']],
]
const actors = []

export async function loadNPC(type, request = fetch) {
  const [name, parts] = definitions[type]
  try {
    const response = await request('/models/' + name + '.glb')
    if (!response.ok) return false
    actors[type] = decodeActor(await response.arrayBuffer(), name, parts)
    return true
  } catch (error) {
    console.warn('Using built-in ' + name, error)
    return false
  }
}

export function preloadNPCs() {
  definitions.forEach((_, type) => void loadNPC(type))
}

// Pose only local meshes. Simulation, target locking and the warning line stay independent.
export function drawNPC(draw, e, yaw, scale, elapsed) {
  const parts = actors[e.type]
  if (!parts) return false
  // Include reaching arms, both rotors and the barrel. Warnings are drawn separately.
  const center = e.y + (e.type === 1 ? 0 : scale)
  if (draw.inView && !draw.inView(e.x, center, e.z, 1.75 * scale)) return true
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const step = e.state === 'walk' ? Math.sin(elapsed * 10 + e.phase) : 0
  const lift = Math.max(0, e.blink)
  for (const { part, mesh, x, y, z } of parts) {
    let angle = yaw, pitch = 0, rise = lift
    const side = part.endsWith('L') ? -1 : 1
    switch (part) {
      case 'LegL':
      case 'LegR':
        pitch = step * side * (e.type === 0 ? .38 : .24)
        rise = Math.max(0, .055 * Math.cos(elapsed * 10 + e.phase) * side) * Math.abs(step)
        break
      case 'ArmL':
      case 'ArmR':
        pitch = .14 - step * side * .31 + (side > 0 ? .12 : -.12)
        if (e.swing > 0) pitch += Math.sin(Math.PI * e.swing / .24) * .65
        break
      case 'FanL':
      case 'FanR':
        angle += side * elapsed * 22
        break
      case 'Weapon':
        if (e.swing > 0) pitch = .14 * Math.sin(Math.PI * e.swing / .16)
        else if (e.state !== 'aim') pitch = -.17 + step * .038
        break
    }
    draw(mesh, e.x + scale * (c*x + s*z), e.y + scale*y + rise,
      e.z + scale * (c*z - s*x), angle, scale, false, pitch)
  }
  return true
}
