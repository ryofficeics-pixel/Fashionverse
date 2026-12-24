/* FASHIONVERSE — environments: Studio (preview) and Lumen Square (plaza). */
import * as THREE from 'three';
const T = THREE;
const P = (c, r = 0.8, x) => FV.Character.plain(c, r, x);
const M = (g, m, cast = true) => FV.Character.mesh(g, m, cast);

let envTex = null;
/** Image-based lighting: an original daylight studio (warm sky dome, large softbox, window strips, blush bounce)
 *  prefiltered with PMREM. Broad soft reflections keep skin, satin, leather and eyes readable. */
function environment(renderer) {
  if (envTex) return envTex;
  const s = new T.Scene(), pm = new T.PMREMGenerator(renderer);
  const dome = new T.Mesh(new T.SphereGeometry(20, 48, 24), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float y=normalize(d).y; vec3 c=mix(vec3(1.02,.93,.86),vec3(.62,.78,1.05),smoothstep(0.,.9,y)); c=mix(c,vec3(.62,.47,.40),smoothstep(.06,-.35,y)); c+=vec3(1.0,.72,.45)*pow(max(0.,dot(normalize(d),normalize(vec3(.55,.55,.62)))),10.)*1.6; gl_FragColor=vec4(c*.82,1.); }' })); s.add(dome);
  const box = (w, h, x, y, z, i, c) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(7, 6, 8, 9, 9, 7, '#fff0dd'); box(2, 9, -12, 3, 6, 4, '#e6f0ff'); box(1.4, 9, -12, 3, 2, 4, '#e6f0ff'); box(8, 3, 0, 5, -14, 2.4, '#ffe2d2'); box(2.5, 7, 13, 2, -5, 2.6, '#ffd9c0');
  envTex = pm.fromScene(s, 0.02).texture; pm.dispose(); s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return envTex;
}

/** Warm key with soft shadows + sky/bounce hemisphere + cool rim. */
function lights(scene, shadowSize) {
  const hemi = new T.HemisphereLight('#fff3e6', '#c79a84', 0.5); scene.add(hemi);
  const key = new T.DirectionalLight('#ffe6c8', 2.6);
  key.position.set(3, 6, 4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  const s = shadowSize; Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 40 });
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 5; key.shadow.blurSamples = 14;
  scene.add(key); scene.add(key.target);
  const rim = new T.DirectionalLight('#cfe0ff', 1.3); rim.position.set(-4, 3, -5); scene.add(rim);
  key.userData.rig = { hemi, key, rim };
  return key;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

function buildStudio() {
  const scene = new T.Scene(), { surface, rbox, turned } = FV.Surf;
  const key = lights(scene, 1.7);
  const fill = new T.DirectionalLight('#fff4ec', 0.35); fill.position.set(-2.5, 2, 4); scene.add(fill); // keeps faces readable
  const L = Object.assign({ fill }, key.userData.rig);
  // seamless cyclorama: floor sweeps up into the wall; its gradient is the backdrop
  const prof = [[0, 0], [3.2, 0], [4.2, 0.05], [5, 0.35], [5.5, 0.95], [5.75, 2], [5.8, 7]];
  const cycM = new T.MeshLambertMaterial({ side: T.BackSide }); // fills the frame: cheapest lit material
  const cyc = M(turned(prof, 96), cycM, false); cyc.receiveShadow = true; cyc.renderOrder = 5; scene.add(cyc); // drawn last, so nothing behind the character is shaded twice
  const pod = M(turned([[0.75, 0], [0.73, 0], [0.715, 0.012], [0.71, 0.04], [0.695, 0.055], [0.66, 0.06], [0, 0.06]], 96, false), surface('marble', '#fbf6f1', 0.6)); pod.receiveShadow = true; pod.renderOrder = 4; scene.add(pod);
  const ringM = M(new T.TorusGeometry(0.712, 0.006, 10, 128), P('#d9a066', 0.25, { metalness: 1 }), false);
  ringM.rotation.x = Math.PI / 2; ringM.position.y = 0.03; scene.add(ringM);
  // set dressing: plaster arch, plinths, a planted urn — soft, out of the way of the character
  const plaster = surface('plaster', '#ecdcd9', 0.95), arch = new T.Shape(); arch.moveTo(-0.95, 0); arch.lineTo(-0.95, 1.55); arch.absarc(0, 1.55, 0.95, Math.PI, 0, true); arch.lineTo(0.95, 0); arch.lineTo(0.62, 0); arch.lineTo(0.62, 1.55); arch.absarc(0, 1.55, 0.62, 0, Math.PI, false); arch.lineTo(-0.62, 0);
  const ag = new T.ExtrudeGeometry(arch, { depth: 0.3, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 36 }); const am = M(ag, plaster); am.position.set(-1.75, 0, -2.6); am.rotation.y = 0.35; scene.add(am);
  const pl = (w, h, x, z, c) => { const m = M(rbox(w, h, w, 0.025), surface('plaster', c, 0.95)); m.position.set(x, h / 2, z); m.rotation.y = 0.3; m.receiveShadow = true; scene.add(m); };
  pl(0.55, 0.75, 1.75, -2.2, '#e9b9ab'); pl(0.5, 0.35, 1.2, -1.75, '#f3e4d8');
  const urn = M(turned([[0, 0], [0.09, 0], [0.13, 0.08], [0.16, 0.2], [0.12, 0.33], [0.075, 0.38], [0.09, 0.42], [0.07, 0.415], [0.05, 0.36]], 40), surface('stone', '#2f6f73', 0.55, { clearcoat: 0.4 })); urn.position.set(1.75, 0.75, -2.2); scene.add(urn);
  const fol = M(FV.Surf.foliage([[0, 0.2, 0, 0.2], [0.14, 0.34, 0.03, 0.15], [-0.13, 0.32, -0.03, 0.16], [0.02, 0.46, 0, 0.14]], 60, 0.13), FV.Surf.leafMat('#7ea276')); fol.position.set(1.75, 1.13, -2.2); scene.add(fol);
  const studio = { scene, groundY: 0.06, lights: L, preset: 'neutral', backdrop: cycM };
  studio.setPreset = k => setStudioPreset(studio, k);
  return studio;
}

