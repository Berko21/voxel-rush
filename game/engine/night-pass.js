// GPU-only presentation. The RGB street mirror never feeds the simulation.
// One reduced-size world reflection, two separable bloom taps, no GPU readback.
const vertex = `
attribute vec2 a; varying vec2 uv;
void main(){uv=a*.5+.5; gl_Position=vec4(a,0.,1.);}`
const skyFrag = `
precision highp float;
varying vec2 uv; uniform vec4 camera; uniform vec2 zoom; uniform vec3 weather; uniform sampler2D grain;
float noise(vec2 p){return texture2D(grain,p).r;}
float cloud(vec2 p){return .53*noise(p)+.28*noise(p*2.07)+.13*noise(p*4.3)+.06*noise(p*8.7);}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
 vec2 f=(uv*2.-1.)/zoom;
 float along=camera.w-f.y*camera.z;
 vec3 ray=normalize(vec3(camera.x*along+f.x*camera.y,camera.z+f.y*camera.w,camera.y*along-f.x*camera.x));
 float h=ray.y;
 vec3 moon=normalize(vec3(.19,.39,1.));
 float md=length(ray-moon);
 float horizon=exp(-abs(h)*4.8);
 vec3 col=mix(vec3(.025,.048,.13),vec3(.19,.23,.34),horizon);
 col+=vec3(.21,.062,.045)*pow(max(dot(ray,normalize(vec3(-.73,.035,.6))),0.),5.)*horizon;
 vec3 dir=ray/(.37+abs(ray.y)); vec2 sp=dir.xz*435.;
 float stars=step(.986,hash(floor(sp)))*(1.-smoothstep(.035,.32,length(fract(sp)-.5)));
 float belt=pow(max(0.,1.-abs(dot(ray,normalize(vec3(.4,.48,-1.))))),8.);
 col+=vec3(.17,.2,.32)*belt*cloud(dir.xz*.035)*smoothstep(.04,.4,h);
 col+=vec3(.65,.8,1.)*stars*smoothstep(.055,.3,h)*(.52+.48*belt);
 col+=vec3(.25,.32,.48)*exp(-md*13.)+vec3(.18,.2,.24)*exp(-md*54.);
 float disk=1.-smoothstep(.040,.042,md);
 float crater=cloud((ray.xy-moon.xy)*3.4+vec2(.34,.61));
 col=mix(col,vec3(.65,.78,.96)+crater*.23,disk);
 vec2 p=ray.xz/(max(.055,h)+.29)*vec2(.083,.16)+vec2(.143+.00022*weather.x,.32);
 float body=smoothstep(.37,.72,cloud(p));
 float rim=max(0.,cloud(p+vec2(.006,-.009))-cloud(p))*.76;
 vec3 clouds=mix(vec3(.073,.094,.16),vec3(.27,.23,.33),horizon)+rim+vec3(.27,.32,.45)*exp(-md*5.);
 col=mix(col,clouds,body*.76*smoothstep(-.08,.13,h));
 float ridge=.023+.014*sin(7.*atan(ray.x,ray.z))+.009*sin(19.*atan(ray.x,ray.z)+1.7);
 col=mix(vec3(.114,.145,.215),col,smoothstep(ridge-.002,ridge+.002,h));
 col=mix(col,vec3(.105,.16,.21),weather.y*.82);col*=1.-weather.z*.79;
 gl_FragColor=vec4(col,1.);
}`
const blurFrag=`precision mediump float;
varying vec2 uv; uniform sampler2D src; uniform vec2 axis; uniform float extract;
vec3 sampleLamp(vec2 q){vec3 c=texture2D(src,q).rgb;float p=max(c.r,max(c.g,c.b));return c*mix(1.,smoothstep(.56,.98,p),extract);}
void main(){
 vec3 c=sampleLamp(uv)*.227;
 c+=(sampleLamp(uv+axis*1.385)+sampleLamp(uv-axis*1.385))*.316;
 c+=(sampleLamp(uv+axis*3.231)+sampleLamp(uv-axis*3.231))*.0705;
 gl_FragColor=vec4(c,1.);
}`
export function nightPass(gl,baseProgram,pos,rgb,link) {
 const sky=link(vertex,skyFrag),blur=link(vertex,blurFrag),buf=gl.createBuffer()
 const at=(p,n)=>gl.getUniformLocation(p,n)
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 function texture(unit,w,h,pixels=null,repeat=false) {
   gl.activeTexture(gl.TEXTURE0+unit)
   const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   for(const f of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,f,gl.LINEAR)
   for(const f of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,f,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE)
   return tex
 }
 const side=64, pixels=new Uint8Array(side*side*4);let seed=1843
 for(let i=0;i<pixels.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;pixels[i]=seed>>>24;pixels[i+1]=seed>>>16;pixels[i+2]=seed>>>8;pixels[i+3]=255}
 texture(2,side,side,pixels,true)
 const image=texture(4,1,1), reflection=texture(1,1,1), blurA=texture(5,1,1),blurB=texture(6,1,1)
 const target=gl.createFramebuffer(),bloom=gl.createFramebuffer(),depth=gl.createRenderbuffer()
 let width,height,rw,rh,bw,bh,valid=true
 function bind(unit,t){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t)}
 function size(unit,t,w,h){bind(unit,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)}
 function attach(tex){gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)}
 function resize(w,h) {
   width=w;height=h;rw=Math.max(1,Math.round(w*.46));rh=Math.max(1,Math.round(h*.46))
   bw=Math.max(1,Math.round(w*.25));bh=Math.max(1,Math.round(h*.25))
   size(4,image,w,h);size(1,reflection,rw,rh);size(5,blurA,bw,bh);size(6,blurB,bw,bh)
   gl.bindFramebuffer(gl.FRAMEBUFFER,target);attach(reflection);gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
   gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,rw,rh)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
   valid=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
   gl.bindFramebuffer(gl.FRAMEBUFFER,bloom);attach(blurA)
   valid=valid&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0)
 }
 function quad(p){
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE)
   gl.disableVertexAttribArray(pos); gl.disableVertexAttribArray(rgb)
   const a=gl.getAttribLocation(p,'a')
   gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(a)
   gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(a)
 }
 function restore(){
   gl.useProgram(baseProgram);gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(rgb)
   gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.activeTexture(gl.TEXTURE0)
 }
 function backdrop(s,c,S,C,zoom,time,fog,blackout){
   gl.useProgram(sky);gl.uniform4f(at(sky,'camera'),s,c,S,C)
   gl.uniform2fv(at(sky,'zoom'),zoom);gl.uniform3f(at(sky,'weather'),time%1200,+fog,+blackout)
   gl.uniform1i(at(sky,'grain'),2);quad(sky);restore()
 }
 function mirror(fn){
   if(!valid)return
   // Unbind the sampled reflection while rendering into it (WebGL feedback rule).
   bind(1,null);gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,rw,rh)
   gl.clearColor(.13,.18,.26,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.frontFace(gl.CCW);fn();gl.frontFace(gl.CW)
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0)
   bind(1,reflection);gl.activeTexture(gl.TEXTURE0)
 }
 function glow(){
   if(!valid)return
   bind(4,image);gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,width,height)
   gl.useProgram(blur);gl.bindFramebuffer(gl.FRAMEBUFFER,bloom);gl.viewport(0,0,bw,bh);attach(blurA)
   gl.uniform1i(at(blur,'src'),4);gl.uniform1f(at(blur,'extract'),1);gl.uniform2f(at(blur,'axis'),2.15/bw,0);quad(blur)
   attach(blurB);gl.uniform1i(at(blur,'src'),5);gl.uniform1f(at(blur,'extract'),0);gl.uniform2f(at(blur,'axis'),0,1.95/bh);quad(blur)
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,width,height);gl.enable(gl.BLEND)
   gl.blendColor(0,0,0,.53);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE)
   gl.uniform1i(at(blur,'src'),6);gl.uniform2f(at(blur,'axis'),.45/bw,0);quad(blur)
   gl.disable(gl.BLEND);restore()
 }
 restore()
 return {resize,backdrop,mirror,glow,get valid(){return valid}}
}
