import { atan2, cos, hypot, max, min, PI, sin } from '../engine/math.js'

// Local X right, Y up, Z forward. The two arm segments in Blender point down.
// The boulder uses world units, so keep its handholds independent of visual scale.
export function poseErnarius(draw, parts, e, yaw, k, elapsed, stone) {
  const c = cos(yaw), s = sin(yaw)
  const step = sin(elapsed * (e.state === 'dash' ? 16 : 9) + e.phase)
  const walk = e.state === 'walk' || e.state === 'dash' ? step : 0
  const punch = e.swing > 0 ? sin(PI * min(1, e.swing / .31)) : 0
  const follow = e.state === 'recover' && e.time > .49 ? (e.time - .49) / .42 : 0
  const bend = stone ? -.52 + .72 * min(1, stone.lift * 1.65) :
    e.state === 'dashWarn' ? -.21 : e.state === 'dash' ? -.38 : -.12 * punch + .2 * follow
  const dip = stone ? .16 * (1 - stone.lift) : e.state === 'dashWarn' ? .105 : 0
  const hip = parts.Body.y
  const rise = hip - dip + max(0, e.blink) / k
  const point = (x,y,z) => [
    e.x + k*(c*x + s*z),
    e.y + k*y,
    e.z + k*(c*z - s*x),
  ]
  function pivot(part) {
    const dy = part.y - hip
    return [part.x, rise + cos(bend)*dy + sin(bend)*part.z, cos(bend)*part.z - sin(bend)*dy]
  }
  function segment(part, start, end, length) {
    const x = end[0] - start[0], y = end[1] - start[1], z = end[2] - start[2]
    const pitch = atan2(hypot(x,z), -y)
    draw(part.mesh, ...point(...start), yaw + atan2(x,z), k, false, pitch, k*hypot(x,y,z)/length)
  }
  draw(parts.Body.mesh, ...point(0,rise,0), yaw, k, false, bend)
  draw(parts.Head.mesh, ...point(...pivot(parts.Head)), yaw, k, false, bend*.43 - .075)

  for (const f of [-1,1]) {
    const side = f === 1 ? 'R' : 'L'
    const leg = parts['Leg'+side]
    const upper = parts['Upper'+side], fore = parts['Fore'+side], fist = parts['Fist'+side]
    const stride = f * walk
    draw(leg.mesh, ...point(leg.x, hip - dip, leg.z), yaw, k, false, stride*.35, k*(1-dip/hip))
    const shoulder = pivot(upper)
    const hit = f === 1 ? punch : 0
    const windup = e.state === 'swing' && f === 1
    const hand = [
      f * (.916 - .37*hit),
      .59 + .084*stride + .76*hit + (windup ? .52 : 0),
      .376 - .22*stride + .83*hit + (e.state === 'dash' ? .53 : 0),
    ]
    if (stone) {
      hand[0] = f*.97/k
      hand[1] = (stone.y-.13)/k
      hand[2] = stone.z/k
    } else if (follow) {
      hand[0] += (f*.97/k - hand[0])*follow
      hand[1] += (3.86/k - hand[1])*follow
      hand[2] += (1.16/k - hand[2])*follow + .59*sin(PI*follow)
    }
    // Bend the elbow out and back when the hands move in towards the chest.
    const dx = hand[0]-shoulder[0], dy = hand[1]-shoulder[1], dz = hand[2]-shoulder[2]
    const upperLength = upper.y-fore.y, foreLength = fore.y-fist.y
    const reach = hypot(dx,dy,dz)
    const bow = sqrtBend(reach, upperLength+foreLength)
    const elbow = [
      shoulder[0] + dx*.52 + f*.68*bow,
      shoulder[1] + dy*.52 - .72*bow*dz/reach,
      shoulder[2] + dz*.52 + .72*bow*dy/reach,
    ]
    segment(upper, shoulder, elbow, upperLength)
    segment(fore, elbow, hand, foreLength)
    draw(fist.mesh, ...point(...hand), yaw - f*(stone ? .46 : .12), k, false, .12+.31*hit)
  }
}

function sqrtBend(distance, length) {
  return Math.sqrt(max(0, length*length - distance*distance))*.5
}