/** Studio lighting presets. bg = [wall top, floor]. */
const STUDIO_PRESETS = {
  neutral: { env: 0.56, label: 'Neutral', hemi: ['#fff3e8', '#d3a48f', 0.35], key: ['#ffe9d0', 2.35, [2.6, 4.2, 3.6]], rim: ['#d5e4ff', 1.7], fill: 0.7, exp: 1.0, bg: ['#e2cdd0', '#e9dcda'] },
  warm: { env: 0.5, label: 'Golden', hemi: ['#ffe0bd', '#a8725a', 0.4], key: ['#ffc07a', 3.5, [4, 2.9, 2.6]], rim: ['#ffc9a0', 1.6], fill: 0.3, exp: 1.0, bg: ['#eec39c', '#e8c4a2'] },
  cool: { env: 0.68, label: 'Cool daylight', hemi: ['#eaf3ff', '#a3aebb', 0.45], key: ['#f4f8ff', 2.6, [2, 5, 4]], rim: ['#c4dcff', 1.8], fill: 0.4, exp: 0.98, bg: ['#c2d2dc', '#d5dde2'] },
  evening: { env: 0.2, label: 'Evening', hemi: ['#6a5590', '#231927', 0.4], key: ['#ffb0a8', 3.0, [3.2, 3.2, 2.5]], rim: ['#7ab8ff', 3.2], fill: 0.25, exp: 1.02, bg: ['#4a3252', '#4d3650'] }
};
function setStudioPreset(studio, k) {
  const p = STUDIO_PRESETS[k] || STUDIO_PRESETS.neutral, L = studio.lights;
  L.hemi.color.set(p.hemi[0]); L.hemi.groundColor.set(p.hemi[1]); L.hemi.intensity = p.hemi[2];
  L.key.color.set(p.key[0]); L.key.intensity = p.key[1]; L.key.position.set(...p.key[2]);
  L.rim.color.set(p.rim[0]); L.rim.intensity = p.rim[1]; L.fill.intensity = p.fill;
  const m = studio.backdrop; if (m.map) m.map.dispose();
  m.map = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, p.bg[1]); gr.addColorStop(0.5, p.bg[1]); gr.addColorStop(1, p.bg[0]); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); m.map.wrapT = T.ClampToEdgeWrapping; m.map.repeat.set(1, 1 / 9); m.needsUpdate = true;
  studio.scene.background = new T.Color(p.bg[0]);
  studio.scene.environmentIntensity = p.env; studio.preset = k; studio.exposure = p.exp;
}

