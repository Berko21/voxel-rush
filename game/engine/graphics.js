import { nightPass } from './night-pass.js'
import { lightingGLSL, shadowFrame } from './night-fx.js'
import { quality } from './quality.js'
import { bakeStreet, makeHalos, shadeStreet, tileSize } from './lighting.js'
// A mesh holds groups of quad faces. Both rasterizers consume the same vertices.
const { cos, sin, min, max, floor, ceil } = Math
const faces = [
  [0, 4, 6, 2],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 6, 7, 3],
  [0, 2, 3, 1],
  [4, 5, 7, 6],
]
export function shade(col, f) {
  return (
    (min(255, (col >> 16) * f) << 16) |
    (min(255, ((col >> 8) & 255) * f) << 8) |
    min(255, (col & 255) * f) |
    0
  )
}
export function model(build) {
  const data = []
  function block(x, y, z, w, h, d, color, style = 0) {
    const light = style === 1 ? [1, 1, 1, 1, 1, 1] : [0.76, 0.91, 0.49, 1.19, 0.82, 1.03]
    for (let k = 0; k < 6; k++) {
      if (style === 2 && k !== 3) continue
      const rgb = shade(color, light[k])
      for (const j of faces[k])
        data.push(
          x + (j & 1 ? w : -w) * 0.5,
          y + (j & 2 ? h : -h) * 0.5,
          z + (j & 4 ? d : -d) * 0.5,
          rgb >> 16,
          (rgb >> 8) & 255,
          rgb & 255,
        )
    }
  }
  // Single-sided paint, glass and other flat details in clockwise order.
  block.quad = (points, rgb) => {
    for (const pt of points) data.push(...pt, rgb >> 16, (rgb >> 8) & 255, rgb & 255)
  }
  // Rings describe height, lateral and forward radii, then optional offsets.
  block.hull = (x, y, z, rings, color, n = 8, lit = false, phase = Math.PI / n) => {
    const pt = ([h, w, d, dx = 0, dz = 0], a) => [x + dx + sin(a) * w, y + h, z + dz + cos(a) * d]
    for (let j = 1; j < rings.length; j++)
      for (let i = 0; i < n; i++) {
        const a = phase + (i * 2 * Math.PI) / n,
          b = a + (2 * Math.PI) / n
        const lo = rings[j - 1],
          hi = rings[j],
          slope = Math.atan2(lo[1] - hi[1], hi[0] - lo[0])
        const f = lit ? 1 : 0.78 + 0.33 * sin(slope) + 0.25 * cos(a + 0.97) * cos(slope)
        const rgb = shade(Array.isArray(color) ? color[j - 1] : color, f)
        for (let v of lo[1] === 0
          ? [pt(lo, a), pt(hi, b), pt(hi, a), pt(hi, a)]
          : [pt(lo, a), pt(lo, b), pt(hi, b), pt(hi, a)])
          data.push(...v, rgb >> 16, (rgb >> 8) & 255, rgb & 255)
      }
  }
  block.gem = (x, y, z, w, h, d, c, n = 7, lit = false) =>
    block.hull(
      x,
      y,
      z,
      [
        [-h, 0, 0],
        [-0.56 * h, 0.86 * w, 0.86 * d],
        [0.18 * h, w, d],
        [0.77 * h, 0.69 * w, 0.69 * d],
        [h, 0, 0],
      ],
      c,
      n,
      lit,
    )
  build(block)
  return new Float32Array(data)
}
export function renderer(root) {
  let canvas = document.createElement('canvas'),
    gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    })
  root.replaceChildren(canvas)
  const halos = makeHalos(root)
  const light = bakeStreet()
  let dense = false, blackout = false
  let previous = '',
    savedDepth,
    savedPixels,
    cameraKey
  let width, height, F, ratio, img, depth, pixels, ctx, render, view, offset, gun, program
  let c, s, C, S, px, py, pz
  let night, mirrored=false, mirrorKey='', lightTime=0, alternateSky=false
  let facade, lens, fxMode, fxParams, fxOrigin, flashA, flashB, mirrorMode, reflectionLevel
  const beams=[], lampSprites=[]
  const nowLight=[0,0,0,0]
  function flash(player,kick) {
    if (!player || !(kick>.48)) return nowLight
    const f=Math.cos(player.pitch||0),a=player.yaw||0
    return [player.x+Math.sin(a)*f*.95,(player.y||0)+1.36+Math.sin(player.pitch||0)*.93,
      player.z+Math.cos(a)*f*.95,Math.min(1,(kick-.48)/.52)*1.9]
  }
  const cache = new WeakMap()
  if (gl) {
    function shader(type, source) {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, source)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh))
      return sh
    }
    program = gl.createProgram()
    gl.attachShader(
      program,
      shader(
        gl.VERTEX_SHADER,
        `
   attribute vec3 pos,rgb;
   uniform mat3 view;
   uniform vec3 offset;
   uniform vec2 zoom;
   uniform float mist; uniform mediump float mirrorMode; varying mediump vec3 obj;
   varying mediump vec3 tint;
   varying mediump vec3 ground;
   uniform vec3 origin;
   uniform mediump float world;
   void main(){
     vec3 p=view*pos+offset;
     gl_Position=vec4(p.xy*zoom,p.z*1.00055-.08002,p.z);
     if(mirrorMode>.5)gl_Position.y=-gl_Position.y; obj=pos; vec3 base=rgb/255.;
     ground=pos+origin;
     float lit=step(.88,max(max(base.r,base.g),base.b));
     float bounce=.68+.32*smoothstep(.15,3.6,pos.y);
     base*=mix(vec3(.46,.64,.86)*bounce,vec3(1.),max(lit,1.-world));
     // Lit rooms remain readable through distance haze; the fog event still occludes them.
     float lamps=step(.5,world)*lit*(1.-step(1.5,mist));
     tint=mix(base,vec3(.117,.21,.303),smoothstep(mist>1.5?2.:5.,mist>1.5?14.:52.,length(p))*min(1.,mist)*step(pos.y,30.)*(1.-.42*lamps));
   }`,
      ),
    )
    gl.attachShader(
      program,
      shader(
        gl.FRAGMENT_SHADER,
        `
   #ifdef GL_FRAGMENT_PRECISION_HIGH
   precision highp float;
   #else
   precision mediump float;
   #endif
   varying mediump vec3 obj;
   varying mediump vec3 tint;
   varying mediump vec3 ground;
   uniform mediump float world;
   uniform vec3 eye;
   uniform sampler2D street;
   uniform vec2 viewport;
   uniform sampler2D mirrorTex,grain;
   uniform mediump float mirrorMode; uniform float reflectionLevel,fxMode;
   uniform vec4 facade,fxParams,flashA,flashB;uniform vec3 fxOrigin;
   ${lightingGLSL}
   void main(){
    if(fxMode>.5){
      if(fxMode<1.5) {gl_FragColor=silhouette(obj.xz,fxParams);return;}
      if(fxMode>2.5){
        float r=length(obj.xy);
        float glow=(.58*exp(-r*6.)+.20*exp(-r*2.9))*(1.-smoothstep(.8,1.,r));
        gl_FragColor=vec4(fxParams.rgb,glow*fxParams.w);return;
      }
      vec3 local=obj, ray=normalize(eye-(local+fxOrigin));
      float radial=max(.017,length(local.xz));
      float face=abs(dot(normalize(vec3(local.x,.45*radial,local.z)),ray));
      float z=clamp(local.y/4.7,0.,1.);
      float alpha=(.026+.10*z*z)*smoothstep(.045,.78,face)*smoothstep(0.,.2,z)*(1.-smoothstep(.973,1.,z));
      gl_FragColor=vec4(1.,.67,.35,alpha*fxParams.x);return;
    }
    if(mirrorMode>.5 && ground.y<.085)discard;
    vec3 color=tint;
    if(facade.w>0. && world>.5 && world<1.5 && ground.y>.1){
      bool side=abs(obj.x)/7.>abs(obj.z)/facade.w;
      float across=side?obj.z:obj.x, dist=abs(side?abs(obj.x)-7.:abs(obj.z)-facade.w);
      vec2 offset=vec2(across,(obj.y-5.84)*1.64);
      float spill=exp2(-dot(offset,offset)*.075)*exp2(-dist*1.8);
      color+=(.16+color*.48)*facade.rgb*spill*(1.-smoothstep(22.,52.,length(eye-ground)));
    }
    if(world>1.5){
      vec2 aim=(gl_FragCoord.xy-.5*viewport)/min(viewport.x,viewport.y);
      float cone=(1.-smoothstep(.09,.34,length(aim)))*(1.-smoothstep(4.,26.,length(eye-ground)));
      color*=mix(vec3(.24,.31,.42),vec3(1.46,1.34,1.15),cone);
      if(max(max(tint.r,tint.g),tint.b)>.76) color*=.23;
    }else if(world>.5 && ground.y<.056){
      vec4 bounce=texture2D(street,ground.xz/28.);
      float fade=1.-smoothstep(14.,48.,length(eye.xz-ground.xz));
      color=mix(color,color*bounce.a+bounce.rgb*.70,fade);
      if(reflectionLevel>.5) {
        // Mirror the actual lamps, shop letters and illuminated windows at the camera angle.
        // Spatially stable puddles and fine transverse ripples break up their image.
        vec2 st=ground.xz;
        vec4 g=texture2D(grain,st*.026), fine=texture2D(grain,st*vec2(.21,.58));
        float wet=smoothstep(.30,.68,g.r*.66+g.g*.19+fine.b*.15);
        float grazing=1.-abs(normalize(eye-ground).y);
        vec2 uv=gl_FragCoord.xy/viewport+(fine.rg-.5)*vec2(.005,.012)*(1.-wet*.55);
        vec3 image=texture2D(mirrorTex,uv).rgb*.48;
        vec2 smear=vec2(.0025+.003*(1.-wet),.002);
        image+=(texture2D(mirrorTex,uv+smear).rgb+texture2D(mirrorTex,uv-smear).rgb)*.26;
        float road=smoothstep(10.1,10.7,max(abs(mod(st.x,28.)-14.),abs(mod(st.y,28.)-14.)));
        float weight=(.06+wet*.59)*(.25+.75*grazing*grazing)*(.24+.76*road)*fade;
        color=mix(color,image*1.13,weight);
        color+=image*image*wet*fade*.26*road;
      }
    }
    if(world>.5 && mirrorMode<.5)color+=(.17+.83*sqrt(max(tint,vec3(0.))))*(burstLight(ground,flashA)+burstLight(ground,flashB));
    gl_FragColor=vec4(color,1.);
   }`,
      ),
    )
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const loc = (n) => gl.getUniformLocation(program, n)
    facade=loc('facade');fxMode=loc('fxMode');fxParams=loc('fxParams');fxOrigin=loc('fxOrigin')
    flashA=loc('flashA');flashB=loc('flashB');mirrorMode=loc('mirrorMode');reflectionLevel=loc('reflectionLevel')
    gl.uniform1i(loc('mirrorTex'),1);gl.uniform1i(loc('grain'),2)
    const street = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, street)
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      tileSize,
      tileSize,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array(light.buffer),
    )
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.uniform1i(loc('street'), 0)
    view = loc('view')
    offset = loc('offset')
    gun = loc('mist')
    const pos = gl.getAttribLocation(program, 'pos'),
      rgb = gl.getAttribLocation(program, 'rgb')
    const link=(vs,fs)=>{
      const p=gl.createProgram()
      gl.attachShader(p,shader(gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fs))
      gl.linkProgram(p)
      if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
      return p
    }
    night=nightPass(gl,program,pos,rgb,link)
    gl.enableVertexAttribArray(pos)
    gl.enableVertexAttribArray(rgb)
    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.CULL_FACE)
    gl.frontFace(gl.CW)
    render = (a, m, x, y, z, hands) => {
      let b = cache.get(a)
      if (!b) {
        let out = a.triangles
        if (!out) {
          out = new Float32Array((a.length / 24) * 36)
          for (let i = 0, j = 0; i < a.length; i += 24)
            for (const t of [0, 6, 12, 0, 12, 18]) for (let k = 0; k < 6; k++) out[j++] = a[i + t + k]
        }
        b = gl.createBuffer()
        cache.set(a, b)
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW)
      } else gl.bindBuffer(gl.ARRAY_BUFFER, b)
      gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 24, 0)
      gl.vertexAttribPointer(rgb, 3, gl.FLOAT, false, 24, 12)
      gl.uniformMatrix3fv(view, false, m)
      gl.uniform3f(offset, x, y, z)
      gl.uniform1f(gun, hands ? 0 : dense ? 2 : 1)
      gl.drawArrays(gl.TRIANGLES, 0, a.triangles ? a.triangles.length / 6 : a.length / 4)
    }
  } else {
    ctx = canvas.getContext('2d')
    render = software
  }
  function resize() {
    const w = root.clientWidth || innerWidth,
      h = root.clientHeight || innerHeight
    previous = ''
    ratio = w / h
    const scale = quality.scale * (gl ? min(devicePixelRatio, 1600 / w, 1000 / h) : min(1, 680 / w, 420 / h))
    canvas.width = width = floor(w * scale)
    canvas.height = height = floor(h * scale)
    F = height * (ratio > 1 ? 0.77 : 0.63)
    if (gl) {
      night.resize(width,height);mirrorKey='';lens=[F*2/width,F*2/height]
      gl.uniform2f(gl.getUniformLocation(program, 'viewport'), width, height)
      gl.viewport(0, 0, width, height)
      gl.uniform2f(gl.getUniformLocation(program, 'zoom'), (F * 2) / width, (F * 2) / height)
    } else {
      img = ctx.createImageData(width, height)
      pixels = new Uint32Array(img.data.buffer)
      depth = new Float32Array(width * height)
    }
  }
  resize()
  window.addEventListener('resize', resize)
  function begin(x, y, z, yaw, pitch, fog = false, darkCity = false, frame=null) {
    blackout = darkCity
    dense = fog
    beams.length=lampSprites.length=0
    lightTime=frame?.time||0
    alternateSky=!!frame?.moon
    if (!gl) cameraKey = [x, y, z, yaw, pitch, dense, blackout].join(',')
    px = x
    py = y
    pz = z
    c = cos(yaw)
    s = sin(yaw)
    C = cos(pitch)
    S = sin(pitch)
    root.style.backgroundPosition =
      'center ' + (50 - (((Math.tan(pitch) * F) / height) * 100) / 1.1) + '%'
    if (gl) {
      gl.uniform4fv(flashA,flash(frame?.actor,frame?.kick));gl.uniform4fv(flashB,flash(frame?.partner,frame?.otherKick))
      gl.uniform3f(gl.getUniformLocation(program, 'eye'), x, y, z)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    } else {
      pixels.fill(0)
      depth.fill(0)
    }
  }
  function draw(a, x = 0, y = 0, z = 0, angle = 0, scale = 1, hands = false, tilt = 0, tall = scale, bone = null) {
    // A rigid bone already carries the model rotation. Apply only the camera here.
    if (bone) {
      if (hands) return render(a,bone.slice(0,9),x,y,z,true)
      const m = Array(9)
      for (let j=0;j<9;j+=3) {
        const f = s*bone[j]+c*bone[j+2]
        m[j] = c*bone[j]-s*bone[j+2]
        m[j+1] = C*bone[j+1]-S*f
        m[j+2] = S*bone[j+1]+C*f
      }
      x-=px; y-=py; z-=pz
      const f=s*x+c*z
      return render(a,m,c*x-s*z,C*y-S*f,S*y+C*f,false)
    }
    const ca = cos(angle),
      sa = sin(angle),
      ct = cos(tilt),
      st = sin(tilt)
    if (hands) {
      render(
        a,
        [
          ca * scale,
          0,
          -sa * scale,
          -sa * st * scale,
          ct * scale,
          -ca * st * scale,
          sa * ct * scale,
          st * scale,
          ca * ct * scale,
        ],
        x,
        y,
        z,
        true,
      )
      return
    }
    if (gl && scenery) gl.uniform3f(gl.getUniformLocation(program, 'origin'), x, y, z)
    x -= px
    y -= py
    z -= pz
    const r = c * ca + s * sa,
      t = c * sa - s * ca,
      f = s * x + c * z
    render(
      a,
      [
        r * scale,
        S * t * scale,
        -C * t * scale,
        -t * st * tall,
        (C * ct + S * r * st) * tall,
        (S * ct - C * r * st) * tall,
        t * ct * scale,
        (C * st - S * r * ct) * scale,
        (S * st + C * r * ct) * scale,
      ],
      c * x - s * z,
      C * y - S * f,
      S * y + C * f,
      false,
    )
  }
  // Reject a whole articulated model before visiting its triangles on the CPU.
  draw.inView = (x, y, z, radius) => {
    const dx = x - px, dy = y - py, dz = z - pz
    const along = s * dx + c * dz
    const d = S * dy + C * along
    if (d < -radius) return false
    const limit = (d + radius) / (2 * F)
    return Math.abs(c * dx - s * dz) <= width * limit + radius &&
      Math.abs(C * dy - S * along) <= height * limit + radius
  }
  draw.halo = (x, y, z, radius, color, strength, visible) => {
    if (mirrored || quality.level === 'low' || (blackout && scenery)) return
    const dx = x - px,
      dz = z - pz,
      dy = y - py
    const along = s * dx + c * dz,
      d = S * dy + C * along
    if (d < 0.4) return
    const size = min(height * 0.45, (F * radius) / d)
    const u = width / 2 + (F * (c * dx - s * dz)) / d,
      v = height / 2 - (F * (C * dy - S * along)) / d
    if (u < -size || u > width + size || v < -size || v > height + size) return
    if (visible && !visible(px, pz, x, z, 0, py, y)) return
    if(gl && scenery && quality.level==='high' && !alternateSky){
      lampSprites.push([x,y,z,radius,parseInt(color.slice(1),16),strength])
      return
    }
    halos.draw(u, v, size, color, strength)
  }
  // The software renderer caches its lighting canvas with the static street.
  if (gl) draw.fireHalo = draw.halo
  // View-space puff on the soft overlay. The CPU renderer caches its scenery canvas.
  if (gl) draw.wisp = (x,y,z,time,opacity) => {
    const scale=F/z
    for (let i=0;i<12;i++) {
      const t=(time*1.48+i/12)%1
      const drift=.06*t*sin(11*t-time*4.7)+.045*t
      halos.draw(width/2+scale*(x+drift),height/2-scale*(y+.285*t),
        scale*(.038+.094*t),'#aabaca',.16*opacity*(1-t))
    }
  }
  let scenery = false, drawLampSprites
  if(gl){
    draw.hasSky=()=>!alternateSky
    draw.shop=(c=0,d=0)=>gl.uniform4f(facade,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,d)
    const shadowMesh=model(b=>b.quad([[-1,0,-.25],[-1,0,1.15],[1,0,1.15],[1,0,-.25]],0))
    const volume=model(b=>b.hull(0,0,0,[[.05,2.36,2.36],[4.67,.13,.13]],0xeea761,24,true))
    const billboard=model(b=>b.quad([[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]],0))
    drawLampSprites=()=>{
      if(!lampSprites.length)return
      gl.uniform1f(fxMode,3);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
      for(const [x,y,z,r,col,power] of lampSprites){
        gl.uniform4f(fxParams,(col>>16)/255,((col>>8)&255)/255,(col&255)/255,power*(dense ? .42 : 1))
        const mat=[c*r,0,-s*r,-s*S*r,C*r,-c*S*r,0,0,1]
        draw(billboard,x,y,z,0,1,false,0,1,mat)
      }
      gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);gl.depthMask(true);gl.uniform1f(fxMode,0)
    }
    draw.beam=(x,z)=>{
      if(!mirrored && !blackout && quality.level!=='low' && (x-px)**2+(z-pz)**2<45**2)beams.push(x,z)
    }
    draw.shadowCaster=(x,y,z,h,w,ang,phase,drone=false)=>{
      if(!draw.inView(x,.15,z,5+h)||Math.hypot(px-x,pz-z)>45)return
      const f=shadowFrame(x,z,y,h,w,ang,phase,drone)
      gl.uniform1f(fxMode,1);gl.uniform4fv(fxParams,f.params)
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)
      gl.depthMask(false);gl.disable(gl.CULL_FACE)
      draw(shadowMesh,f.x,.059,f.z,0,1,false,0,1,f.m)
      gl.enable(gl.CULL_FACE);gl.depthMask(true);gl.disable(gl.BLEND);gl.uniform1f(fxMode,0)
    }
    draw.shafts=()=>{
      if(!beams.length)return
      gl.uniform1f(fxMode,2);gl.uniform4f(fxParams,dense?1.72:1,0,0,0)
      gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE)
      for(let i=0;i<beams.length;i+=2){gl.uniform3f(fxOrigin,beams[i],0,beams[i+1]);draw(volume,beams[i],0,beams[i+1])}
      gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(fxMode,0)
    }
  }
  function background(paint) {
    if (!gl && previous === cameraKey) {
      pixels.set(savedPixels)
      depth.set(savedDepth)
      return
    }
    halos.clear(width, height)
    scenery = true
    if (gl) gl.uniform1f(gl.getUniformLocation(program, 'world'), blackout ? 2 : 1)
    if(gl){
      const wet=quality.level==='high'&&!blackout&&!alternateSky&&night.valid
      // Cache only an exactly stationary camera; turning updates the reflected geometry immediately.
      const key=[px,py,pz,s,c,S,C,+dense].join('|')
      gl.uniform1f(reflectionLevel,0)
      if(wet && key!==mirrorKey){
        mirrorKey=key;mirrored=true;py=-py;S=-S;gl.uniform1f(mirrorMode,1)
        night.mirror(()=>paint(draw))
        gl.uniform1f(mirrorMode,0);S=-S;py=-py;mirrored=false
      }
      if(!alternateSky)night.backdrop(s,c,S,C,lens,lightTime,dense,blackout)
      gl.uniform1f(reflectionLevel,+wet)
    }
    paint(draw)
    if(gl && quality.level==='high' && !blackout){drawLampSprites();night.glow()}
    scenery = false
    if (gl) gl.uniform1f(gl.getUniformLocation(program, 'world'), 0)
    if (!gl) {
      if (!blackout) shadeStreet(pixels, depth, light, width, height, F, px, py, pz, c, s, C, S)
      if (!previous) {
        savedDepth = depth.slice()
        savedPixels = pixels.slice()
      } else {
        savedPixels.set(pixels)
        savedDepth.set(depth)
      }
      previous = cameraKey
    }
  }
  function triangle(ax, ay, az, bx, by, bz, cx, cy, cz, color) {
    if (ay > by) {
      let t = ay
      ay = by
      by = t
      t = ax
      ax = bx
      bx = t
      t = az
      az = bz
      bz = t
    }
    if (by > cy) {
      let t = by
      by = cy
      cy = t
      t = bx
      bx = cx
      cx = t
      t = bz
      bz = cz
      cz = t
    }
    if (ay > by) {
      let t = ay
      ay = by
      by = t
      t = ax
      ax = bx
      bx = t
      t = az
      az = bz
      bz = t
    }
    if (cy <= 0 || ay >= height || ay === cy) return
    const lx = (cx - ax) / (cy - ay),
      lz = (cz - az) / (cy - ay)
    for (let p = 0; p < 2; p++) {
      const y0 = p ? by : ay,
        y1 = p ? cy : by,
        x0 = p ? bx : ax,
        z0 = p ? bz : az
      if (y0 === y1) continue
      const rx = ((p ? cx : bx) - x0) / (y1 - y0),
        rz = ((p ? cz : bz) - z0) / (y1 - y0)
      const stop = min(height, ceil(y1))
      for (let y = max(0, ceil(y0)); y < stop; y++) {
        let l = ax + (y - ay) * lx,
          r = x0 + (y - y0) * rx,
          u = az + (y - ay) * lz,
          v = z0 + (y - y0) * rz
        if (r < l) {
          let t = l
          l = r
          r = t
          t = u
          u = v
          v = t
        }
        const left = max(0, ceil(l)),
          right = min(width, ceil(r))
        if (right <= left) continue
        const slope = (v - u) / (r - l)
        let z = u + slope * (left - l),
          i = y * width + left
        for (let j = left; j < right; j++, z += slope, i++)
          if (z > depth[i]) {
            depth[i] = z
            pixels[i] = color
          }
      }
    }
  }
  const X = new Float64Array(8),
    Y = X.slice(),
    Z = X.slice(),
    A = X.slice(),
    B = X.slice(),
    D = X.slice()
  function software(mesh, m, x, y, z) {
    const a = mesh.triangles || mesh
    const vertices = mesh.triangles ? 3 : 4
    for (let i = 0; i < a.length; i += vertices * 6) {
      let n = 0
      for (let j = 0, k = i; j < vertices; j++, k += 6) {
        const u = a[k],
          v = a[k + 1],
          w = a[k + 2]
        X[j] = u * m[0] + v * m[3] + w * m[6] + x
        Y[j] = u * m[1] + v * m[4] + w * m[7] + y
        Z[j] = u * m[2] + v * m[5] + w * m[8] + z
        if (Z[j] > 0.025) n++
      }
      if (n === 0) continue
      let cnt = 0,
        mask = 15
      for (let j = 0, l = vertices - 1; j < vertices; l = j++) {
        if (n < vertices && Z[j] > 0.025 !== Z[l] > 0.025) {
          const f = (0.025 - Z[l]) / (Z[j] - Z[l])
          A[cnt] = width / 2 + F * (X[l] + f * (X[j] - X[l])) * 40
          B[cnt] = height / 2 - F * (Y[l] + f * (Y[j] - Y[l])) * 40
          D[cnt++] = 40
          mask = 0
        }
        if (Z[j] > 0.025) {
          const q = 1 / Z[j],
            u = width / 2 + F * X[j] * q,
            v = height / 2 - F * Y[j] * q
          A[cnt] = u
          B[cnt] = v
          D[cnt++] = q
          mask &= (u < 0 ? 1 : u > width ? 2 : 0) | (v < 0 ? 4 : v > height ? 8 : 0)
        }
      }
      if (mask || cnt < 3 || (A[1] - A[0]) * (B[2] - B[0]) < (B[1] - B[0]) * (A[2] - A[0])) continue
      let f = a[i + 1] > 30 ? 0 : min(1, max(0, ((Z[0] + Z[2]) * 0.5 - (dense ? 2 : 5)) / (dense ? 12 : 47)))
      f = f * f * (3 - 2 * f)
      const dark = scenery && max(a[i + 3], a[i + 4], a[i + 5]) < 224
      const bounce = dark ? min(1, 0.68 + 0.09 * max(0, (a[i + 1] + a[i + 13]) * 0.5)) : 1
      let color =
        0xff000000 |
        ((a[i + 3] * (1 - f) * (dark ? 0.46 * bounce : 1) + 30 * f) | 0) |
        ((a[i + 4] * (1 - f) * (dark ? 0.64 * bounce : 1) + 54 * f) << 8) |
        ((a[i + 5] * (1 - f) * (dark ? 0.86 * bounce : 1) + 77 * f) << 16)
      if (scenery && blackout) color = 0xff000000 | ((color & (dark ? 0xfefefe : 0xf8f8f8)) >>> (dark ? 1 : 3))
      for (let j = 2; j < cnt; j++)
        triangle(A[0], B[0], D[0], A[j - 1], B[j - 1], D[j - 1], A[j], B[j], D[j], color)
    }
  }
  return {
    background,
    invalidateBackground() {
      previous = ''
      mirrorKey=''
    },
    draw,
    begin,
    resize,
    canvas,
    weapon: () => (gl ? gl.clear(gl.DEPTH_BUFFER_BIT) : depth.fill(0)),
    end() {
      if (!gl) ctx.putImageData(img, 0, 0)
    },
  }
}
