import { atan2, clamp, cos, hypot, max, PI, sin } from '../engine/math.js'

// Use the attack timers from the simulation for both the host and the guest.
export function poseKirillitsa(draw, parts, e, yaw, k, elapsed) {
  const c = cos(yaw), s = sin(yaw)
  const walk = e.state === 'walk' ? sin(elapsed * 12 + e.phase) : 0
  const lift = max(0, e.blink) / k
  const phase = clamp(1 - e.swing / .31, 0, 1)
  const swing = e.swing > 0 ? sin(phase * PI) : 0
  const windup = e.state === 'swing' ? clamp((.82 - e.time) / .3, 0, 1) : 0
  const water = e.state === 'jet' ? 1 : e.state === 'jetWarn' ? clamp((.83-e.time)/.36,0,1) : 0
  // A freshly spawned boss has no target yet.
  const slope = water ? ((e.ty ?? 1) - 1.58) / max(.1, hypot(e.tx-e.x, e.tz-e.z)) : 0
  const mix = (a,b) => a + water * (b-a)
  function at(x,y,z) {
    return [e.x+k*(c*x+s*z), e.y+k*y, e.z+k*(c*z-s*x)]
  }
  function segment(part, start, end, length) {
    const x=end[0]-start[0], y=end[1]-start[1], z=end[2]-start[2]
    draw(part.mesh, ...at(...start), yaw+atan2(x,z), k, false,
      atan2(hypot(x,z),-y), k*hypot(x,y,z)/length)
  }
  draw(parts.Body.mesh, ...at(0,parts.Body.y+lift,0), yaw,k)
  draw(parts.Head.mesh, ...at(0,parts.Head.y+lift,0), yaw,k,false, -.045+.028*walk-.05*windup)

  // Move the pipe from the side to the centre line for the jet. Its bore follows
  // shootAt's trajectory, including the height of a jumping player.
  const aiming = .641 / max(1, 1.75*Math.abs(slope))
  let arc = .66 + windup*.57
  if (e.swing > 0) arc = phase < .7 ? 1.23 - 2.35*phase/.7 : -1.12 + 1.78*(phase-.7)/.3
  const angle = mix(arc,0)
  const pitch = mix(.51 + .065*walk + .21*windup - .59*swing,atan2(slope,1))
  const right = [
    mix(.607 + .12*windup - .55*swing,0),
    mix(1.02 + .045*walk + .421*windup + .087*swing + lift,1.58/k+aiming*slope),
    mix(.486 - .06*walk - .224*windup + .291*swing,aiming),
  ]
  for (const f of [-1,1]) {
    const side = f === 1 ? 'R' : 'L'
    const leg = parts['Leg'+side], upper = parts['Upper'+side], fore = parts['Fore'+side]
    const hand = parts['Hand'+side]
    draw(leg.mesh,...at(leg.x,leg.y,leg.z),yaw,k,false,.46*f*walk)
    const start = [upper.x,upper.y+lift,upper.z]
    const end = f === 1 ? right : [
      mix(-.635 - .104*swing,-.115),
      mix(.831 - .098*walk + .184*windup + lift,right[1]-.089+.216*aiming/.641*slope),
      mix(.277+.196*walk,aiming*.857/.641),
    ]
    const elbow = [start[0]*1.17, start[1]-.416+.242*windup*(f===1 ? 1 : 0),
      .026+.108*walk*f+.214*water+.11*swing]
    segment(upper,start,elbow,upper.y-fore.y)
    segment(fore,elbow,end,fore.y-hand.y)
    draw(hand.mesh,...at(...end),yaw+(f===1 ? angle : -.14),k,false,f===1 ? pitch : .14)
  }
  draw(parts.Pipe.mesh,...at(...right),yaw+angle,k,false,pitch)
}
