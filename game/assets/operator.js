import { add, at, drawPose, frame, mix, point, pose, rotation, solveChain } from '../engine/rig.js'

const { sin, cos, min, max, hypot, exp, PI } = Math
const clamp = n => min(1,max(0,n))
const tracks = new WeakMap()

// Key tracks by the match owner. Remote snapshots and helper objects can be replaced.
export function locomotion(owner,key,time,x,y,z,yaw,down) {
  if (!owner) return {}
  if (!tracks.has(owner)) tracks.set(owner,new Map())
  const list = tracks.get(owner)
  let a = list.get(key)
  if (!a || time<a.time || time-a.time>.45 || hypot(x-a.x,z-a.z)>5) {
    a = {time,x,y,z,phase:0,speed:0,forward:0,side:0,air:0,land:0,fall:down?1:0}
    list.set(key,a)
  }
  const dt = time-a.time
  if (dt>0) {
    const dx=x-a.x,dz=z-a.z,d=hypot(dx,dz),f=1-exp(-dt*13)
    const speed=min(9,d/dt)
    a.speed+=(speed-a.speed)*f
    if (d>.0001) {
      a.forward+=((dx*sin(yaw)+dz*cos(yaw))/d-a.forward)*f
      a.side+=((dx*cos(yaw)-dz*sin(yaw))/d-a.side)*f
    }
    a.phase+=min(.18,dt)*(4+1.72*a.speed)
    a.air+=((y>.035?1:0)-a.air)*f
    a.land=a.y>.001 && y<=.001 ? 1 : max(0,a.land-dt*5.8)
    a.fall+=((down?1:0)-a.fall)*(1-exp(-dt*10))
    Object.assign(a,{x,y,z,time})
  }
  return a
}

export function step(t,a,b) {
  const x=clamp((t-a)/(b-a))
  return x*x*(3-2*x)
}

export function heroPose(rig,state) {
  const {time=0,phase=0,speed=0,forward=1,side=0,air=0,land=0,
    down=false,fall=down?1:0,kick=0,reload=0,pitch=0,toss=0,help=0}=state
  const run=clamp(speed/6),stride=clamp(speed/1.8)*(1-air)
  const beat=sin(phase),swing=stride*beat,breath=sin(time*2.7)
  const load=sin(PI*reload),duck=sin(PI*land)
  const travel=1-fall
  const lean=-.17*run-.22*duck-.70*fall-.32*help
  const aim=max(-.58,min(.58,pitch))
  const bend = .085*duck + .11*help
  const channels={
    Root:[0,0,0,0,travel*(.005*breath-stride*(.018+.093*beat*beat)-bend)-.4*fall,0],
    Pelvis:[0,.13*swing,.042*swing],
    Spine:[lean,-.13*swing,-.042*swing],
    Body:[.018*breath+.22*aim-.04*kick,0,-.07*side*run],
    Neck:[-.75*lean+.35*aim],
    Head:[.26*aim,.035*sin(time*1.46)*(1-stride)],
    Weapon:[-.94*lean+.62*aim+.08*kick+.12*load-.36*help,-.41*load,.3*load,
      .024*swing,.025*breath-.022*run-.04*load,-.073*kick-.04*load],
    Magazine:[.18*load,0,0,.08*load,-.23*load**4,.02*load],
  }
  const m=pose(rig,channels),p=rig.pivots
  for (const [k,s] of [['L',-1],['R',1]]) {
    // The stance foot stays on the ground while its partner clears the floor.
    const hip='Hip'+k,knee='Knee'+k,foot='Foot'+k
    const lift=max(0,s*cos(phase))*stride
    const stepLength=s*swing*(.18+.148*run)
    const footGoal=add(p[foot],[side*stepLength,.18*lift+air*(.16+s*.065),
      forward*stepLength+.21*s*air])
    const folded=add(p[foot],[s*.045,.085,.052+.07*s*swing])
    const [thigh,shin,ankle]=solveChain(p[hip],p[knee],p[foot],point(m.Pelvis,p[hip]),
      mix(footGoal,folded,fall),[s*.12,0,1])
    m[hip]=thigh
    m[knee]=shin
    m[foot]=at(rotation(-.42*lift-.27*air-1.54*fall),p[foot],ankle)
    m['Toe'+k]=m[foot]
    const upper='Arm'+k,lower='Elbow'+k,hand='Hand'+k
    const start=point(m[upper],p[upper])
    let grip=point(m.Weapon,p[s<0?'Grip':'Front'])
    if (s>0) {
      grip=mix(grip,point(m.Magazine,p.Load),step(reload,.05,.24)-step(reload,.75,.96))
      grip=mix(grip,point(m.Weapon,p.Support),fall)
      grip=mix(grip,point(m.Body,[.33,.94,.49]),help)
      const wind=step(toss,0,.24)-step(toss,.25,.52)
      const release=step(toss,.23,.52)-step(toss,.6,1)
      grip=mix(grip,point(m.Body,[.45,1.75,-.12]),wind)
      grip=mix(grip,point(m.Body,[.27,1.52,.69]),release)
    }
    const [arm,forearm,wrist]=solveChain(p[upper],p[lower],p[hand],start,grip,[s*.45,-1,-.38])
    m[upper]=arm
    m[lower]=forearm
    m[hand]=at(rotation(.12*load,0,s*.18*load),p[hand],wrist)
  }
  return m
}

export function animateHero(draw,model,x,y,z,yaw,state) {
  const m=heroPose(model.rig,state)
  drawPose(draw,model,m,frame(x,y,z,yaw),false,
    key => state.down ? key==='Rifle' || key==='Magazine' : key==='Rescue')
}