function buildPlaza() {
  const scene = new T.Scene(), A = FV.Arch, { surface } = FV.Surf, { at, box, PAL } = A;
  scene.background = new T.Color('#f3dccd'); scene.fog = new T.Fog('#f1ddd0', 26, 74); scene.add(A.sky());
  const key = lights(scene, 19); key.position.set(12, 15, 11); key.intensity = 2.55; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.far = 60; key.shadow.normalBias = 0.035; scene.environmentIntensity = 0.62;
  key.userData.rig.hemi.intensity = 0.62; key.userData.rig.rim.intensity = 0.5;
  const colliders = []; // circles {x,z,r} and boxes {x0,x1,z0,z1}
  const S = new T.Group(); scene.add(S); // static set, merged per material below

  // Ground: dressed-stone paving, a rose inlay around the fountain and a lawn beyond the houses
  const flat = (g, m, y, x = 0, z = 0) => { const o = M(g, m, false); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; S.add(o); return o; };
  flat(FV.Surf.planeUV(new T.PlaneGeometry(38, 38)), surface('paving', '#f0dfcd', 0.88), 0);
  flat(FV.Surf.planeUV(new T.PlaneGeometry(130, 130)), surface('grass', '#a8c08c', 1), -0.06);
  const ringG = (a, b) => { const g = new T.RingGeometry(a, b, 96, 1), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getY(i)); return g; };
  flat(ringG(1.8, 2.75), surface('tiles', '#f3cfc4', 0.6), 0.012); flat(ringG(2.75, 2.92), surface('stone', PAL.teal, 0.7), 0.018); flat(ringG(2.92, 3.7), surface('marble', '#fbefe2', 0.6), 0.012); flat(ringG(3.7, 3.82), surface('stone', '#c98d80', 0.7), 0.018);

  // Fountain
  const F = A.fountain(); S.add(F.group); F.water.forEach(w => scene.add(w)); colliders.push({ x: 0, z: 0, r: 1.95 });

  // Boutique: Atelier Rosé (north side) — recessed display windows, columns, striped awning
  const shop = new T.Group(); shop.position.set(0, 0, -17); S.add(shop);
  const wall = surface('plaster', '#f8dcd4', 0.92), trim = surface('stone', PAL.trim, 0.8), rose = surface('grain', PAL.rose, 0.5, { clearcoat: 0.35, clearcoatRoughness: 0.35 });
  shop.add(at(box(10, 5.2, 5, wall, 0.05), 0, 2.6, -0.5), at(box(10, 2.0, 1.1, wall, 0.04), 0, 4.2, 2.45), at(box(10.1, 0.5, 1.05, surface('stone', '#e2d0c0', 0.9), 0.04, 2), 0, 0.25, 2.48));
  for (const x of [-4.8, -1.12, 1.12, 4.8]) shop.add(at(A.column(2.72, 0.13, trim), x, 0.5, 2.95));
  shop.add(at(box(2.1, 0.02, 1.0, trim, 0.009), 0, 0.5, 2.5));
  for (const x of [-2.96, 2.96]) { // lit display bays
    shop.add(at(box(3.3, 0.06, 0.9, surface('wood', '#d9a77c', 0.6), 0.02), x, 0.52, 2.45), at(box(3.4, 2.7, 0.06, surface('plaster', x < 0 ? '#c9dcd6' : '#f3c5b9', 0.9), 0.02), x, 1.85, 2.02));
    const n = x < 0 ? ['#d4506b', '#fbf2e6', '#2f6f73'] : ['#2f6f73', '#e8b04e', '#9b2d3c']; [-0.95, 0, 0.95].forEach((d, i) => { const f = A.dressForm(n[i], 0.36 + 0.05 * (i % 2)); f.scale.setScalar(1.08); shop.add(at(f, x + d, 0.55, 2.42, 0.3 - i * 0.3)); });
    for (const d of [-0.5, 0.5]) shop.add(at(M(new T.SphereGeometry(0.09, 16, 12), P('#fff2cf', 0.3, { emissive: new T.Color('#ffdf9c'), emissiveIntensity: 1.2 }), false), x + d, 2.86, 2.5));
    const fr = P(PAL.teal, 0.4); shop.add(at(box(3.36, 0.08, 0.08, fr, 0.02, 2), x, 0.58, 2.92), at(box(3.36, 0.1, 0.08, fr, 0.02, 2), x, 3.1, 2.92)); for (const d of [-1.64, -0.55, 0.55, 1.64]) shop.add(at(box(0.055, 2.5, 0.07, fr, 0.02, 2), x + d, 1.84, 2.92));
    const gl = M(new T.PlaneGeometry(3.3, 2.5), P('#dff0f0', 0.04, { transparent: true, opacity: 0.13, depthWrite: false }), false); shop.add(at(gl, x, 1.84, 2.93));
  }
  shop.add(at(A.door(1.7, 2.35, PAL.teal, { double: true, glazed: true, noStep: true }), 0, 0.12, 2.86), at(box(2.05, 3.0, 0.5, wall, 0.03), 0, 1.6, 2.6), at(box(2.4, 0.12, 0.62, trim, 0.04, 2), 0, 0.06, 3.0));
  shop.add(at(A.awning(4.0, 1.2, 0.62, [PAL.rose, PAL.ivory], 9), -3.0, 3.42, 2.98), at(A.awning(4.0, 1.2, 0.62, [PAL.rose, PAL.ivory], 9), 3.0, 3.42, 2.98), at(A.awning(2.0, 1.0, 0.5, [PAL.rose, PAL.ivory], 5), 0, 3.42, 2.98));
  shop.add(at(A.sign('Atelier Rosé', 4.4, 0.72, '#7e2338'), 0, 4.2, 3.05), at(A.cornice(10, 0.5, 0.44, trim, true), 0, 4.88, 2.95));
  for (const x of [-3.9, 3.9]) shop.add(at(A.windowUnit(0.9, 1.0, { arched: true, rows: 2, flowers: '#ef9fae', boxColor: PAL.teal }), x, 3.72, 3.0));
  shop.add(at(A.roof(10.4, 6.4, 1.2, PAL.teal, 0.9), 0, 5.35, 0));
  const ped = new T.Shape(); ped.moveTo(-1.7, 0); ped.lineTo(1.7, 0); ped.quadraticCurveTo(1.1, 0.25, 0.85, 0.8); ped.absarc(0, 0.8, 0.85, 0, Math.PI, false); ped.quadraticCurveTo(-1.1, 0.25, -1.7, 0);
  shop.add(at(M(new T.ExtrudeGeometry(ped, { depth: 0.3, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 20 }), wall), 0, 5.4, 2.95));
  const med = M(new T.CylinderGeometry(0.42, 0.42, 0.08, 40).rotateX(Math.PI / 2), trim); shop.add(at(med, 0, 6.2, 3.32), at(M(new T.TorusGeometry(0.42, 0.04, 10, 48), A.brass()), 0, 6.2, 3.36));
  for (let i = 0; i < 7; i++) { const a = i / 6 * 6.283, p = M(new T.SphereGeometry(0.15, 16, 10), rose); p.scale.set(1, 1, 0.45); shop.add(at(p, i ? Math.cos(a) * 0.16 : 0, 6.2 + (i ? Math.sin(a) * 0.16 : 0), i ? 3.38 : 3.42)); }
  for (const x of [-1.75, 1.75]) { S.add(at(A.topiary(), x, 0, -13.35)); colliders.push({ x, z: -13.35, r: 0.3 }); }
  colliders.push({ x0: -5.2, x1: 5.2, z0: -20.2, z1: -13.85 });
  const shopZone = { x0: -1.0, x1: 1.0, z0: -13.85, z1: -12.9 };
  flat(new T.PlaneGeometry(2, 1), surface('boucle', PAL.rose, 0.95), 0.016, 0, -13.35);

  // Town houses framing the square
  const house = (x, z, w, d, ry, o) => { S.add(at(A.house(Object.assign({ w: ry % Math.PI ? d : w, d: ry % Math.PI ? w : d }, o)), x + Math.sin(ry) * w / 2 * (ry % Math.PI ? 1 : 0), 0, z + (ry % Math.PI ? 0 : Math.cos(ry) * d / 2), ry)); colliders.push({ x0: x - w / 2 - 0.2, x1: x + w / 2 + 0.2, z0: z - d / 2 - 0.2, z1: z + d / 2 + 0.2 }); };
  house(-14, -16, 8, 6, 0, { h: 7, wall: '#f0cdb4', shutters: PAL.teal, flowers: '#ef9fae', roof: '#b9606a', cols: 3 });
  house(14, -16, 8, 6, 0, { h: 6.4, wall: '#cfe0d6', shutters: PAL.rose, flowers: '#fbd38a', roof: '#4d7f80', cols: 3, skip: [1] });
  // Your Loft entrance (right building)
  S.add(at(A.door(1.4, 2.25, PAL.rose, { noStep: true }), 14, 0.05, -12.99), at(A.sign('Your Loft', 2.2, 0.44, '#2f6f73'), 14, 2.72, -12.9));
  for (const x of [12.98, 15.02]) S.add(at(M(FV.Surf.turned([[0, 0], [0.05, 0], [0.1, 0.09], [0.1, 0.2], [0.05, 0.26], [0, 0.27]], 20), P('#fff2cf', 0.3, { emissive: new T.Color('#ffdf9c'), emissiveIntensity: 1.2 }), false), x, 1.95, -12.86));
  flat(new T.PlaneGeometry(1.8, 0.9), surface('boucle', PAL.teal, 0.95), 0.016, 14, -12.35);
  const loftZone = { x0: 13.1, x1: 14.9, z0: -12.8, z1: -12.0 };
  house(-19, 0, 4, 22, Math.PI / 2, { h: 6.2, wall: '#f7e3cc', shutters: '#8fa9b8', flowers: '#ef9fae', roof: '#a9655c', cols: 8 });
  house(19, 0, 4, 22, -Math.PI / 2, { h: 7.6, wall: '#efd0c8', shutters: '#5d8f86', flowers: '#fff1d8', roof: '#8d5a6d', cols: 8 });
  house(-12, 17, 12, 4, Math.PI, { h: 5.6, wall: '#dfe3d2', shutters: '#c9695f', flowers: '#ef9fae', roof: '#4d7f80', cols: 5 });
  house(12, 17, 12, 4, Math.PI, { h: 6.4, wall: '#f8dcb8', shutters: PAL.teal, flowers: '#e97f8e', roof: '#b9606a', cols: 5 });

  // Hedges close the gaps between houses; far roofs and hills sit in the haze
  const hedge = (x, z, w, d, h) => { const n = Math.ceil(Math.max(w, d) / 0.55), b = []; for (let i = 0; i <= n; i++) for (const y of [0.35, h - 0.35]) b.push([x + (w > d ? (i / n - 0.5) * w : 0), y, z + (d > w ? (i / n - 0.5) * d : 0), 0.46]); S.add(M(FV.Surf.foliage(b, 40, 0.2, 0.35, 1), FV.Surf.leafMat('#77a067'))); };
  hedge(-7.5, -16.9, 5, 0.6, 1.5); hedge(7.5, -16.9, 5, 0.6, 1.5); hedge(0, 17, 12.4, 0.6, 1.3); for (const [x, z] of [[-17.6, -12], [17.6, -12], [-17.6, 13], [17.6, 13]]) hedge(x, z, 0.6, 3.2, 1.9);
  const far = (x, z, w, h, c, r) => { const g = A.group(at(box(w, h, 5, surface('plaster', c, 0.95), 0.05, 1, false), 0, h / 2, 0), at(A.roof(w + 0.3, 5.3, 1.6, r, 1.1), 0, h, 0)); g.traverse(o => { o.castShadow = false; }); for (let i = 0; i < w / 1.7 - 1; i++) for (let f = 1; f < h / 2.6; f++) { const q = M(new T.PlaneGeometry(0.7, 1.1), A.roomGlow(), false); g.add(at(q, (i + 1) * 1.7 - w / 2 - 0.4, f * 2.4, 2.53)); } S.add(at(g, x, 0, z, Math.atan2(-x, -z))); };
  [[-8, -29, 8, 7.5, '#efc9b6', '#a9655c'], [7, -30, 9, 9, '#d8dfd0', '#4d7f80'], [22, -27, 8, 8, '#f3dcc2', '#8d5a6d'], [-23, -26, 8, 9, '#e8d3d3', '#4d7f80'], [0, 31, 9, 8, '#f3d3c4', '#b9606a'], [-14, 30, 8, 9.5, '#e6dfcb', '#8d5a6d'], [15, 30, 8, 9, '#cfdcd8', '#a9655c'], [33, 4, 9, 10.5, '#f2dbc6', '#4d7f80'], [-32, -4, 9, 9.5, '#e7cfc6', '#b9606a']].forEach(a => far(...a));
  for (const [x, z, r] of [[-26, -46, 13], [6, -52, 17], [34, -42, 14], [-48, 6, 14], [48, 12, 15], [-18, 48, 14], [22, 50, 16]]) { const m = M(new T.SphereGeometry(r, 32, 12, 0, 6.3, 0, 1.4), surface('grass', '#a3b99a', 1), false); m.scale.y = 0.5; S.add(at(m, x, -1.5, z)); }

  // Planters, trees, lamps, benches
  [[-8, -6], [8, -6], [-8, 7], [8, 7], [-13, -8], [13, -8]].forEach(([x, z], i) => { S.add(at(A.tree({ seed: i, k: 1.12, leaf: ['#8bb077', '#f0b3bd', '#f0b3bd', '#8bb077', '#a3b873', '#8bb077'][i], flower: ['#ef9fae', '#fff1d8', '#fbd38a'][i % 3] }), x, 0, z, i * 1.3)); colliders.push({ x, z, r: 0.95 }); });
  const lampAt = [[-4, -10], [4, -10], [-4, 10], [4, 10], [-11, 0], [11, 0]];
  for (const [x, z] of lampAt) { S.add(at(A.lamp(), x, 0, z)); colliders.push({ x, z, r: 0.25 }); }
  for (const [a, b] of [[0, 1], [0, 4], [4, 2], [2, 3], [3, 5], [5, 1]]) { const p = lampAt[a], q = lampAt[b], l = Math.hypot(p[0] - q[0], p[1] - q[1]); S.add(A.lights([p[0], 3.5, p[1]], [q[0], 3.5, q[1]], l * 0.055, Math.round(l / 0.75))); }
  for (const [x, z, ry] of [[-5, 4, 0], [5, 4, 0], [0, 11, 0]]) { S.add(at(A.bench(), x, 0, z, ry)); colliders.push({ x0: x - 1, x1: x + 1, z0: z - 0.35, z1: z + 0.35 }); }
  FV.Surf.batch(S);
  /** Is a camera point inside a house or a tree crown? */
  const blocked = (x, y, z) => colliders.some(c => c.x0 !== undefined && c.x1 - c.x0 > 3 && x > c.x0 - 0.1 && x < c.x1 + 0.1 && z > c.z0 - 0.1 && z < c.z1 + 0.1 || c.r === 0.95 && y > 1.5 && Math.hypot(x - c.x, z - c.z, (y - 2.6) * 0.9) < 1.5);

  // Coin sparkles
  const coinGeo = FV.Surf.turned([[0, -0.03], [0.13, -0.03], [0.15, -0.045], [0.18, -0.045], [0.19, -0.03], [0.19, 0.03], [0.18, 0.045], [0.15, 0.045], [0.13, 0.03], [0, 0.03]], 40, false).rotateX(Math.PI / 2);
  const coinMat = P('#e8c25c', 0.25, { metalness: 0.8, emissive: new T.Color('#b8862b'), emissiveIntensity: 0.35 });
  const coinSpots = [[-6, -2], [6, -2], [-3, 3], [3, 3], [-10, 4], [10, 4], [-7, -11], [7, -11], [0, 10], [-15, 8], [15, 8], [0, -9]];
  const coins = coinSpots.map(([x, z], i) => { const m = M(coinGeo, coinMat); m.position.set(x, 0.7, z); m.userData = { i, respawn: 0 }; scene.add(m); return m; });

  const rip = surface('ripple', '#8fcbd6', 0.06, { transparent: true, opacity: 0.86, metalness: 0.1 }).normalMap, animate = t => { rip.offset.set(t * 0.035, Math.sin(t * 0.4) * 0.05); };
  return { scene, colliders, coins, animate, blocked, shopZone, loftZone, bounds: { x0: -16.5, x1: 16.5, z0: -16.5, z1: 16.5 }, spawn: { x: 0, z: 6, heading: Math.PI }, fromLoft: { x: 14, z: -11.2, heading: 0 }, fromShop: { x: 0, z: -11.6, heading: 0 } };
}

