/* FASHIONVERSE — builds the player character (rig + body + face + hair) from appearance values.
 * Identity = the saved appearance. Clothing never touches anything built here. */
import * as THREE from 'three';
const T = FV.LodThree;
const gs = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));

// ---------- shared materials ----------
const texCache = {};
function proceduralTexture(kind) {
  if (texCache[kind]) return texCache[kind];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  if (kind === 'denim') {
    for (let i = -128; i < 256; i += 4) { g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); }
    for (let n = 0; n < 900; n++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; g.fillRect(Math.random() * 128, Math.random() * 128, 1, 1); }
  } else if (kind === 'knit') {
    for (let x = 0; x < 128; x += 8) for (let y = 0; y < 128; y += 8) { g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 7); g.lineTo(x + 8, y); g.stroke(); }
  } else if (kind === 'grain') {
    for (let n = 0; n < 2600; n++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
  } else if (kind === 'hair') {
    for (let x = 0; x < 128; x++) { g.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.2})`; g.fillRect(x, 0, 1, 128); }
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 4); t.colorSpace = T.SRGBColorSpace;
  return (texCache[kind] = t);
}

const matCache = {};
/** Garment material (delegates to the material library). */
function mat(color, key, double) { return FV.Materials.fabric(key, color, 'solid', double); }
function plain(color, rough, extra) {
  const k = `plain|${color}|${rough}|${JSON.stringify(extra || {})}`;
  return matCache[k] || (matCache[k] = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(color), roughness: rough, metalness: 0 }, extra || {})));
}
/** Skin: warm light bleeds past the terminator (cheap subsurface look). vc = painted warmth from vertex colours. */
function skinMat(color, vc) {
  const k = 'skin|' + color + (vc ? '|v' : '');
  if (matCache[k]) return matCache[k];
  const c = new T.Color(color);
  const m = new T.MeshPhysicalMaterial({ color: c, vertexColors: !!vc, roughness: 0.5, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.45 });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
    #if NUM_DIR_LIGHTS > 0
    { float w = dot(normal, directionalLights[0].direction); float s = smoothstep(-0.55, 0.05, w) * smoothstep(0.55, 0.0, w);
      reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(0.95, 0.30, 0.18) * s * 0.06; }
    #endif`).replace('#include <opaque_fragment>', `{ // the neutral tone mapper subtracts a grey offset that turns skin dark and orange: cancel it so the chosen tone shows
      vec3 o = max(outgoingLight, 0.0); float x = min(o.r, min(o.g, o.b)); outgoingLight = o + (x < 0.04 ? 0.4 * sqrt(x) - x : 0.04) * smoothstep(0.0, 0.1, min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))); }
    #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'fvskin';
  return (matCache[k] = m);
}
function hairMat(color) {
  const k = 'hair|' + color;
  if (matCache[k]) return matCache[k];
  return (matCache[k] = new T.MeshPhysicalMaterial({ color: new T.Color(color), roughness: 0.5, metalness: 0, sheen: 0.6, sheenRoughness: 0.35, sheenColor: new T.Color(color).lerp(new T.Color('#ffffff'), 0.3), side: T.DoubleSide, map: proceduralTexture('hair') }));
}
/** Hair material whose colour comes from vertex colours (base + highlights + per-lock tone). */
function hairMatV(color) {
  const k = 'hairV|' + color;
  if (matCache[k]) return matCache[k];
  return (matCache[k] = new T.MeshPhysicalMaterial({ color: new T.Color('#ffffff'), vertexColors: true, roughness: 0.52, metalness: 0, sheen: 0.7, sheenRoughness: 0.35, sheenColor: new T.Color(color).lerp(new T.Color('#ffd9b8'), 0.25), specularIntensity: 0.8, side: T.DoubleSide, map: proceduralTexture('hair') }));
}
/** Paint hair vertex colours: base colour mixed with a highlight by style (streaks/ombre/balayage/tips/peekaboo). */
function paintHair(group, a) {
  const base = new T.Color(a.hairColor), hl = new T.Color(a.highlightColor), st = a.highlights, c = new T.Color(), v = new T.Vector3();
  group.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(group.matrixWorld).invert();
  group.traverse(o => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    const p = o.geometry.attributes.position, col = new Float32Array(p.count * 3);
    const m = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      const ang = Math.atan2(v.x, v.z), y = v.y;
      let t = 0;
      if (st === 'streaks') t = Math.sin(ang * 9 + 0.7) > 0.55 ? 0.85 : 0;
      else if (st === 'ombre') t = smoothstep(0.02, -0.25, y);
      else if (st === 'balayage') t = smoothstep(0.06, -0.3, y) * (0.55 + 0.45 * Math.sin(ang * 6));
      else if (st === 'tips') t = smoothstep(-0.12, -0.35, y);
      else if (st === 'peekaboo') t = y < 0.0 && v.z < 0.04 && Math.abs(v.x) > 0.06 ? 1 : 0;
      else if (st === 'frontpiece') t = v.z > 0.06 && Math.abs(v.x) > 0.03 && Math.abs(v.x) < 0.08 ? 1 : 0;
      c.copy(base).lerp(hl, t).multiplyScalar(((o.geometry.userData.tone || 1) * (0.84 + 0.3 * smoothstep(-0.12, 0.13, y))));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    o.geometry.setAttribute('color', new T.BufferAttribute(col, 3));
  });
}
function smoothstep(a, b, v) { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }
const shade = (hex, k) => '#' + new T.Color(hex).multiplyScalar(k).getHexString();

function mesh(geo, material, cast = true) {
  const m = new T.Mesh(geo, material);
  m.castShadow = cast; m.receiveShadow = true;
  return m;
}
/** Recompute normals then average them across duplicated seam vertices (lathe/sphere seams). */
function weld(geo) {
  geo.computeVertexNormals();
  const p = geo.attributes.position, n = geo.attributes.normal, map = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    (map.get(key) || map.set(key, []).get(key)).push(i);
  }
  const v = new T.Vector3();
  for (const ids of map.values()) {
    if (ids.length < 2) continue;
    v.set(0, 0, 0); for (const i of ids) v.add(new T.Vector3(n.getX(i), n.getY(i), n.getZ(i)));
    v.normalize(); for (const i of ids) n.setXYZ(i, v.x, v.y, v.z);
  }
  return geo;
}

// ---------- head shape ----------
/** Soft rounded-square/oval head: full cheeks, short rounded chin. */
function headPoint(nx, ny, nz, inflate = 0) {
  const b = FV.body, a = b.look, H = b.head, r = H.r;
  let x = nx * r * H.scale[0], y = ny * r * H.scale[1], z = nz * r * H.scale[2];
  if (ny < 0) {
    const k = ny * ny, jn = 0.15 - 0.11 * a.jaw;
    x *= 1 - jn * k; z = z * (1 - 0.05 * k) + 0.008 * k * Math.max(0, nz);
    if (ny < -0.6) { const c = (-ny - 0.6) / 0.4; y -= (0.003 + 0.009 * a.chin) * c * c * Math.max(0, nz); x *= 1 - (0.03 + 0.1 * a.chin) * c; }
  }
  if (nz > 0) { const cb = (0.006 + 0.006 * a.cheeks) * gs(ny, -0.32, 0.28) * gs(Math.abs(nx), 0.58, 0.28) * nz; z += cb * 0.7; x += Math.sign(nx) * cb * 0.9; }
  const s = 1 + inflate / r;
  return [x * s, y * s, z * s];
}
/** Smooth head surface at (x, y), without the sculpted nose. */
function headSurfaceZ(x, y) {
  const b = FV.body, a = b.look, H = b.head, r = H.r, rx = r * H.scale[0], ry = r * H.scale[1];
  const ny = Math.max(-1, Math.min(1, y / ry)), k = ny < 0 ? ny * ny : 0;
  let nx = x / (rx * (1 - (0.15 - 0.11 * a.jaw) * k)); nx = Math.max(-0.98, Math.min(0.98, nx));
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  return headPoint(nx, ny, nz)[2];
}
/** Sculpted facial relief added to the front of the head: nose, sockets, brow, muzzle, chin. */
function relief(x, y) {
  const F = FV.body.face, a = FV.body.look, ax = Math.abs(x), ny = F.noseY, nw = 1 + 0.25 * a.noseWidth;
  const top = F.eyeY + 0.012, by = (ny + top) / 2;
  return 0.0155 * gs(x, 0, 0.0088 * nw) * gs(y, ny, y > ny ? 0.0125 : 0.0085)
    + (0.0045 + 0.003 * a.noseBridge) * gs(x, 0, 0.0075) * gs(y, by, 0.02 + 0.004 * a.noseLength)
    + 0.0052 * gs(ax, 0.0105 * nw, 0.006) * gs(y, ny - 0.003, 0.0065)
    - 0.004 * gs(ax, F.eyeX, 0.022) * gs(y, F.eyeY + 0.008, 0.02)
    + 0.0055 * gs(ax, F.eyeX + 0.004, 0.026) * gs(y, F.eyeY - 0.036, 0.014)
    + 0.0025 * gs(ax, 0.04, 0.028) * gs(y, F.eyeY + 0.042, 0.013)
    + 0.0045 * gs(x, 0, 0.034) * gs(y, F.mouthY, 0.018)
    - 0.0022 * gs(x, 0, 0.02) * gs(y, F.mouthY - 0.02, 0.006)
    + 0.0035 * gs(x, 0, 0.022) * gs(y, F.mouthY - 0.036, 0.012);
}
const surfZ = (x, y) => headSurfaceZ(x, y) + relief(x, y);
/** Sphere segment wrapped onto the head shape. hide(x,y,z) → true pushes that vertex inside the head. */
function headGeo(ws, hs, phiS, phiL, thS, thL, inflate, hide, bump, sculpt) {
  const geo = new T.SphereGeometry(1, ws, hs, phiS, phiL, thS, thL), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i), ny = p.getY(i), nz = p.getZ(i);
    const inf = inflate + (bump ? bump(nx, ny, nz) : 0);
    let [x, y, z] = headPoint(nx, ny, nz, inf);
    if (sculpt && nz > 0) z += relief(x, y) * smoothstep(0, 0.35, nz);
    if (hide && hide(x, y, z)) [x, y, z] = headPoint(nx, ny, nz, -0.004);
    p.setXYZ(i, x, y, z);
  }
  return weld(geo);
}
/** Tube through points with a radius function of t (0..1); flat squashes depth. */
function vtube(pts, rf, segs = 20, rad = 8, flat = 1) {
  segs = FV.Q(segs, 6); rad = FV.Q(rad, 5);
  const curve = new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new T.Vector3(...p))), g = new T.TubeGeometry(curve, segs, 1, rad, false), p = g.attributes.position, c = new T.Vector3();
  for (let i = 0; i <= segs; i++) { const t = i / segs, r = Math.max(1e-5, rf(t)); curve.getPointAt(t, c); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r * flat); } }
  g.computeVertexNormals(); return g;
}

// ---------- build ----------
function build(look) {
  const a = FV.APPEARANCE.sanitize(look || FV.APPEARANCE.DEFAULT);
  FV.body = FV.APPEARANCE.deriveBody(a);
  const S = FV.body, skin = skinMat(a.skin), K = FV.Skin;
  const root = new T.Group(); root.name = 'root'; root.scale.setScalar(S.scale);
  const bones = { root }, parts = { hands: [], feet: [] }, rig = { root, bones, parts, look: a, lift: 0, pitch: 0 };
  const B = (name, parent, x, y, z) => { const o = new T.Object3D(); o.name = name; o.position.set(x, y, z); parent.add(o); bones[name] = o; return o; };
  const style = HAIR[a.hairStyle] || HAIR.bob, H = S.head, base = FV.SPEC.head, F = S.face;

  // skeleton
  const hips = B('hips', root, 0, S.hipHeight, 0), spine = B('spine', hips, 0, 0.12, 0), chest = B('chest', spine, 0, 0.18, 0);
  const neck = B('neck', chest, 0, S.neck.y - 0.30, 0), head = B('head', neck, 0, S.neck.len, 0), headC = B('headC', head, 0, H.centerY, 0);
  headC.scale.setScalar(H.k);
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? 1 : -1, A = S.arm, L = S.leg;
    const sh = B('shoulder.' + side, chest, sx * S.shoulder.x, S.shoulder.y - 0.30, 0); sh.rotation.z = sx * A.restZ;
    const ua = B('upperArm.' + side, sh, 0, 0, 0), fa = B('foreArm.' + side, ua, 0, -A.upperLen, 0); B('hand.' + side, fa, 0, -A.foreLen, 0);
    const ul = B('upperLeg.' + side, hips, sx * L.x, L.y, 0), ll = B('lowerLeg.' + side, ul, 0, -L.upperLen, 0); B('foot.' + side, ll, 0, -L.lowerLen, 0);
  }
  const E = eyeSpec(a);
  for (const sx of [1, -1]) { // eyelids are bones so characters blink
    const eg = new T.Group(); eg.position.set(sx * F.eyeX, F.eyeY, E.z); eg.rotation.set(0, sx * 0.3, sx * (0.05 + a.eyeTilt * 0.18)); eg.scale.set(E.rx * 1.07, E.ry * 1.07, E.rz * 1.12); headC.add(eg);
    B(sx > 0 ? 'lid.L' : 'lid.R', eg, 0, 0, 0);
  }
  const hairScale = new T.Vector3(H.r * H.scale[0] / (0.115 * 0.92), H.r * H.scale[1] / (0.115 * 1.05), H.r * H.scale[2] / (0.115 * 0.96));
  const vol = 1 + 0.1 * a.hairVolume * (style.short ? 0.4 : 1); hairScale.x *= vol; hairScale.z *= vol;
  const hat = B('hat', headC, 0, (style.lift || 0) * hairScale.y, 0); hat.scale.copy(hairScale).multiplyScalar(style.hatScale || 1); // follows hair volume
  K.bind(rig);

  // body: torso, neck, continuous limbs
  const solid = [], hands = [], feet = [], add = (bone, o, list = solid) => { bones[bone].add(o); list.push(o); return o; };
  const tg = new T.LatheGeometry(new T.CatmullRomCurve3(S.torsoProfile.map(([r, y]) => new T.Vector3(r, y, 0)), false, 'centripetal').getPoints(FV.Q(52, 26)).map(v => new T.Vector2(Math.max(0, v.x), v.y)), FV.Q(56, 28));
  FV.applyTorsoBump(tg, 0, S.depthScale); 
  const torso = mesh(tg, skin); torso.scale.z = S.depthScale; { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 - 0.25 * smoothstep(-0.05, -0.1, p.getY(i)))); K.blendTorso(rig, tg, S.depthScale); } add('hips', torso);
  const nr = S.neck.r, neckPts = [[nr * 1.75, -0.05], [nr * 1.35, -0.025], [nr * 1.1, 0.0], [nr, 0.02], [nr * 0.97, S.neck.len], [nr * 1.0, S.neck.len + 0.05]].map(([r, y]) => new T.Vector2(r, y));
  const neckM = mesh(weld(new T.LatheGeometry(neckPts, 32)), skin); neckM.scale.z = 0.94; add('neck', neckM);
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? 1 : -1, A = S.arm, L = S.leg;
    add('root', K.sweep(rig, 'arm', side, -K.ARM_IN, A.upperLen + A.foreLen + 0.008, (v, th) => K.armR(v) * (1 - 0.34 * Math.abs(Math.cos(th)) * smoothstep(-0.075, 0, v - A.upperLen - A.foreLen)), skin, { seg: 22 }));
    add('shoulder.' + side, mesh(new T.SphereGeometry(S.shoulder.r * 0.62, 16, 12), skin));
    add('root', K.sweep(rig, 'leg', side, -0.05, L.upperLen + L.lowerLen + 0.024, v => K.legR(v) * (1 - 0.12 * smoothstep(-0.05, 0, v - L.upperLen - L.lowerLen)) * (1 - 0.4 * smoothstep(0.004, 0.024, v - L.upperLen - L.lowerLen)), skin, { seg: 26 }));
    add('lowerLeg.' + side, mesh(new T.SphereGeometry(L.upperR2 * 0.94, 16, 12), skin));
    const hg = new T.Group(); buildHand(hg, skin, sx, A.foreR2 * 1.22, a); add('hand.' + side, hg, hands);
    add('foot.' + side, footMesh(skin, sx), feet);
  }
  const before = headC.children.slice(); buildHead(headC, a, skin, E, bones);
  for (const o of headC.children) if (!before.includes(o)) solid.push(o);
  for (const s of ['L', 'R']) solid.push(...bones['lid.' + s].children);

  const hair = new T.Group(); hair.name = 'hair'; hair.scale.copy(hairScale); headC.add(hair);
  style.build(hair, hairMatV(a.hairColor), a, (1 + 0.4 * a.hairLength) * 0.74);
  paintHair(hair, a); solid.push(hair);

  K.flatten(rig, solid); parts.hands = K.flatten(rig, hands); parts.feet = K.flatten(rig, feet);
  root.traverse(o => { o.userData.identity = true; if (o.isMesh && !o.material.transparent) o.renderOrder = -1; }); // front layers first: clothes, body, scenery
  return rig;
}
/** Bare foot: smooth last, heel, ankle and five toes. */
function footMesh(skin, sx) {
  const g = new T.Group(), o = (r, x, y, z, a, b, c) => { const m = mesh(new T.SphereGeometry(r, 18, 12), skin); m.position.set(x, y, z); m.scale.set(a, b, c); g.add(m); };
  const last = mesh(new T.CapsuleGeometry(0.034, S_foot(), 8, 18), skin); last.rotation.x = Math.PI / 2 + 0.1; last.scale.set(0.92, 1, 0.68); last.position.set(0, -0.015, 0.058); g.add(last);
  o(0.034, 0, -0.012, -0.004, 0.86, 0.95, 1); o(0.03, 0, 0.0, 0.02, 0.9, 0.85, 1.1);
  [[-0.021, 0.0115, 0.142], [-0.0065, 0.0092, 0.145], [0.006, 0.0085, 0.141], [0.0165, 0.0078, 0.134], [0.0255, 0.0072, 0.124]].forEach(([x, r, z]) => o(r, x * sx, -0.031 + r * 0.2, z, 0.92, 0.85, 1.35));
  return g;
}
const S_foot = () => FV.body.leg.footLen - 0.095;

/** Hand: Blender-authored GLB (fingers + nails) when loaded, procedural mitten otherwise. Returns its meshes. */
function buildHand(hand, skin, sx, wristR, a) {
  const k = wristR / 0.026, out = [];
  const inst = FV.Assets && FV.Assets.instance('hand', { skin, nail: nailMat(a) });
  if (inst) {
    inst.scale.set(sx * k, k, k);
    const len = 1 + 0.9 * a.nailLength, shapeK = a.nailShape === 'stiletto' ? 0.7 : a.nailShape === 'square' ? 1.12 : 1;
    inst.traverse(o => { if (o.isMesh) { o.castShadow = true; out.push(o); if (/^nail/.test(o.name)) { o.scale.y *= len; o.scale.z *= shapeK; o.position.y -= 0.003 * (len - 1); } } });
    hand.add(inst);
    return out;
  }
  const palm = mesh(new T.SphereGeometry(0.033 * k, 18, 14), skin);
  palm.scale.set(0.58, 1.25, 1.05); palm.position.y = -0.04 * k; hand.add(palm); out.push(palm);
  const fingers = mesh(new T.CapsuleGeometry(0.017 * k, 0.04 * k, 6, 12), skin);
  fingers.scale.set(0.75, 1, 1.75); fingers.position.set(0, -0.085 * k, 0.004); fingers.rotation.x = -0.12; hand.add(fingers); out.push(fingers);
  const th = mesh(new T.CapsuleGeometry(0.0085 * k, 0.03 * k, 4, 10), skin);
  th.position.set(-sx * 0.004, -0.05 * k, 0.026 * k); th.rotation.set(0.5, 0, -sx * 0.35); hand.add(th); out.push(th);
  return out;
}

// ---------- face ----------
/** Eyeball ellipsoid radii and depth (head space). Large and expressive; sliders scale around that. */
function eyeSpec(a) {
  const F = FV.body.face, r = 0.0262 * (1 + 0.16 * a.eyeSize), rx = r, ry = r * 1.1 * (1 + 0.05 * a.eyeOpen), rz = r * 0.8;
  return { r, rx, ry, rz, z: headSurfaceZ(F.eyeX, F.eyeY) - rz + 0.0072 };
}
const eyeTex = {};
/** Painted eye: warm white, limbal ring, layered iris with light pooled at the bottom, large pupil. Front = u 0.25. */
function eyeTexture(color) {
  if (eyeTex[color]) return eyeTex[color];
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), cx = 256, cy = 256, R = 112;
  g.fillStyle = '#fbf7f3'; g.fillRect(0, 0, 1024, 512);
  let gr = g.createRadialGradient(cx, cy, R, cx, cy, R * 2.1); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(214,160,150,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
  const lift = k => '#' + new T.Color(color).lerp(new T.Color(k > 0 ? '#ffcf9a' : '#0a0504'), Math.abs(k)).getHexString();
  gr = g.createLinearGradient(0, cy - R, 0, cy + R); gr.addColorStop(0, lift(-0.55)); gr.addColorStop(0.5, lift(0.05)); gr.addColorStop(1, lift(0.42)); g.fillStyle = gr; g.fillRect(cx - R, cy - R, R * 2, R * 2);
  for (let i = 0; i < 90; i++) { const t = i / 90 * 6.283; g.strokeStyle = i % 2 ? 'rgba(255,220,170,0.13)' : 'rgba(0,0,0,0.13)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx + Math.cos(t) * R * 0.45, cy + Math.sin(t) * R * 0.45); g.lineTo(cx + Math.cos(t) * R * 0.92, cy + Math.sin(t) * R * 0.92); g.stroke(); }
  g.restore();
  g.strokeStyle = lift(-0.75); g.lineWidth = 11; g.globalAlpha = 0.85; g.beginPath(); g.arc(cx, cy, R - 4, 0, 7); g.stroke(); g.globalAlpha = 1;
  gr = g.createRadialGradient(cx, cy, R * 0.38, cx, cy, R * 0.55); gr.addColorStop(0, '#060303'); gr.addColorStop(0.75, '#060303'); gr.addColorStop(1, 'rgba(6,3,3,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 0.55, 0, 7); g.fill();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return (eyeTex[color] = t);
}
const eyeMat = color => matCache['eye' + color] || (matCache['eye' + color] = new T.MeshPhysicalMaterial({ map: eyeTexture(color), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 0.6 }));

function buildHead(hc, a, skin, E, bones) {
  const F = FV.body.face, brow = shade(a.hairColor, 0.8);
  // head: sculpted surface with painted warmth (cheeks, nose, ears), highlighter and blush
  const hg = headGeo(104, 80, 0, Math.PI * 2, 0, Math.PI, 0, null, null, true), hp = hg.attributes.position, col = new Float32Array(hp.count * 3);
  const sk = new T.Color(a.skin), ratio = (hex, k) => { const c = new T.Color(hex); return [c.r / Math.max(0.02, sk.r), c.g / Math.max(0.02, sk.g), c.b / Math.max(0.02, sk.b)].map(v => 1 + (Math.min(3, v) - 1) * k); };
  const hr = ratio(a.hairColor, 1), bl = ratio(a.blushColor, 1), warm = [1.04, 0.9, 0.88], gl = 0.22 * a.glow;
  for (let i = 0; i < hp.count; i++) {
    const x = Math.abs(hp.getX(i)), y = hp.getY(i), front = hp.getZ(i) > 0 ? 1 : 0;
    const w = front * (0.5 * gs(hp.getX(i), 0, 0.017) * gs(y, F.noseY, 0.016) + 0.35 * gs(x, 0.066, 0.034) * gs(y, F.noseY - 0.006, 0.026) + 0.2 * gs(y, -0.115, 0.03));
    const b = front * Math.min(0.75, 0.62 * a.blush) * gs(x, 0.068, 0.025) * gs(y, F.noseY - 0.004, 0.019), h = front * gl * (gs(x, 0.066, 0.02) * gs(y, F.eyeY - 0.034, 0.008) + gs(x, 0, 0.004) * gs(y, F.noseY + 0.012, 0.014));
    // stubble: painted jaw/upper-lip shade with soft edges, clear of the lips
    const sb = a.facialHair === 'stubble' && hp.getZ(i) > -0.03 ? 0.42 * Math.max(smoothstep(F.noseY - 0.028, F.noseY - 0.055, y + 0.25 * Math.max(0, 0.06 - x)), gs(y, F.mouthY + 0.017, 0.006) * smoothstep(0.045, 0.03, x)) * (1 - gs(x, 0, 0.03) * gs(y, F.mouthY, 0.009)) : 0;
    for (let c = 0; c < 3; c++) col[i * 3 + c] = (1 + ((hr[c] - 1) * sb)) * (1 + (warm[c] - 1) * w) * (1 + (bl[c] - 1) * b) * (1 + h);
  }
  hg.setAttribute('color', new T.BufferAttribute(col, 3));
  const headSkin = skinMat(a.skin, true); hc.add(mesh(hg, headSkin));

  const ink = plain('#1a1012', 0.5), browMat = plain(brow, 0.85), eye = eyeMat(a.eyeColor);
  const hi = plain('#ffffff', 0.1, { emissive: new T.Color('#ffffff'), emissiveIntensity: 0.9 });
  const shadow = a.shadowAmount > 0.02 ? '#' + sk.clone().lerp(new T.Color(a.shadowColor), 0.8 * a.shadowAmount).getHexString() : '#' + sk.clone().multiply(new T.Color(0.98, 0.91, 0.89)).getHexString();
  const lidM = skinMat(shadow), lowM = skinMat('#' + sk.clone().multiply(new T.Color(1, 0.96, 0.95)).getHexString());
  // lid edges arc over the eye: the rim plane is tipped back (upper) / forward (lower), so corners sit lower than the middle
  const UT = 0.62, LT = -0.42, elev = (10 + 9 * a.eyeOpen - (a.lid === 'mono' ? 6 : a.lid === 'hooded' ? 7 : 0)) * Math.PI / 180, thU = Math.PI / 2 - elev;
  const tipped = (phi, th, k, tl) => { const x = Math.sin(phi) * Math.sin(th) * k, y = Math.cos(th) * k, z = Math.cos(phi) * Math.sin(th) * k; return [x, y * Math.cos(tl) + z * Math.sin(tl), z * Math.cos(tl) - y * Math.sin(tl)]; };
  const rimPt = (phi, th, k = 1) => tipped(phi, th, k, UT);
  for (const sx of [1, -1]) {
    const side = sx > 0 ? 'L' : 'R', lid = bones['lid.' + side];
    const ball = mesh(new T.SphereGeometry(1, 40, 28), eye, false); ball.scale.set(E.rx, E.ry, E.rz); ball.position.set(sx * F.eyeX, F.eyeY, E.z); ball.rotation.set(-0.02, sx * 0.1, 0); hc.add(ball);
    // two soft catchlights, same side on both eyes (one key light)
    for (const [px, py, r, f] of [[0.34, 0.36, 0.2, 1], [-0.3, -0.34, 0.1, 1]]) { const h = mesh(new T.SphereGeometry(r * E.r, 14, 10), hi, false); const z = Math.sqrt(1 - px * px - py * py); h.scale.set(1, 1.15, 0.22); h.position.set(sx * F.eyeX + px * E.rx + sx * 0.0014, F.eyeY + py * E.ry * f, E.z + z * E.rz + 0.0007); h.rotation.set(-py * 0.8, px * 0.9, 0); hc.add(h); }
    // upper lid (on its bone) with lash line, wing, lashes
    lid.add(mesh(new T.SphereGeometry(1, 36, 14, 0, Math.PI * 2, 0, thU).rotateX(-UT), lidM, false));
    const outer = sx * 1.32, inner = -sx * 1.2, liner = a.liner !== 'none' ? { thin: 0.02, wing: 0.032, smoky: 0.045 }[a.liner] : 0, lw = 0.034 + 0.03 * a.lashes;
    const line = (w, mt, k, wing) => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14, p = rimPt(inner + (outer - inner) * t, thU + 0.012, k); if (wing && t > 0.86) { const q = (t - 0.86) / 0.14; p[0] += sx * 0.16 * q * wing; p[1] += 0.2 * q * wing; p[2] += 0.05 * q; } pts.push(p); } return mesh(vtube(pts, t => w * (0.3 + 0.9 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.62))) * (1 - 0.75 * smoothstep(0.86, 1, t)), 34, 7), mt, false); };
    lid.add(line(lw, ink, 1.005, 0.35 + 0.5 * a.lashes));
    if (liner) lid.add(line(liner + lw, plain(a.linerColor, 0.45), 1.0, a.liner === 'thin' ? 0.4 : 1.2));
    if (a.lashes > 0.25) for (let i = 0; i < 6; i++) { const t = 0.5 + i * 0.095, ph = inner + (outer - inner) * t, p = rimPt(ph, thU, 1.0), len = (0.16 + 0.2 * a.lashes) * (0.7 + 0.5 * Math.sin((t - 0.35) * 3)), q = [p[0] + Math.sin(ph) * len * 0.75, p[1] + len * 0.35, p[2] + Math.cos(ph) * len * 0.55], e = [q[0] + Math.sin(ph) * len * 0.35, q[1] + len * 0.6, q[2] + 0.01]; lid.add(mesh(vtube([p, q, e], u => 0.024 * (1 - u) + 0.002, 8, 5), ink, false)); }
    // fold above the lid
    if (a.lid !== 'mono') { const eg = lid.parent, th = thU - (a.lid === 'hooded' ? 0.12 : 0.3), pts = []; for (let i = 0; i <= 10; i++) pts.push(rimPt(inner * 0.92 + (outer - inner) * 0.92 * i / 10, th, a.lid === 'hooded' ? 1.06 : 1.02)); const f = mesh(vtube(pts, t => (a.lid === 'hooded' ? 0.11 : 0.05) * Math.sin(Math.PI * (0.1 + 0.8 * t)), 22, 8), skin, false); f.userData.k = 1; eg.add(f); eg.updateMatrix(); f.applyMatrix4(eg.matrix); hc.add(f); }
    { const eg = lid.parent, lo = mesh(new T.SphereGeometry(1, 36, 10, 0, Math.PI * 2, Math.PI * 0.6 + 0.05 * a.eyeOpen, Math.PI * 0.4 - 0.05 * a.eyeOpen).rotateX(-LT), lowM, false); eg.updateMatrix(); lo.scale.setScalar(0.965); lo.updateMatrix(); lo.applyMatrix4(eg.matrix); hc.add(lo);
      const pts = []; for (let i = 0; i <= 10; i++) pts.push(tipped(inner * 0.8 + (outer - inner * 0.8) * i / 10, Math.PI * 0.6 + 0.05 * a.eyeOpen, 0.965, LT)); const ll = mesh(vtube(pts, t => 0.008 + 0.014 * t + (a.liner === 'smoky' ? 0.02 : 0), 18, 6), a.liner === 'smoky' ? plain(a.linerColor, 0.6) : plain(shade(a.skin, 0.45), 0.7), false); ll.applyMatrix4(eg.matrix); hc.add(ll); }
    // brow: thick tapered form lying on the brow ridge
    const BS = BROWS[a.browStyle] || BROWS.natural, bt = 0.0046 * (1 + 0.5 * a.browThick) * BS[1], arch = (0.005 + 0.004 * a.browArch) * BS[2] * (a.browStyle === 'straight' ? 0.3 : 1), bp = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, x = sx * (F.eyeX - 0.024 + 0.055 * t), y = F.eyeY + E.ry + 0.0165 + arch * Math.sin(Math.PI * Math.min(1, t * 1.05) * 0.86) - 0.004 * t * t; bp.push([x, y, surfZ(x, y) + 0.0008]); }
    hc.add(mesh(vtube(bp, t => bt * (0.62 + 0.5 * Math.sin(Math.PI * (0.18 + t * 0.55))) * (1 - 0.8 * smoothstep(0.72, 1, t)) * (0.18 + 0.82 * Math.sqrt(smoothstep(0, 0.2, t))), 26, 9, 0.7), browMat, false));
    // ear: shell, helix rim, inner bowl
    const es = 1 + 0.18 * a.earSize, eg = new T.Group(); eg.position.set(sx * F.earX * 1.02, F.noseY + 0.024, -0.006); eg.rotation.set(0, sx * 0.42, sx * -0.06); eg.scale.set(es, es, es); hc.add(eg);
    const sh = mesh(new T.SphereGeometry(0.026, 20, 16), skin); sh.scale.set(0.38, 1.08, 0.74); eg.add(sh);
    eg.add(mesh(vtube([[sx * 0.004, -0.02, 0.006], [sx * 0.008, -0.022, -0.008], [sx * 0.011, -0.004, -0.0185], [sx * 0.012, 0.016, -0.014], [sx * 0.011, 0.0265, 0.001], [sx * 0.008, 0.02, 0.013], [sx * 0.004, 0.008, 0.012]], t => 0.0046 * (0.75 + 0.35 * Math.sin(Math.PI * t)), 28, 8), skin));
    const inn = mesh(new T.SphereGeometry(0.013, 14, 10), lowM); inn.scale.set(0.45, 1.05, 0.72); inn.position.set(sx * 0.0065, -0.001, 0.001); eg.add(inn);
  }
  if (a.mark !== 'none') {
    const [mx, my] = { cheek: [0.058, -0.056], lip: [0.034, F.mouthY + 0.014], eye: [0.074, F.eyeY - 0.022] }[a.mark] || [0.05, -0.05];
    const mm = mesh(new T.SphereGeometry(0.0022, 10, 8), plain(shade(a.skin, 0.38), 0.8), false); mm.scale.z = 0.4; mm.position.set(mx, my, surfZ(mx, my) + 0.0003); hc.add(mm);
  }
  if (a.freckles > 0.02) {
    const fm = plain(shade(a.skin, 0.62), 0.9, { transparent: true, opacity: Math.min(1, 0.2 + 0.6 * a.freckles), depthWrite: false });
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    for (let i = 0, n = Math.round(10 + 26 * a.freckles); i < n; i++) {
      const fx = (rnd() * 2 - 1) * 0.078, fy = F.noseY + 0.01 - rnd() * 0.03; if (Math.hypot(Math.abs(fx) - F.eyeX, fy - F.eyeY) < E.ry * 1.05) continue;
      const d = mesh(new T.SphereGeometry(0.0013 + rnd() * 0.0011, 8, 6), fm, false); d.scale.z = 0.3; d.position.set(fx, fy, surfZ(fx, fy) + 0.0003); d.rotation.y = fx * 7; hc.add(d);
    }
  }
  // lips: sculpted upper (cupid's bow) and lower forms meeting on a soft smile line
  const lip = skinLip(a), my = F.mouthY, lf = a.lipFull, W = F.mouthW * 0.6, sm = 0.14 + 0.2 * a.smile;
  const midY = u => my + W * sm * (u * u * 1.25 - 0.25);
  const form = up => { const NU = 30, NV = 9, pos = [], idx = [], H = up ? 0.0072 * (1 + 0.45 * lf) : 0.0095 * (1 + 0.45 * lf);
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { const u = -1 + 2 * i / NU, v = j / NV, end = Math.pow(Math.max(0, 1 - u * u), up ? 0.62 : 0.72), h = H * end * (up ? 1 - 0.28 * gs(u, 0, 0.16) + 0.1 * gs(Math.abs(u), 0.28, 0.16) : 1);
      const x = u * W, y = midY(u) + (up ? 1 : -1) * v * h; pos.push(x, y, surfZ(x, y) - 0.0007 + (up ? 0.0042 : 0.0055) * (1 + 0.4 * lf) * Math.pow(Math.sin(Math.PI * (0.16 + 0.84 * v)), 0.8) * Math.pow(end, 0.8)); }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const p = i * (NV + 1) + j, q = p + NV + 1; up ? idx.push(p, q, p + 1, p + 1, q, q + 1) : idx.push(p, p + 1, q, p + 1, q + 1, q); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  hc.add(mesh(form(true), lip, false), mesh(form(false), lip, false));
  const mp = []; for (let i = 0; i <= 12; i++) { const u = (-1 + i / 6) * 1.06, x = u * W, y = midY(u) + (Math.abs(u) > 1 ? 0.0006 : 0); mp.push([x, y, surfZ(x, y) + 0.0006]); }
  hc.add(mesh(vtube(mp, t => 0.0004 + 0.001 * Math.sin(Math.PI * t), 26, 6), plain(shade('#' + lip.color.getHexString(), 0.32), 0.7), false));

  // facial hair
  const fhm = hairMat(a.hairColor), mw = W * 1.7;
  const lipHide = (x, y) => Math.abs(x) < W * 1.12 && y > my - 0.0135 && y < my + 0.0105;
  if (a.facialHair === 'beard') {
    hc.add(mesh(headGeo(90, 44, Math.PI / 2 - 1.45, 2.9, Math.PI * 0.5, Math.PI * 0.5, 0.006,
      (x, y) => lipHide(x, y) || (y > my + 0.008 && Math.abs(x) < 0.078) || (y > F.noseY + 0.02),
      (nx, ny) => 0.0022 * Math.sin(Math.atan2(nx, -ny) * 34) + 0.007 * Math.max(0, -ny - 0.55), true), fhm));
  }
  if (a.facialHair === 'mustache' || a.facialHair === 'beard') for (const sx of [1, -1]) {
    const p = [[0.0005, 0.0172], [0.012, 0.0165], [0.024, 0.0105], [0.034, 0.0045]].map(([x, y]) => [sx * x * mw / 0.046, my + y, surfZ(sx * x, my + y) + 0.002]);
    hc.add(mesh(vtube(p, t => 0.0064 * Math.pow(Math.sin(Math.PI * (0.06 + 0.92 * t)), 0.7), 18, 9, 0.8), fhm));
  }
}
/** Lip colour blended toward skin by (1 - lipstick strength); finish = matte / satin / gloss. */
function skinLip(a) {
  const c = '#' + new T.Color(a.lipColor).lerp(new T.Color(a.skin), 0.3 * (1 - a.lipIntensity)).getHexString();
  const k = `lip|${c}|${a.lipFinish}`;
  if (matCache[k]) return matCache[k];
  const f = { matte: [0.62, 0], satin: [0.36, 0.2], gloss: [0.12, 1] }[a.lipFinish] || [0.38, 0.2];
  return (matCache[k] = new T.MeshPhysicalMaterial({ color: new T.Color(c), roughness: f[0], clearcoat: f[1], clearcoatRoughness: 0.05, sheen: 0.4, sheenColor: new T.Color('#ffffff') }));
}
function nailMat(a) {
  const k = `nail|${a.nailColor}|${a.nailFinish}`;
  if (matCache[k]) return matCache[k];
  const chrome = a.nailFinish === 'chrome';
  return (matCache[k] = new T.MeshPhysicalMaterial({ color: new T.Color(a.nailColor), roughness: chrome ? 0.12 : a.nailFinish === 'matte' ? 0.6 : 0.2, metalness: chrome ? 0.9 : 0, clearcoat: a.nailFinish === 'matte' ? 0 : 1, clearcoatRoughness: 0.05 }));
}
const BROWS = { natural: [0.5, 1, 1], straight: [0.34, 1.05, 0.55], arched: [0.62, 0.85, 1.35], soft: [0.46, 1.25, 0.9], bold: [0.5, 1.7, 1], thin: [0.55, 0.55, 1.1], feathered: [0.48, 1.4, 1] };

// ---------- hairstyles (authored for a 0.115 reference head; group is scaled to the live head) ----------
const V = (r, y) => new T.Vector2(r, y);
const hash = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
/** Comb grooves into a smooth hair mass: locks converge at the crown. */
function comb(geo, amp = 0.0028, freq = 23) {
  const p = geo.attributes.position; geo.computeVertexNormals(); const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(x, z), k = amp * Math.min(1, r / 0.07) * (Math.sin(a * freq + Math.sin(a * 5) * 1.4 + y * 9) * 0.65 + Math.sin(a * freq * 0.41 + 1.3 + y * 14) * 0.5); p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k); }
  return weld(geo);
}
let lockN = 0;
/** One chunky tapered lock through points. wf(t) → half width, th thickness; lies flat against the head. */
function lock(g, m, pts, wf, th, segs = 14, c0 = [0, -0.03, 0]) {
  segs = FV.Q(segs, 7);
  const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), R = FV.Q(8, 6), pos = [], uv = [], idx = [], c = new T.Vector3(), t = new T.Vector3(), n = new T.Vector3(), b = new T.Vector3();
  for (let i = 0; i <= segs; i++) { const q = i / segs; curve.getPoint(q, c); curve.getTangent(q, t); n.set(c.x - c0[0], (c.y - c0[1]) * 0.6, c.z - c0[2]).addScaledVector(t, -((c.x - c0[0]) * t.x + (c.y - c0[1]) * 0.6 * t.y + (c.z - c0[2]) * t.z)).normalize(); b.crossVectors(t, n);
    const tip = q > 0.86 ? Math.sqrt(Math.max(0.0004, 1 - ((q - 0.86) / 0.14) ** 2)) : 1, w = wf(q) * tip, h = th * Math.sqrt(Math.max(0.02, Math.min(1, w / wf(0.6) * 1.1)));
    for (let j = 0; j <= R; j++) { const a = j / R * Math.PI * 2, cw = Math.cos(a) * w, sh = Math.sin(a) * h; pos.push(c.x + b.x * cw + n.x * sh, c.y + b.y * cw + n.y * sh, c.z + b.z * cw + n.z * sh); uv.push(j / R * 0.3, q * 0.2); } }
  for (let i = 0; i < segs; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, d = a + R + 1; idx.push(a, d, a + 1, a + 1, d, d + 1); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  geo.userData.tone = 0.9 + 0.24 * hash(++lockN); const o = mesh(geo, m); g.add(o); return o;
}
const taper = (w, tip = 0.12) => t => w * (0.45 + 0.55 * smoothstep(0, 0.35, t)) * (1 - (1 - tip) * smoothstep(0.62, 1, t));
/** Locks following a lathe profile around the head, with a gap for the face. */
function profileLocks(g, m, prof, gap, scaleZ, o = {}) {
  const span = Math.PI * 2 - gap * 2, n = Math.round(span / (o.step || 0.3)), out = new T.Group(); out.scale.z = scaleZ; g.add(out);
  const top = prof.filter(([r]) => r > 0.05), down = top[0][1] < top[top.length - 1][1] ? top.slice().reverse() : top;
  for (let i = 0; i <= n; i++) {
    const h = hash(i + prof.length * 3), a0 = gap + span * i / n, ext = 0.012 * (h - 0.35), R = down[down.length - 1][0];
    const pts = down.map(([r, y], k) => { const t = k / (down.length - 1), a = a0 + (h - 0.5) * 0.16 * t + (o.wave ? 0.05 * Math.sin(y * 30 + i) : 0), rr = r + 0.0015 + 0.003 * hash(i * 7 + 1) * t; return [Math.sin(a) * rr, y - ext * t, Math.cos(a) * rr]; });
    lock(out, m, pts, t => taper(R * span / n * 0.78, 0.16)(t) * (down.length ? Math.min(1, 0.35 + t * 1.6) : 1), o.th || 0.0075, o.segs || 16);
  }
}
function cap(g, m, r = 0.129, thL = 0.42, tilt = 0) { const c = mesh(comb(new T.SphereGeometry(r, 110, 26, 0, Math.PI * 2, 0, Math.PI * thL), tilt < -0.12 ? 0.0024 : 0.0018, tilt < -0.12 ? 31 : 23), m); if (tilt > -0.12) { const p = c.geometry.attributes.position; // lift the front hairline off the brow
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 1 - 0.24 * smoothstep(0.35, 0.8, z / r) , th = Math.acos(Math.max(-1, Math.min(1, y / Math.hypot(x, y, z)))), k = Math.hypot(x, z) || 1e-6, R = Math.hypot(x, y, z), t2 = th * q; p.setXYZ(i, x / k * Math.sin(t2) * R, Math.cos(t2) * R, z / k * Math.sin(t2) * R); } weld(c.geometry); }
  c.scale.set(0.95, 1.03, 1); c.rotation.x = tilt; c.position.y = 0.002; g.add(c); return c; }
/** Close crop: a thin velvety layer on the scalp with a soft natural hairline. */
const LINE = [[0, 0.074], [0.55, 0.069], [0.95, 0.05], [1.2, 0.012], [1.6, 0.016], [1.95, -0.02], [2.4, -0.055], [3.2, -0.06]];
function crop(g, m, th = 0.004, o = {}) {
  const line = a => { let i = 1; while (i < LINE.length - 1 && a > LINE[i][0]) i++; const [a0, y0] = LINE[i - 1], [a1, y1] = LINE[i]; return y0 + (y1 - y0) * smoothstep(a0, a1, a); };
  const H = FV.body.head, t = o.to ? new T.Vector3(...o.to).normalize() : null, e1 = t && new T.Vector3(1, 0, 0).addScaledVector(t, -t.x).normalize(), e2 = t && new T.Vector3().crossVectors(t, e1), v = new T.Vector3();
  const geo = headGeo(o.to ? 200 : 120, 84, 0, Math.PI * 2, 0, Math.PI * 0.82, 0, null, (nx, ny, nz) => {
    const y = ny * H.r * H.scale[1], a = Math.abs(Math.atan2(nx, nz)), edge = smoothstep(-0.004, th > 0.006 ? 0.02 : 0.012, y - line(a) * H.r / 0.122); let k = 0;
    if (t) { v.set(nx, ny, nz); const p = v.dot(e1), q = v.dot(e2), c = v.dot(t), f = Math.atan2(q, p); k = Math.min(1, Math.hypot(p, q) * 1.6) * (0.0021 * Math.sin(f * 21 + Math.sin(f * 4) * 1.5) + 0.0012 * Math.sin(f * 9 + 1)) * smoothstep(-0.95, -0.4, c); }
    if (o.wave) k = 0.0042 * Math.sin(y * 150 + 1.3 * Math.sin(a * 4)) + 0.0012 * Math.sin(y * 420);
    return -0.004 + (th + 0.004 + k) * edge;
  });
  geo.scale(1 / g.scale.x, 1 / g.scale.y, 1 / g.scale.z); const m2 = mesh(geo, m); g.add(m2); return m2;
}
/** Hair combed off the face toward a tie point. */
const swept = (g, m, to = [0, 0.3, -1], th = 0.0095) => crop(g, m, th, { to });
/** Point on the scalp: ang 0 front hairline → over the crown → nape (radians), x sideways. */
const scalp = (x, ang, r = 0.124) => { const k = Math.sqrt(Math.max(0, r * r - x * x)); return [x, Math.sin(ang) * k, Math.cos(ang) * k]; };
/** Fringe: overlapping locks swept from the crown to the brow line. rz leans the parting. */
function fringe(g, m, phiL = 2.0, thS = 0.15, thL = 0.23, rz = 0) {
  const f = new T.Group(); f.scale.set(0.93, 1.03, 0.98); f.position.y = 0.002; f.rotation.z = rz; g.add(f);
  f.add(mesh(comb(new T.SphereGeometry(0.1296, 40, 10, Math.PI / 2 - phiL / 2, phiL, Math.PI * thS, Math.PI * thL * 0.8), 0.0012), m));
  const n = Math.max(4, Math.round(phiL / 0.23));
  for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, h = hash(i + phiL * 10), a = u * phiL / 2 * 0.97, pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6, th = Math.PI * (thS * 0.75 + (thS * 0.25 + thL * (1.1 + 0.07 * (h - 0.5) + 0.05 * Math.abs(u))) * t), r = 0.1318 + 0.0022 * h + 0.003 * t * t, an = a * (0.75 + 0.25 * t) + (h - 0.5) * 0.09 * t; pts.push([Math.sin(an) * Math.sin(th) * r, Math.cos(th) * r, Math.cos(an) * Math.sin(th) * r]); }
    lock(f, m, pts, taper(0.0235, 0.5), 0.006, 14); }
  return f;
}
function lathe(g, m, prof, gap, segs = 112, scaleZ = 0.97) {
  const l = mesh(comb(new T.LatheGeometry(prof.map(([r, y]) => V(Math.max(0, r - 0.0035), y)), segs, gap, Math.PI * 2 - gap * 2), 0.002), m); l.scale.z = scaleZ; g.add(l);
  profileLocks(g, m, prof, gap, scaleZ); return l;
}
const refZ = (x, y) => 0.1104 * Math.sqrt(Math.max(0, 1 - (x / 0.1105) ** 2 - (y / 0.1185) ** 2));
/** Curly/coily volume with a face opening (hairline at y0): a soft core covered in rounded curl clumps. */
function volume(g, m, c, rad, bump, freq, y0 = 0.055) {
  const geo = new T.SphereGeometry(1, 72, 50), p = geo.attributes.position, open = (x, y, z) => z > -0.02 && y < y0 && Math.abs(x) < 0.1;
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i), n = Math.sin(dx * freq + 1.3) * Math.sin(dy * freq * 1.1 + 0.4) * Math.sin(dz * freq * 0.9 + 2.1), k = 0.96 + bump * n;
    let x = c[0] + dx * rad[0] * k, y = c[1] + dy * rad[1] * k, z = c[2] + dz * rad[2] * k;
    if (open(x, y, z)) z = Math.min(z, Math.max(refZ(x, y) - 0.012, -0.03));
    p.setXYZ(i, x, y, z);
  }
  g.add(mesh(weld(geo), m));
  const R = (rad[0] + rad[1] + rad[2]) / 3, cr = Math.min(0.016, Math.max(0.0105, 0.42 / freq * R / 0.15 * (freq > 32 ? 0.95 : 1.2))), n = Math.min(FV.Q(380, 200), Math.round(10.5 * (R / cr) ** 2 * 0.36));
  for (let i = 0; i < n; i++) { // Fibonacci scatter
    const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, s = Math.sqrt(1 - y * y), h = hash(i), P = [c[0] + Math.cos(a) * s * rad[0] * (0.94 + 0.05 * h), c[1] + y * rad[1] * (0.94 + 0.05 * h), c[2] + Math.sin(a) * s * rad[2] * (0.94 + 0.05 * h)];
    if (P[2] > -0.03 && P[1] < y0 + cr * 0.7 && Math.abs(P[0]) < 0.1 + cr * 0.4) continue;
    const q = new T.SphereGeometry(cr * (0.8 + 0.6 * h), 14, 9), qp = q.attributes.position; // spiral-wound curl
    for (let j = 0; j < qp.count; j++) { const x = qp.getX(j), Y = qp.getY(j), z = qp.getZ(j), f = 1 + 0.075 * Math.sin(Math.atan2(x, z) * 2 + Y / cr * 5.5); qp.setXYZ(j, x * f, Y, z * f); } q.userData.tone = 0.86 + 0.32 * hash(i * 3 + 1); weld(q); const o = mesh(q, m); o.position.set(...P); o.scale.set(1, 0.85 + 0.4 * hash(i + 9), 1); o.rotation.set(h * 6, h * 4, h * 5); g.add(o);
  }
  return geo;
}

/** Tapered tube through points (hair-group space). r0 → r1 radius, flat squashes the x/z section. */
function strand(g, m, pts, r0, r1, flat = 1, segs = 24) {
  const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
  const geo = new T.TubeGeometry(curve, segs, 1, 10, false), p = geo.attributes.position, c = new T.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, r = (r0 + (r1 - r0) * t) * (1 - 0.7 * smoothstep(0.88, 1, t)); curve.getPointAt(t, c);
    for (let j = 0; j <= 10; j++) { const k = i * 11 + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r * flat, c.z + (p.getZ(k) - c.z) * r); }
  }
  geo.computeVertexNormals();
  const o = mesh(geo, m); g.add(o); return o;
}
/** Braid: alternating lobes along a path. */
function braid(g, m, pts, r0, r1, n = 14) {
  const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), c = new T.Vector3(), tg = new T.Vector3();
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), r = r0 + (r1 - r0) * t; curve.getPointAt(t, c); curve.getTangentAt(t, tg);
    const s = mesh(new T.SphereGeometry(r, 12, 10), m); s.scale.set(1, 1.35, 1); s.position.copy(c); s.position.x += (i % 2 ? 1 : -1) * r * 0.3;
    s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tg); s.rotateY(i % 2 ? 0.5 : -0.5); g.add(s);
  }
}
function bunAt(g, m, x, y, z, r) { // coiled bun
  const b = mesh(comb(new T.SphereGeometry(r * 0.93, 40, 24), r * 0.04, 13), m); b.position.set(x, y, z); b.scale.set(1, 0.88, 1); g.add(b);
  const o = new T.Group(); o.position.set(x, y, z); g.add(o); const pts = [];
  for (let i = 0; i <= 26; i++) { const t = i / 26, th = Math.PI * (0.9 - 0.82 * t), a = t * 14; pts.push([Math.cos(a) * Math.sin(th) * r * 0.86, Math.cos(th) * r * 0.76, Math.sin(a) * Math.sin(th) * r * 0.86]); }
  const c = strand(o, m, pts, r * 0.27, r * 0.2, 1, 90); c.geometry.userData.tone = 1.08; return b;
}
const LONG = L => { const b = -0.1 - 0.34 * L, k = -0.08 - b; return [[0.122, b], [0.14, b + 0.015], [0.15, b + 0.3 * k], [0.146, b + 0.65 * k], [0.138, -0.08], [0.13, 0.0], [0.11, 0.04]]; };
/** Long back/side curtain of hair; wave adds S-waves. */
function drape(g, m, L, o = {}) {
  const prof = LONG(L).map(([r, y]) => [r + (o.wave ? 0.012 * Math.sin(y * 28) : 0) + (o.extra || 0), y]), open = Math.PI * (o.open ?? 0.52), z = o.depth ?? 0.62;
  const w = new T.Group(); w.position.z = -0.03; g.add(w);
  const d = mesh(comb(new T.LatheGeometry(prof.map(([r, y]) => V(r - 0.003, y)), 90, open, Math.PI * 2 - 2 * open), 0.0025, 26), m); d.scale.z = z; w.add(d);
  profileLocks(w, m, prof, open, z, { step: 0.24, wave: o.wave, th: 0.011, segs: 24 }); return d;
}
function sideLocks(g, m, len = 0.3, x = 0.105, z = 0.035, r = 0.022) { for (const sx of [1, -1]) strand(g, m, [[sx * x, 0.02, z], [sx * (x + 0.012), -0.08, z + 0.01], [sx * (x + 0.01), -len, z]], r, r * 0.6, 1); }
function capLong(g, m) { cap(g, m, 0.129, 0.45); lathe(g, m, [[0.0, 0.135], [0.06, 0.127], [0.096, 0.108], [0.121, 0.078], [0.133, 0.035], [0.135, -0.02], [0.133, -0.08], [0.136, -0.13], [0.14, -0.15], [0.128, -0.152]], 0.78); }

const HAIR = {
  bob: { lift: 0, build(g, m) { cap(g, m); lathe(g, m, [[0.0, 0.135], [0.06, 0.126], [0.095, 0.106], [0.12, 0.076], [0.132, 0.036], [0.134, -0.01], [0.13, -0.06], [0.127, -0.094], [0.133, -0.117], [0.146, -0.13], [0.14, -0.137], [0.124, -0.129]], 0.9); fringe(g, m); } },
  pixie: { lift: -0.004, short: true, build(g, m) { swept(g, m, [0, 1, -0.1]); fringe(g, m, 1.5, 0.12, 0.22, 0.28); lathe(g, m, [[0, 0.135], [0.07, 0.122], [0.11, 0.09], [0.126, 0.04], [0.127, -0.02], [0.12, -0.06], [0.108, -0.075]], 1.25); } },
  long: { lift: 0, build(g, m, a, L) {
    capLong(g, m); drape(g, m, L);
    for (const sx of [1, -1]) for (let i = 0; i < 3; i++) lock(g, m, [[sx * 0.012, 0.132 - i * 0.004, 0.03 + i * 0.012], [sx * (0.055 + i * 0.004), 0.108, 0.078 + i * 0.008], [sx * (0.098 + i * 0.002), 0.045, 0.074 + i * 0.006], [sx * 0.121, -0.03, 0.048 + i * 0.008], [sx * 0.124, -0.1 - i * 0.02, 0.04 + i * 0.008]], taper(0.02, 0.4), 0.007, 20);
  } },
  ponytail: { lift: -0.008, build(g, m, a, L) {
    swept(g, m, [0, 0.2, -1]);
    const tie = mesh(new T.TorusGeometry(0.022, 0.008, 8, 18), m); tie.position.set(0, 0.025, -0.124); g.add(tie);
    strand(g, m, [[0, 0.02, -0.13], [0, -0.04, -0.17], [0, -0.14 * L, -0.18], [0, -0.26 * L, -0.17]], 0.032, 0.008, 0.85);
  } },
  bun: { lift: -0.008, build(g, m) { swept(g, m, [0, 1, -0.5]); bunAt(g, m, 0, 0.12, -0.06, 0.056); } },
  afro: { lift: 0.07, hatScale: 1.3, build(g, m, a, L) { volume(g, m, [0, 0.045, -0.03], [0.19 * (0.8 + 0.2 * L), 0.18 * (0.85 + 0.15 * L), 0.185 * (0.8 + 0.2 * L)], 0.035, 22, 0.06); } },
  curls: { lift: 0.03, hatScale: 1.15, build(g, m, a, L) { volume(g, m, [0, -0.01 * L, -0.02], [0.16, 0.175 * (0.85 + 0.15 * L), 0.162], 0.05, 26, 0.055); fringe(g, m, 1.9, 0.14, 0.2); } },
  braids: { lift: -0.008, build(g, m, a, L) { swept(g, m, [0, 0.5, -1]); for (const sx of [1, -1]) braid(g, m, [[sx * 0.1, -0.03, -0.02], [sx * 0.115, -0.15, 0.04], [sx * 0.12, -0.36 * L, 0.07]], 0.022, 0.014, 12); } },
  buzz: { lift: -0.012, short: true, build(g, m) { crop(g, m, 0.0035); } },
  bald: { lift: -0.016, short: true, build() {} },
  // ---- v3 styles
  lob: { lift: 0, build(g, m, a, L) { cap(g, m); lathe(g, m, [[0.0, 0.135], [0.06, 0.126], [0.095, 0.106], [0.12, 0.076], [0.132, 0.036], [0.136, -0.03], [0.137, -0.1], [0.14, -0.16 - 0.04 * L], [0.15, -0.19 - 0.05 * L], [0.135, -0.2 - 0.05 * L]], 0.95); fringe(g, m, 1.2, 0.15, 0.16, 0.3); } },
  shag: { lift: 0.008, build(g, m, a, L) {
    cap(g, m, 0.13); lathe(g, m, [[0, 0.137], [0.07, 0.126], [0.115, 0.09], [0.136, 0.04], [0.14, -0.02], [0.136, -0.07 - 0.02 * L], [0.146, -0.1 - 0.03 * L], [0.13, -0.115 - 0.03 * L]], 0.95);
    const w = new T.Group(); w.scale.setScalar(1.04); g.add(w); profileLocks(w, m, [[0.05, 0.13], [0.1, 0.108], [0.132, 0.055], [0.141, 0], [0.152, -0.045], [0.146, -0.056]], 1.05, 0.97, { step: 0.36, wave: true, th: 0.009 });
    for (const sx of [1, -1]) { const f = fringe(g, m, 0.9, 0.14, 0.2, -sx * 0.25); f.rotation.y = sx * 0.35; }
  } },
  wolf: { lift: 0.008, build(g, m, a, L) {
    cap(g, m, 0.13); lathe(g, m, [[0, 0.138], [0.07, 0.128], [0.12, 0.09], [0.142, 0.045], [0.144, 0], [0.13, -0.03]], 1.0);
    profileLocks(g, m, [[0.06, 0.12], [0.12, 0.08], [0.137, 0.02], [0.134, -0.06], [0.138, -0.12 - 0.05 * L], [0.13, -0.17 - 0.09 * L]], 1.35, 0.95, { step: 0.26, wave: true, th: 0.009 }); fringe(g, m, 1.6, 0.14, 0.2);
  } },
  curtain: { lift: 0, build(g, m, a, L) { capLong(g, m); drape(g, m, L); for (const sx of [1, -1]) strand(g, m, [[sx * 0.01, 0.11, 0.11], [sx * 0.06, 0.06, 0.125], [sx * 0.1, -0.02, 0.1], [sx * 0.11, -0.12, 0.06]], 0.02, 0.012, 0.6); } },
  waves: { lift: 0.004, build(g, m, a, L) { capLong(g, m); drape(g, m, L * 1.15, { wave: true, extra: 0.01, depth: 0.7 }); for (const sx of [1, -1]) strand(g, m, [[sx * 0.11, 0.02, 0.05], [sx * 0.13, -0.08, 0.07], [sx * 0.12, -0.18, 0.05], [sx * 0.135, -0.3 * L, 0.04]], 0.026, 0.012, 1, 32); } },
  hime: { lift: 0, build(g, m, a, L) { capLong(g, m); drape(g, m, L * 1.1, { depth: 0.55 }); fringe(g, m, 2.3, 0.15, 0.26); for (const sx of [1, -1]) { for (let i = 0; i < 3; i++) lock(g, m, [[sx * 0.108, 0.05, 0.03 + i * 0.022], [sx * 0.118, -0.03, 0.036 + i * 0.022], [sx * 0.117, -0.135, 0.036 + i * 0.021]], taper(0.017, 0.8), 0.007); } } },
  highpony: { lift: 0.0, build(g, m, a, L) { swept(g, m, [0, 1, -0.9]); const tie = mesh(new T.TorusGeometry(0.024, 0.009, 8, 18), m); tie.position.set(0, 0.11, -0.095); tie.rotation.x = 1.1; g.add(tie);
    strand(g, m, [[0, 0.12, -0.1], [0, 0.15, -0.17], [0, 0.04, -0.22], [0, -0.12 * L, -0.2], [0, -0.24 * L, -0.17]], 0.035, 0.008, 0.85, 30); } },
  spacebuns: { lift: 0.02, build(g, m) { swept(g, m, [0, 1, -0.2]); for (const sx of [1, -1]) bunAt(g, m, sx * 0.085, 0.1, -0.03, 0.045); } },
  pigtails: { lift: -0.006, build(g, m, a, L) { swept(g, m, [0, 0.4, -1]); fringe(g, m, 1.8, 0.15, 0.2); for (const sx of [1, -1]) { const t = mesh(new T.TorusGeometry(0.018, 0.007, 8, 16), m); t.position.set(sx * 0.115, -0.03, -0.06); t.rotation.y = Math.PI / 2; g.add(t);
    strand(g, m, [[sx * 0.12, -0.03, -0.06], [sx * 0.15, -0.1, -0.05], [sx * 0.15, -0.22 * L, -0.03]], 0.028, 0.008, 0.85); } } },
  halfup: { lift: 0.004, build(g, m, a, L) { capLong(g, m); drape(g, m, L); bunAt(g, m, 0, 0.08, -0.12, 0.032); } },
  frenchbraid: { lift: -0.008, build(g, m, a, L) { swept(g, m, [0, 0.9, -1]); braid(g, m, [[0, 0.1, -0.1], [0, 0.0, -0.135], [0, -0.12, -0.14], [0, -0.3 * L, -0.12]], 0.03, 0.016, 16); } },
  locs: { lift: 0.01, build(g, m, a, L) { swept(g, m, [0, 1, 0]);
    for (let i = 0; i < 22; i++) { const ang = Math.PI * 0.32 + (i / 21) * Math.PI * 1.36, x = Math.sin(ang) * 0.12, z = Math.cos(ang) * 0.12; const len = 0.22 + 0.2 * L + 0.03 * Math.sin(i * 2.3);
      strand(g, m, [[x * 0.9, 0.06, z * 0.9], [x * 1.12, -0.04, z * 1.1], [x * 1.2, -len, z * 1.05 + 0.01]], 0.011, 0.009, 1, 12); } } },
  cornrows: { lift: -0.01, short: true, build(g, m, a, L) { crop(g, m, 0.001);
    for (let i = -4; i <= 4; i++) { const x = i * 0.0235, a0 = 0.66 - Math.abs(i) * 0.03, pts = []; for (let k = 0; k <= 7; k++) { const t = k / 7; pts.push(scalp(x * (1 - 0.45 * t * t), a0 + (3.3 - a0) * t, 0.1235)); } braid(g, m, pts, 0.0078, 0.0072, 34);
      const e = pts[7]; braid(g, m, [e, [e[0] * 1.15, e[1] - 0.05, e[2] - 0.004], [e[0] * 1.3, e[1] - 0.05 - 0.13 * L, e[2] + 0.004]], 0.0076, 0.0055, 13); } } },
  puffs: { lift: 0.03, build(g, m) { swept(g, m, [0, 1, -0.2]); for (const sx of [1, -1]) { const p = new T.Group(); volume(p, m, [0, 0, 0], [0.07, 0.065, 0.07], 0.06, 30, -1); p.position.set(sx * 0.09, 0.1, -0.03); g.add(p); } } },
  twa: { lift: 0.015, hatScale: 1.08, short: true, build(g, m) { volume(g, m, [0, 0.03, -0.015], [0.138, 0.14, 0.142], 0.03, 34, 0.07); } },
  mohawk: { lift: 0.0, short: true, build(g, m, a, L) { crop(g, m, 0.0025); const up = 0.045 + 0.03 * L;
    for (let k = 0; k < 15; k++) for (const s of [-1, 0, 1]) { const q = 0.62 + k * 0.165 + s * 0.04, b = scalp(s * 0.011, q, 0.119), n = Math.hypot(...b), lean = 0.35 * up, h = up * (1 - 0.35 * Math.abs(k - 5) / 9 - 0.12 * Math.abs(s)); const o = f => [b[0] * (1 + f * 0.3), b[1] + b[1] / n * h * f, b[2] + b[2] / n * h * f - lean * f * f]; lock(g, m, [o(-0.1), o(0.4), o(0.75), o(1)], taper(0.014, 0.25), 0.0085, 10, [b[0], b[1] - 0.02, b[2] - 0.05]); } } },
  quiff: { lift: 0.02, short: true, build(g, m) { crop(g, m, 0.0045); const q = mesh(comb(new T.SphereGeometry(0.085, 60, 30), 0.003, 21), m); q.scale.set(1, 0.55, 1.2); q.position.set(0, 0.105, 0.03); q.rotation.x = -0.3; g.add(q);
    for (let i = -3; i <= 3; i++) lock(g, m, [[i * 0.022, 0.092, 0.1], [i * 0.024, 0.128, 0.112], [i * 0.026, 0.15, 0.06], [i * 0.026, 0.142, -0.02]], taper(0.0155, 0.5), 0.0085, 16, [0, 0.08, 0.02]); } },
  slick: { lift: -0.004, short: true, build(g, m) { swept(g, m, [0, -0.2, -1], 0.012); } },
  mullet: { lift: 0.004, build(g, m, a, L) { swept(g, m, [0, 1, 0]); fringe(g, m, 1.4, 0.13, 0.18); profileLocks(g, m, [[0.07, 0.1], [0.12, 0.05], [0.126, -0.03], [0.122, -0.1], [0.128, -0.15 - 0.06 * L]], 1.85, 0.98, { step: 0.24, wave: true, th: 0.0095 }); } },
  messybun: { lift: -0.004, build(g, m) { swept(g, m, [0, 1, -0.5]); const b = new T.Group(); volume(b, m, [0, 0, 0], [0.065, 0.055, 0.065], 0.09, 24, -1); b.position.set(0, 0.125, -0.055); g.add(b); sideLocks(g, m, 0.12, 0.1, 0.05, 0.009); } },
  chignon: { lift: -0.01, build(g, m) { swept(g, m, [0, -0.5, -1]); bunAt(g, m, 0, -0.07, -0.125, 0.05); } },
  beehive: { lift: 0.08, hatScale: 1.1, build(g, m) { swept(g, m, [0, 1, -0.2]); const h = mesh(comb(new T.SphereGeometry(0.11, 90, 40), 0.0035, 19), m); h.scale.set(1.0, 1.05, 1.05); h.position.set(0, 0.1, -0.03); g.add(h); lathe(g, m, [[0, 0.1], [0.12, 0.06], [0.133, 0.0], [0.13, -0.05], [0.142, -0.08], [0.12, -0.085]], 0.9); } },
  fingerwaves: { lift: -0.006, short: true, build(g, m) { crop(g, m, 0.011, { wave: true }); for (const sx of [1, -1]) lock(g, m, [[sx * 0.094, 0.045, 0.05], [sx * 0.103, 0.005, 0.034], [sx * 0.101, -0.03, 0.036], [sx * 0.098, -0.05, 0.046]], taper(0.013, 0.3), 0.004); } },
  bowl: { lift: 0, short: true, build(g, m) { cap(g, m, 0.133, 0.49); profileLocks(g, m, [[0.03, 0.137], [0.08, 0.118], [0.122, 0.07], [0.133, 0.02], [0.13, 0.002]], 1.1, 1, { step: 0.26 }); fringe(g, m, 2.5, 0.15, 0.22); } },
  curlybob: { lift: 0.02, hatScale: 1.1, build(g, m, a, L) { volume(g, m, [0, -0.03, -0.015], [0.16, 0.15 + 0.03 * L, 0.158], 0.06, 30, 0.055); } },
  manbun: { lift: -0.006, short: true, build(g, m) { swept(g, m, [0, 0.9, -1]); bunAt(g, m, 0, 0.1, -0.1, 0.038); } }
};
FV.Character = { build, mat, plain, mesh, headSurfaceZ, skinMat, hairMat, weld, vtube };
