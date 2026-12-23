import { clamp, cos, max, PI, sin } from '../engine/math.js'
import { leapProgress } from '../bosses/bali.js'

// The simulation owns world position, height and the impact point. Derive all
// local poses from replicated timers so a guest can join halfway through a leap.
export function poseBali(draw, parts, e, yaw, scale, elapsed) {
  const c = cos(yaw), s = sin(yaw)
  const step = e.state === 'walk' ? sin(elapsed * 8 + e.phase) : 0
  const leaping = e.state === 'leap'
  const flight = leaping ? leapProgress(e.time) : 0
  const air = sin(PI * flight)
  const tuck = air * air
  const preload = leaping ? clamp((1.15-e.time)/(.22*1.15),0,1) * clamp(1-flight*5,0,1) : 0
  const recovery = e.state === 'recover' ? clamp(e.time/.83,0,1) : 0
  const impact = recovery ** 3
  const crouch = .87*preload + 1.06*impact
  const lean = -.36*crouch - .12*air
  const hip = parts.Body.y
  const thigh = hip-parts.BootL.y
  const height = hip - thigh*(1-cos(crouch))
  const shift = -thigh*sin(crouch)
  const flash = max(0,e.blink)/scale

  function place(p, y, z, tilt) {
    draw(p.mesh, e.x+scale*(c*p.x+s*z), e.y+scale*y,
      e.z+scale*(c*z-s*p.x), yaw, scale, false, tilt)
  }
  function torso(p, tilt) {
    const y = height+flash+cos(lean)*(p.y-hip)+sin(lean)*p.z
    const z = shift-sin(lean)*(p.y-hip)+cos(lean)*p.z
    place(p,y,z,tilt)
    return [y,z]
  }
  torso(parts.Body,lean)
  const headAngle = .42*lean - .16*air
  const [headY,headZ] = torso(parts.Head,headAngle)
  // Anchor the curls to the head. The tips trail on ascent and settle after impact.
  const hair = parts.Hair
  const dy = hair.y-parts.Head.y, dz = hair.z-parts.Head.z
  const trail = .49*air + .13*recovery*sin(PI*recovery) + .023*(1+step)
  place(hair, headY+cos(headAngle)*dy+sin(headAngle)*dz,
    headZ-sin(headAngle)*dy+cos(headAngle)*dz, lean-trail)
  for (const f of [-1,1]) {
    const side = f > 0 ? 'R' : 'L'
    const leg = parts['Thigh'+side], boot = parts['Boot'+side]
    // Keep both heels planted during compression.
    const stride = f*step
    const knee = crouch + .33*stride + (1.02+.13*f)*tuck
    place(leg,height,shift,knee)
    place(boot,height-thigh*cos(knee),shift+thigh*sin(knee),.17*stride-.68*tuck)
    const arm = parts['Arm'+side], fore = parts['Fore'+side]
    const swing = -.26*stride - .68*preload + 1.48*air + .26*impact
    const [y,z] = torso(arm,swing)
    const length = arm.y-fore.y
    place(fore,y-length*cos(swing),z+length*sin(swing),.54-.28*stride-.77*preload+1.61*air+.47*impact)
  }
}