// ---------- The Loft (apartment) ----------
const ROOM = { x0: -4, x1: 4, z0: -3.5, z1: 3.5, h: 3 };
function buildLoft() {
  const scene = new T.Scene(), A = FV.Arch, { surface } = FV.Surf, { at, box, PAL } = A;
  scene.background = new T.Color('#ead8cf'); scene.environmentIntensity = 0.5;
  const key = lights(scene, 6); key.position.set(3.4, 6.2, 5.2); key.intensity = 2.0; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03;
  key.userData.rig.hemi.intensity = 0.5; key.userData.rig.rim.intensity = 0.35;
  const warm = new T.PointLight('#ffd3a0', 5, 9, 1.6); warm.position.set(0, 2.3, 0); scene.add(warm);
  const S = new T.Group(); scene.add(S);
  const floorMat = surface('wood', '#ffffff', 0.5).clone(), wallMat = surface('plaster', '#ffffff', 0.93).clone(), trim = surface('plaster', '#fff8ef', 0.55), W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0;
  wallMat.normalScale.setScalar(0.4);
  const floor = M(FV.Surf.planeUV(new T.PlaneGeometry(W, D)), floorMat, false);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.name = 'floor'; scene.add(floor);
  S.add(at(box(W + 0.36, 0.22, D + 0.36, trim, 0.05, 2, false), 0, -0.115, 0)); // the room reads as a neat cut-away model
  // walls: plaster above a panelled dado, skirting, picture rail and cornice
  const walls = [], wall = (w, x, z, ry, gaps = []) => {
    const g = new T.Group(); at(g, x, 0, z, ry); scene.add(g); walls.push(g); const m = at(box(w + 0.3, ROOM.h, 0.15, wallMat, 0.02, 1, false), 0, ROOM.h / 2, -0.077); g.add(m);
    const runs = []; let a = -w / 2; for (const [p, q] of gaps) { runs.push([a, p]); a = q; } runs.push([a, w / 2]);
    for (const [p, q] of runs) { const l = q - p, c = (p + q) / 2; if (l < 0.1) continue; g.add(at(box(l, 0.86, 0.018, trim, 0.006, 1, false), c, 0.43, 0.004), at(box(l, 0.13, 0.04, trim, 0.012, 2, false), c, 0.065, 0.012), at(box(l, 0.05, 0.045, trim, 0.014, 2, false), c, 0.88, 0.014));
      const n = Math.max(1, Math.round(l / 0.9)), pw = l / n; for (let i = 0; i < n; i++) g.add(at(A.panel(pw - 0.16, 0.56, trim, 0.03, 0.018), p + (i + 0.5) * pw, 0.5, 0.018)); }
    g.add(at(box(w, 0.09, 0.06, trim, 0.02, 2, false), 0, ROOM.h - 0.05, 0.02), at(box(w, 0.05, 0.1, trim, 0.02, 2, false), 0, ROOM.h - 0.015, 0.03)); return g;
  };
  const back = wall(W, 0, ROOM.z0, 0), left = wall(D, ROOM.x0, 0, Math.PI / 2, [[-2.45, -1.15]]); const right = wall(D, ROOM.x1, 0, -Math.PI / 2);
  // tall window with a painted view, sill and tied-back curtains
  const view = A.canvasTex(512, 384, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#9fcbe4'); l.addColorStop(0.55, '#fbe3cf'); l.addColorStop(1, '#f3c9b4'); g.fillStyle = l; g.fillRect(0, 0, w, h); const c = ['#e2a893', '#cf8b86', '#9db7ac', '#e8bf9c', '#b98a92']; for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = i * 62 - 20 + r * 26, t = h * (0.52 + r * 0.17) + (i * 37 % 40); g.globalAlpha = 0.62 + r * 0.38; g.fillStyle = c[(i + r * 2) % 5]; g.fillRect(x, t, 58, h); g.beginPath(); g.moveTo(x - 5, t); g.lineTo(x + 29, t - 26); g.lineTo(x + 63, t); g.fill(); g.fillStyle = 'rgba(255,240,196,.95)'; for (let k = 0; k < 6; k++) g.fillRect(x + 10 + (k % 2) * 24, t + 14 + (k >> 1) * 28, 12, 16); } g.globalAlpha = 1; });
  const win = new T.Group(); at(win, 1.2, 0.98, 0.005); back.add(win);
  win.add(at(M(new T.PlaneGeometry(2.1, 1.55), new T.MeshStandardMaterial({ map: view, emissive: '#ffffff', emissiveMap: view, emissiveIntensity: 0.62, roughness: 0.2 }), false), 0, 0.775, 0));
  for (const x of [-1.09, 1.09]) win.add(at(box(0.11, 1.7, 0.08, trim, 0.02, 2, false), x, 0.78, 0.03)); win.add(at(box(2.3, 0.11, 0.09, trim, 0.02, 2, false), 0, 1.6, 0.03), at(box(2.46, 0.06, 0.2, trim, 0.025, 2, false), 0, -0.03, 0.08));
  for (const x of [-0.36, 0.36]) win.add(at(box(0.045, 1.55, 0.05, trim, 0.015, 1, false), x, 0.775, 0.02)); win.add(at(box(2.1, 0.045, 0.05, trim, 0.015, 1, false), 0, 1.08, 0.02));
  const cur = surface('linen', '#f6d9cf', 0.9, { side: T.DoubleSide }), rod = M(new T.CylinderGeometry(0.016, 0.016, 3.0, 12).rotateZ(Math.PI / 2), A.brass(), false); back.add(at(rod, 1.2, 2.76, 0.1)); for (const s of [-1, 1]) back.add(at(M(new T.SphereGeometry(0.034, 14, 10), A.brass(), false), 1.2 + s * 1.5, 2.76, 0.1), at(A.curtain(0.72, 2.7, cur, { tie: s, folds: 7 }), 1.2 + s * 1.12, 0.05, 0.1));
  back.add(at(A.flowers([[0, 0.13, 0], [0.06, 0.17, 0.02], [-0.05, 0.18, 0.01]], 0.035, '#ef9fae'), 1.75, 1.0, 0.1), at(M(FV.Surf.turned([[0, 0], [0.045, 0], [0.06, 0.05], [0.05, 0.11], [0.03, 0.13]], 24), surface('stone', PAL.teal, 0.4)), 1.75, 1.0, 0.1));
  // framed prints
  const print = (x, y, w, h, c1, c2, k) => { const t = A.canvasTex(128, 160, (g, W2, H2) => { g.fillStyle = '#fdf6ec'; g.fillRect(0, 0, W2, H2); g.fillStyle = c1; g.beginPath(); g.ellipse(64, 66, 30, 38, k, 0, 7); g.fill(); g.fillStyle = c2; g.beginPath(); g.ellipse(76, 104, 34, 20, -k, 0, 7); g.fill(); g.strokeStyle = '#4a3a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(30, 130); g.quadraticCurveTo(60, 40, 98, 28); g.stroke(); }); back.add(at(box(w + 0.08, h + 0.08, 0.035, A.brass(), 0.012, 2, false), x, y, 0.02), at(M(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: 0.6 }), false), x, y, 0.04)); };
  print(-2.7, 1.95, 0.55, 0.7, '#d4506b', '#e8b04e', 0.4); print(-1.95, 1.8, 0.42, 0.52, '#2f6f73', '#ef9fae', -0.5); print(-1.95, 2.32, 0.3, 0.3, '#e8b04e', '#2f6f73', 1);
  left.add(at(A.door(1.06, 2.14, PAL.rose, { noStep: true }), -1.8, 0, 0.0));
  const dmat = M(FV.Surf.rbox(0.78, 0.02, 1.15, 0.009, 1), surface('boucle', PAL.teal, 0.95), false); dmat.receiveShadow = true; S.add(at(dmat, ROOM.x0 + 0.5, 0.01, 1.8));
  for (const g of [S, back, left, right]) FV.Surf.batch(g, m => m.material === wallMat);

  const furniture = new T.Group(); scene.add(furniture);
  const selRing = M(new T.RingGeometry(0.5, 0.56, 48), new T.MeshBasicMaterial({ color: '#d4506b', transparent: true, opacity: 0.9 }), false);
  selRing.rotation.x = -Math.PI / 2; selRing.position.y = 0.03; selRing.visible = false; scene.add(selRing);
  const world = { cull(cam) { for (const o of walls) o.visible = (cam.x - o.position.x) * Math.sin(o.rotation.y) + (cam.z - o.position.z) * Math.cos(o.rotation.y) > 0; }, scene, floor, furniture, selRing, colliders: [], bounds: { x0: ROOM.x0 + 0.3, x1: ROOM.x1 - 0.3, z0: ROOM.z0 + 0.3, z1: ROOM.z1 - 0.3 },
    exitZone: { x0: ROOM.x0, x1: ROOM.x0 + 0.55, z0: 1.2, z1: 2.4 }, spawn: { x: ROOM.x0 + 1.2, z: 1.8, heading: Math.PI / 2 }, room: ROOM,
    footprint(item) { const d = FV.Decor.byId(item.id), odd = item.rot % 2; return { w: odd ? d.d : d.w, d: odd ? d.w : d.d }; },
    clamp(item, x, z) { const f = world.footprint(item); return [Math.max(ROOM.x0 + f.w / 2, Math.min(ROOM.x1 - f.w / 2, x)), Math.max(ROOM.z0 + f.d / 2, Math.min(ROOM.z1 - f.d / 2, z))]; },
    sync(loft, selected) {
      wallMat.color.set(loft.wall); floorMat.color.set(loft.floor);
      furniture.children.slice().forEach(c => { furniture.remove(c); c.traverse(o => o.geometry && o.geometry.dispose()); });
      world.colliders = [];
      for (const it of loft.items) {
        if (!it.placed) continue;
        const g = FV.Decor.build(it); g.position.set(it.x, 0, it.z); g.rotation.y = -it.rot * Math.PI / 2; furniture.add(g);
        const def = FV.Decor.byId(it.id);
        if (!def.floor) { const f = world.footprint(it); world.colliders.push({ x0: it.x - f.w / 2, x1: it.x + f.w / 2, z0: it.z - f.d / 2, z1: it.z + f.d / 2 }); }
      }
      const sel = selected && loft.items.find(i => i.uid === selected && i.placed);
      selRing.visible = !!sel;
      if (sel) { const f = world.footprint(sel); selRing.position.set(sel.x, 0.03, sel.z); selRing.scale.setScalar(Math.max(f.w, f.d) / 1.1 + 0.2); }
    }
  };
  return world;
}

/** Resolve a circle (character) against colliders; returns corrected x,z. */
function collide(colliders, x, z, r) {
  for (const c of colliders) {
    if (c.r !== undefined) {
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + r;
      if (d < min && d > 1e-6) { x = c.x + dx / d * min; z = c.z + dz / d * min; }
    } else {
      const cx = Math.max(c.x0, Math.min(x, c.x1)), cz = Math.max(c.z0, Math.min(z, c.z1));
      const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 1e-6) { x = cx + dx / d * r; z = cz + dz / d * r; }
        else { // inside: push out along smallest axis
          const opts = [[c.x0 - r - x, 0], [c.x1 + r - x, 0], [0, c.z0 - r - z], [0, c.z1 + r - z]].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
          x += opts[0][0]; z += opts[0][1];
        }
      }
    }
  }
  return [x, z];
}

FV.World = { STUDIO_PRESETS, buildStudio, buildPlaza, buildLoft, collide, environment };
