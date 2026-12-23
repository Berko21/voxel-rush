import { clamp, cos, max, PI, sin } from '../engine/math.js'

// The simulation owns the height of the jump, the shock wave and its safe sector.
// Use the same timers on both clients, without a separate animation clock.
export function poseChinazavr(draw, parts, e, yaw, k, elapsed) {
  const c = cos(yaw), s = sin(yaw)
  const walk = e.state === 'walk' ? sin(elapsed * 10 + e.phase) : 0
  const phase = e.state === 'jump' ? clamp(1 - e.time / .95, 0, 1) : 0
  const tuck = sin(PI * phase) ** 2
  const high = e.cycle === 2
  const impact = e.state === 'recover' ? clamp(e.time / .52, 0, 1) ** 2 : 0
  const bend = -.39 * impact + .16 * tuck
  const hip = parts.Body.y
  const thighLength = hip - parts.BootL.y
  // Move the hips back above the heels, keeping the soles on the ground.
  const crouch = impact * 1.01
  const rise = hip - thighLength * (1 - cos(crouch))
  const back = -thighLength * sin(crouch)
  const flash = max(0,e.blink) / k
  function place(part, x, y, z, tilt) {
    draw(part.mesh, e.x+k*(c*x+s*z), e.y+k*y, e.z+k*(c*z-s*x), yaw, k, false, tilt)
  }
  function torso(part, pitch) {
    const dy = part.y-hip
    const y = rise+cos(bend)*dy+sin(bend)*part.z+flash
    const z = back-sin(bend)*dy+cos(bend)*part.z
    place(part, part.x,y,z,pitch)
    return [y,z]
  }
  torso(parts.Body, bend)
  torso(parts.Head, bend*.5-.04-.15*tuck)
  for (const f of [-1,1]) {
    const side = f > 0 ? 'R' : 'L'
    const thigh = parts['Thigh'+side], boot = parts['Boot'+side]
    const leg = crouch + .44*walk*f + tuck*(1.14+.21*f)
    place(thigh, thigh.x,rise,back,leg)
    place(boot, boot.x, rise-thighLength*cos(leg), back+thighLength*sin(leg),
      -.6*tuck + .19*walk*f)

    const arm = parts['Arm'+side], glove = parts['Glove'+side]
    const angle = -.31*walk*f + (high ? 1.77 : 1.04)*tuck - .45*impact
    const [y,z] = torso(arm,angle)
    const length = arm.y-glove.y
    place(glove, glove.x, y-length*cos(angle), z+length*sin(angle),
      .43-.36*walk*f+(high ? 1.88 : 1.34)*tuck+.84*impact)
  }
}
