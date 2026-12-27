// Draw-only effects; positions and motion come from the existing simulation.
import { lampX, lampZ } from './lighting.js'
export function shadowFrame(x,z,y,h,w,facing,phase,drone=false) {
  // Interpolate the two lamp posts from each nearby block. No abrupt shadow flips.
  const X=Math.floor(x/28)*28+14,Z=Math.floor(z/28)*28+14
  let dx=.10,dz=-.155,sum=0
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const n of [-1,1]){
    const a=x-X-28*u-n*lampX,b=z-Z-28*v-n*lampZ,r=a*a+b*b
    if(r>225)continue
    const weight=1/(1+r*.13)**2
    dx+=a*weight;dz+=b*weight;sum+=weight
  }
  const d=Math.hypot(dx,dz)||1,k=Math.max(.65,Math.min(3.9,d/(sum+.115)*.38))
  const sx=dx/d,sz=dz/d,l=h*k,off=Math.max(0,Math.min(2.2,y))*k
  return {x:x+sx*off,z:z+sz*off,m:[sz*w,0,-sx*w,0,1,0,sx*l,0,sz*l],
    params:[Math.sin(phase)*Math.sin(facing-Math.atan2(sx,sz)),Math.min(.85,Math.max(0,y)*.24),drone?1:0,Math.min(1,.42+sum)]}
}
export const lightingGLSL=`
float segment(vec2 p,vec2 a,vec2 b,float radius){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-radius;}
vec4 silhouette(vec2 p,vec4 params){
 float gait=params.x;
 float a=segment(p,vec2(-.31,gait*.07+.01),vec2(-.15,.42),.12);
 a=min(a,segment(p,vec2(.31,-gait*.07+.01),vec2(.15,.44),.12));
 a=min(a,segment(p,vec2(-.48,.42+gait*.07),vec2(-.3,.64),.095));
 a=min(a,segment(p,vec2(.5,.5-gait*.07),vec2(.29,.65),.10));
 a=min(a,(length((p-vec2(0.,.56))*vec2(1.,2.25))-.43)*.69);
 a=min(a,(length((p-vec2(.012,.86))*vec2(1.,1.85))-.205)*.8);
 if(params.z>.5) a=min((length((p-vec2(0.,.37))*vec2(1.,3.))-.65)*.7,
    min(length((p-vec2(.67,.38))*vec2(1.,2.))-.25,length((p-vec2(-.67,.38))*vec2(1.,2.))-.25));
 float softness=.04+.09*clamp(p.y,0.,1.)+params.y*.19;
 float castAmount=(1.-smoothstep(-softness,softness,a))*(1.-.36*max(p.y,0.));
 float contact=(1.-smoothstep(.03,.8,length(p*vec2(1.2,4.9))))*(1.-params.y);
 return vec4(.015,.021,.047,max(castAmount*.62*params.w,contact*.63));
}
vec3 burstLight(vec3 p,vec4 lamp) {
 vec3 d=lamp.xyz-p; float q=dot(d,d);
 return lamp.w*vec3(1.,.47,.16)*max(0.,1.-q/52.)/(1.+q*.42);
}
`
