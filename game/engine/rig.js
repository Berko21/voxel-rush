// Column-major rigid transforms. Bind vertices and pivots are in model space.
// Positive pitch lifts the muzzle (+Z), positive yaw turns it right (+X).
const { cos, sin, hypot, max, min, sqrt } = Math
export const identity = [1,0,0, 0,1,0, 0,0,1, 0,0,0]
export const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const mul = (a,s) => [a[0]*s,a[1]*s,a[2]*s]
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit = a => mul(a,1/max(1e-8,hypot(...a)))
export const mix = (a,b,f) => add(a,mul(sub(b,a),f))
export function point(m,[x,y,z]) {
  return [m[0]*x+m[3]*y+m[6]*z+m[9],m[1]*x+m[4]*y+m[7]*z+m[10],m[2]*x+m[5]*y+m[8]*z+m[11]]
}
export function compose(a,b) {
  const m = Array(12)
  for (let j=0;j<12;j+=3) {
    for (let i=0;i<3;i++)
      m[j+i] = a[i]*b[j]+a[i+3]*b[j+1]+a[i+6]*b[j+2]+(j===9 ? a[i+9] : 0)
  }
  return m
}
export function rotation(pitch=0,yaw=0,roll=0) {
  const c=cos(yaw),s=sin(yaw),t=cos(pitch),u=sin(pitch),p=cos(roll),q=sin(roll)
  return [c*p-s*u*q,t*q,-s*p-c*u*q, -c*q-s*u*p,t*p,s*q-c*u*p, s*t,u,c*t,0,0,0]
}
export function at(m,from,to) {
  const delta = sub(to,point(m,from))
  m[9]+=delta[0]; m[10]+=delta[1]; m[11]+=delta[2]
  return m
}
export function frame(x,y,z,yaw,tilt=0) {
  const m = rotation(tilt,yaw)
  m[9]=x; m[10]=y; m[11]=z
  return m
}

// Rotate the bind segment to the target by the shortest arc, keeping its length.
export function aim(a,b,start,end) {
  const u=unit(sub(b,a)),v=unit(sub(end,start))
  let axis=cross(u,v)
  const c=max(-1,min(1,dot(u,v))),s=hypot(...axis)
  if (s<1e-7) {
    if (c>=0) return at(identity.slice(),a,start)
    axis=cross(u,Math.abs(u[0])<.9 ? [1,0,0] : [0,1,0])
  }
  const [x,y,z]=unit(axis),k=1-c
  return at([c+x*x*k,y*x*k+z*s,z*x*k-y*s, x*y*k-z*s,c+y*y*k,z*y*k+x*s,
    x*z*k+y*s,y*z*k-x*s,c+z*z*k,0,0,0],a,start)
}

// Two rigid links with an elbow pole. Clamp unreachable grips instead of stretching.
export function solveChain(a,b,c,start,target,pole) {
  const l=hypot(...sub(b,a)),r=hypot(...sub(c,b))
  const delta=sub(target,start),len=hypot(...delta)
  const d=max(Math.abs(l-r)+1e-6,min(len,l+r-1e-6))
  const u=len<1e-7 ? [0,0,1] : unit(delta)
  let side=sub(pole,mul(u,dot(u,pole)))
  if (hypot(...side)<1e-6) side=cross(u,Math.abs(u[0])<.9 ? [1,0,0] : [0,1,0])
  const f=(l*l-r*r+d*d)/(2*d)
  const elbow=add(add(start,mul(u,f)),mul(unit(side),sqrt(max(0,l*l-f*f))))
  const hand=add(start,mul(u,d))
  return [aim(a,b,start,elbow),aim(b,c,elbow,hand),hand]
}

export function pose(rig,channels) {
  const out=Object.create(null)
  for (const [key,parent,pivot] of rig.order) {
    const base=out[parent] || identity
    const ch=channels[key]
    out[key]=ch ? compose(base,at(rotation(ch[0],ch[1],ch[2]),pivot,
      ch.length>3 ? add(pivot,ch.slice(3)) : pivot)) : base
  }
  return out
}
export function drawPose(draw,model,matrices,root,hands=false,hide=null) {
  for (const [name,bone] of model.rig.bindings) {
    if (hide?.(name)) continue
    const m=compose(root,matrices[bone])
    draw(model[name],m[9],m[10],m[11],0,1,hands,0,1,m)
  }
}
