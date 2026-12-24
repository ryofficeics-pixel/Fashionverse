/* FASHIONVERSE — image pipeline. The scene is rendered once into an HDR target with depth; ambient occlusion
 * (half resolution, depth only), a restrained bloom and (photo mode) depth of field are full-screen passes, then
 * tone mapping. Battery tier bypasses all of it and renders straight to the canvas. */
import * as THREE from 'three';
const T = THREE;

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DEPTH = `uniform sampler2D tDepth; uniform mat4 uInv; uniform vec2 uNF;
float viewZ(vec2 uv){ float d = texture2D(tDepth, uv).x; return (uNF.x*uNF.y)/((uNF.y-uNF.x)*d - uNF.y); }
vec3 viewPos(vec2 uv){ float d = texture2D(tDepth, uv).x; vec4 p = uInv * vec4(uv*2.0-1.0, d*2.0-1.0, 1.0); return p.xyz/p.w; }`;
const mat = (fs, uniforms, tone) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped: !!tone });

function Post(renderer) {
  const u = { tDepth: { value: null }, uInv: { value: new T.Matrix4() }, uNF: { value: new T.Vector2() } };
  const ao = mat(`varying vec2 vUv; ${DEPTH} uniform vec2 uPx; uniform float uProj, uRad;
    void main(){
      vec3 p = viewPos(vUv); if (-p.z > uNF.y*0.6) { gl_FragColor = vec4(1.0); return; }
      vec3 l = viewPos(vUv-vec2(uPx.x,0.)), r = viewPos(vUv+vec2(uPx.x,0.)), d = viewPos(vUv-vec2(0.,uPx.y)), t = viewPos(vUv+vec2(0.,uPx.y));
      vec3 dx = abs(l.z-p.z) < abs(r.z-p.z) ? p-l : r-p, dy = abs(d.z-p.z) < abs(t.z-p.z) ? p-d : t-p;
      vec3 n = normalize(cross(dx, dy));
      float rad = uRad * mix(0.5, 1.6, smoothstep(1.0, 9.0, -p.z)), scr = min(rad*uProj/-p.z, 0.16);
      float rot = 6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715)))), occ = 0.0;
      for (int i=0;i<9;i++){ float f=(float(i)+0.5)/9.0, a=rot+f*18.0; vec2 o=vec2(cos(a),sin(a))*f*scr; o.y*=uPx.y/uPx.x;
        vec3 v = viewPos(vUv+o)-p; float dd=dot(v,v); occ += max(0.0, dot(v,n)/sqrt(dd+1e-6)-0.12) * smoothstep(rad*rad*1.4, 0.0, dd); }
      gl_FragColor = vec4(clamp(1.0-occ*0.28,0.0,1.0), 0.0,0.0,1.0); }`, Object.assign({ uPx: { value: new T.Vector2() }, uProj: { value: 1 }, uRad: { value: 0.2 } }, u));
  const blur = mat(`varying vec2 vUv; ${DEPTH} uniform sampler2D tIn; uniform vec2 uPx;
    void main(){ float z=viewZ(vUv), s=0.0, w=0.0; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 q=vUv+vec2(float(x),float(y))*1.5*uPx; float k=max(0.001,1.0-abs(viewZ(q)-z)*14.0/max(1.0,-z*0.35)); k=max(k,0.0001); s+=texture2D(tIn,q).r*k; w+=k; }
      gl_FragColor=vec4(s/w,0.0,0.0,1.0); }`, Object.assign({ tIn: { value: null }, uPx: { value: new T.Vector2() } }, u));
  const bright = mat(`varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uPx; void main(){ vec3 c=vec3(0.0); for(int i=0;i<4;i++){ vec2 o=(vec2(float(i%2),float(i/2))*2.0-1.0)*uPx; vec3 s=min(texture2D(tIn,vUv+o).rgb,vec3(6.0)); float l=max(s.r,max(s.g,s.b)); c+=s*smoothstep(1.0,1.9,l); } gl_FragColor=vec4(c*0.25,1.0); }`, { tIn: { value: null }, uPx: { value: new T.Vector2() } });
  const gauss = mat('varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uDir; void main(){ vec3 c=vec3(0.0); float w=0.0; for(int i=-3;i<=3;i++){ float k=exp(-float(i*i)/3.5); c+=texture2D(tIn,vUv+uDir*float(i)*3.2).rgb*k; w+=k; } gl_FragColor=vec4(c/w,1.0); }', { tIn: { value: null }, uDir: { value: new T.Vector2() } });
  // background blur, half resolution: only out-of-focus samples count, so the subject never bleeds into it
  const dof = mat(`varying vec2 vUv; ${DEPTH} uniform sampler2D tIn,tAO; uniform vec2 uPx; uniform float uFocus,uDof;
    float coc(vec2 q){ float z=-viewZ(q); return clamp((z-uFocus)/z - 0.06, 0.0, 1.0); }
    vec3 lit(vec2 q){ float a=texture2D(tAO,q).r; vec3 c=texture2D(tIn,q).rgb; return c*mix(vec3(0.36,0.24,0.22)*(1.0-a)+a, vec3(1.0), 0.0); }
    void main(){ float k=coc(vUv), w=k+0.001; vec3 c=lit(vUv)*w;
      if(k>0.01) for(int i=1;i<=22;i++){ float f=sqrt(float(i)/22.0), a=float(i)*2.39996; vec2 q=vUv+vec2(cos(a),sin(a))*f*uDof*k*uPx; float s=coc(q); c+=min(lit(q),vec3(6.0))*s; w+=s; }
      gl_FragColor=vec4(c/w,1.0); }`, Object.assign({ tIn: { value: null }, tAO: { value: null }, uPx: { value: new T.Vector2() }, uFocus: { value: 4 }, uDof: { value: 0 } }, u));
  const final = mat(`varying vec2 vUv; ${DEPTH} uniform sampler2D tIn,tAO,tBloom,tDof; uniform vec2 uPx; uniform float uFocus,uDof;
    float mx(vec2 q){ vec3 c=texture2D(tIn,q).rgb; return max(c.r,max(c.g,c.b)); }
    float coc(vec2 q){ float z=-viewZ(q); return clamp((z-uFocus)/z - 0.06, 0.0, 1.0); }
    vec3 lit(vec2 q){ float a=texture2D(tAO,q).r; vec3 c=texture2D(tIn,q).rgb; return c*mix(vec3(0.36,0.24,0.22)*(1.0-a)+a, vec3(1.0), 0.0); }
    void main(){ vec3 c=lit(vUv);
      { float m=max(c.r,max(c.g,c.b)), n=max(max(mx(vUv+vec2(uPx.x,0.)),mx(vUv-vec2(uPx.x,0.))),max(mx(vUv+vec2(0.,uPx.y)),mx(vUv-vec2(0.,uPx.y)))); if(m>0.25&&m>n*1.6) c*=n*1.1/m; } // single-pixel glints
      if(uDof>0.0) c=mix(c,texture2D(tDof,vUv).rgb,smoothstep(0.02,0.14,coc(vUv)));
      c+=texture2D(tBloom,vUv).rgb*0.32;
      vec2 e=vUv-0.5; c*=1.0-dot(e,e)*0.22;
      gl_FragColor=vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))-0.5)/255.0;
    }`, Object.assign({ tIn: { value: null }, tAO: { value: null }, tBloom: { value: null }, tDof: { value: null }, uPx: { value: new T.Vector2() }, uFocus: { value: 4 }, uDof: { value: 0 } }, u), true);

  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), ao); quad.frustumCulled = false;
  const qs = new T.Scene(); qs.add(quad); qs.matrixWorldAutoUpdate = false; const qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let rt = null, key = '', broken = !(renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')), checked = false;
  const lin = (w, h, type) => new T.WebGLRenderTarget(w, h, { type: type || T.HalfFloatType, depthBuffer: false });
  function targets(w, h, samples) {
    const k = `${w}x${h}x${samples}`; if (k === key) return; key = k; free();
    const main = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) });
    const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1), qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2);
    rt = { main, a: lin(hw, hh, T.UnsignedByteType), b: lin(hw, hh, T.UnsignedByteType), g: lin(qw, qh), h: lin(qw, qh), d: lin(hw, hh) };
  }
  function free() { if (!rt) return; rt.main.depthTexture.dispose(); for (const t of Object.values(rt)) t.dispose(); rt = null; }
  function pass(m, target) { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, qc); }
  const size = new T.Vector2(), stats = { calls: 0, triangles: 0 };

  /** opts: { enabled, samples, dof (blur px at 1080p, 0 = off), focus (m) } */
  function render(scene, camera, opts) {
    renderer.info.autoReset = false; renderer.info.reset();
    if (!opts.enabled || broken) { free(); key = ''; renderer.setRenderTarget(null); renderer.render(scene, camera); Object.assign(stats, { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }); return; }
    renderer.getDrawingBufferSize(size); const w = size.x, h = size.y; targets(w, h, opts.samples);
    renderer.setRenderTarget(rt.main);
    if (!checked) { checked = true; const gl = renderer.getContext(); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { broken = true; render(scene, camera, opts); return; } } // GPU refuses HDR targets: draw directly
    renderer.render(scene, camera);
    Object.assign(stats, { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles });
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    u.tDepth.value = rt.main.depthTexture; u.uInv.value.copy(camera.projectionMatrixInverse); u.uNF.value.set(camera.near, camera.far);
    ao.uniforms.uPx.value.set(2 / w, 2 / h); ao.uniforms.uProj.value = camera.projectionMatrix.elements[0] * 0.5; pass(ao, rt.a);
    blur.uniforms.tIn.value = rt.a.texture; blur.uniforms.uPx.value.set(2 / w, 2 / h); pass(blur, rt.b);
    bright.uniforms.tIn.value = rt.main.texture; bright.uniforms.uPx.value.set(1 / w, 1 / h); pass(bright, rt.g);
    for (let i = 0; i < 2; i++) { gauss.uniforms.tIn.value = rt.g.texture; gauss.uniforms.uDir.value.set((4 + i * 6) / w, 0); pass(gauss, rt.h); gauss.uniforms.tIn.value = rt.h.texture; gauss.uniforms.uDir.value.set(0, (4 + i * 6) / h); pass(gauss, rt.g); }
    const f = final.uniforms; f.tIn.value = rt.main.texture; f.tAO.value = rt.b.texture; f.tBloom.value = rt.g.texture; f.uPx.value.set(1 / w, 1 / h); f.uDof.value = (opts.dof || 0) * h / 1080; f.uFocus.value = opts.focus || 4;
    if (f.uDof.value > 0) { const d = dof.uniforms; d.tIn.value = f.tIn.value; d.tAO.value = f.tAO.value; d.uPx.value.copy(f.uPx.value); d.uDof.value = f.uDof.value; d.uFocus.value = f.uFocus.value; pass(dof, rt.d); }
    f.tDof.value = rt.d.texture; pass(final, null); renderer.shadowMap.autoUpdate = auto;
  }
  return { render, stats, get active() { return !!rt; } };
}
FV.Post = Post;
