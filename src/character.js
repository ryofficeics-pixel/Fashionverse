/* FASHIONVERSE — builds the player character (rig + body + face + hair) from appearance values.
 * Identity = the saved appearance. Clothing never touches anything built here. */
import * as THREE from 'three';
const T = THREE;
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
function skinMat(color) {
  const k = 'skin|' + color;
  if (matCache[k]) return matCache[k];
  const c = new T.Color(color);
  return (matCache[k] = new T.MeshPhysicalMaterial({ color: c, roughness: 0.52, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: c.clone().lerp(new T.Color('#ffd9c7'), 0.5), clearcoat: 0.08, clearcoatRoughness: 0.6 }));
}
function hairMat(color) {
  const k = 'hair|' + color;
  if (matCache[k]) return matCache[k];
  return (matCache[k] = new T.MeshPhysicalMaterial({ color: new T.Color(color), roughness: 0.48, metalness: 0, sheen: 1, sheenRoughness: 0.28, sheenColor: new T.Color(color).lerp(new T.Color('#ffffff'), 0.4), side: T.DoubleSide, map: proceduralTexture('hair') }));
}
/** Hair material whose colour comes from vertex colours (base + highlights). */
function hairMatV(color) {
  const k = 'hairV|' + color;
  if (matCache[k]) return matCache[k];
  return (matCache[k] = new T.MeshPhysicalMaterial({ color: new T.Color('#ffffff'), vertexColors: true, roughness: 0.46, metalness: 0, sheen: 1, sheenRoughness: 0.28, sheenColor: new T.Color(color).lerp(new T.Color('#ffffff'), 0.45), specularIntensity: 0.7, side: T.DoubleSide, map: proceduralTexture('hair') }));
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
      c.copy(base).lerp(hl, t);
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

/** Smooth limb segment (lathe) hanging along -Y, with optional muscle bulge. */
function limbGeo(len, rTop, rBot, bulge = 0, at = 0.3) {
  const pts = [], n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n, fromTop = 1 - t;
    const r = (rBot + (rTop - rBot) * t) * (1 + bulge * gs(fromTop, at, 0.28));
    pts.push(new T.Vector2(r, -len * fromTop));
  }
  return weld(new T.LatheGeometry(pts, 22));
}
function limb(rTop, rBot, len, material, bulge, at) {
  const g = new T.Group();
  g.add(mesh(limbGeo(len, rTop, rBot, bulge, at), material));
  g.add(mesh(new T.SphereGeometry(rTop * 0.99, 20, 14), material));
  return g;
}

// ---------- head shape ----------
function headPoint(nx, ny, nz, inflate = 0) {
  const b = FV.body, a = b.look, H = b.head, r = H.r;
  let x = nx * r * H.scale[0], y = ny * r * H.scale[1], z = nz * r * H.scale[2];
  if (ny < 0) {
    const k = ny * ny, jn = 0.26 - 0.13 * a.jaw;
    x *= 1 - jn * k; z = z * (1 - 0.05 * k) + 0.008 * k * Math.max(0, nz);
    if (ny < -0.55) { const c = (-ny - 0.55) / 0.45; y -= (0.01 + 0.012 * a.chin) * c * c * Math.max(0, nz); x *= 1 - (0.12 + 0.12 * a.chin) * c; }
  }
  if (nz > 0) { const cb = (0.005 + 0.006 * a.cheeks) * gs(ny, -0.12, 0.22) * gs(Math.abs(nx), 0.55, 0.22) * nz; z += cb; x += Math.sign(nx) * cb * 0.6; }
  const s = 1 + inflate / r;
  return [x * s, y * s, z * s];
}
function headSurfaceZ(x, y) {
  const b = FV.body, a = b.look, H = b.head, r = H.r, rx = r * H.scale[0], ry = r * H.scale[1];
  const ny = Math.max(-1, Math.min(1, y / ry)), k = ny < 0 ? ny * ny : 0;
  const nx = x / (rx * (1 - (0.26 - 0.13 * a.jaw) * k));
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  return headPoint(nx, ny, nz)[2];
}
/** Sphere segment wrapped onto the head shape. hide(x,y,z) → true pushes that vertex inside the head. */
function headGeo(ws, hs, phiS, phiL, thS, thL, inflate, hide, bump) {
  const geo = new T.SphereGeometry(1, ws, hs, phiS, phiL, thS, thL), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i), ny = p.getY(i), nz = p.getZ(i);
    let inf = inflate + (bump ? bump(nx, ny, nz) : 0);
    let [x, y, z] = headPoint(nx, ny, nz, inf);
    if (hide && hide(x, y, z)) [x, y, z] = headPoint(nx, ny, nz, -0.004);
    p.setXYZ(i, x, y, z);
  }
  return weld(geo);
}

// ---------- build ----------
function build(look) {
  const a = FV.APPEARANCE.sanitize(look || FV.APPEARANCE.DEFAULT);
  FV.body = FV.APPEARANCE.deriveBody(a);
  const S = FV.body, skin = skinMat(a.skin);
  const root = new T.Group(); root.name = 'root'; root.scale.setScalar(S.scale);
  const bones = {}, parts = { hands: [], feet: [] };
  const B = (name, parent, x, y, z) => { const o = new T.Object3D(); o.name = name; o.position.set(x, y, z); parent.add(o); bones[name] = o; return o; };

  const hips = B('hips', root, 0, S.hipHeight, 0);
  const spine = B('spine', hips, 0, 0.12, 0);
  const chest = B('chest', spine, 0, 0.18, 0);
  const neck = B('neck', chest, 0, S.neck.y - 0.30, 0);
  const head = B('head', neck, 0, S.neck.len, 0);
  const headC = B('headC', head, 0, S.head.centerY, 0);

  // Torso with bust/seat shaping
  const tg = new T.LatheGeometry(S.torsoProfile.map(([r, y]) => new T.Vector2(r, y)), 48);
  FV.applyTorsoBump(tg, 0, S.depthScale); weld(tg);
  const torso = mesh(tg, skin); torso.scale.z = S.depthScale; hips.add(torso);
  // Neck (lathe, slight taper into the trapezius)
  const nr = S.neck.r, neckPts = [[nr * 1.5, -0.03], [nr * 1.12, 0.0], [nr, 0.03], [nr * 0.97, S.neck.len], [nr * 0.9, S.neck.len + 0.03]].map(([r, y]) => new T.Vector2(r, y));
  const neckM = mesh(weld(new T.LatheGeometry(neckPts, 28)), skin); neckM.scale.z = 0.92; neck.add(neckM);
  for (const sx of [1, -1]) hips.add(shoulderSlope(0, skin, sx));

  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? 1 : -1, A = S.arm;
    const sh = B('shoulder.' + side, chest, sx * S.shoulder.x, S.shoulder.y - 0.30, 0);
    sh.rotation.z = sx * A.restZ;
    sh.add(mesh(new T.SphereGeometry(S.shoulder.r, 22, 16), skin));
    const ua = B('upperArm.' + side, sh, 0, 0, 0);
    ua.add(limb(A.upperR, A.upperR2, A.upperLen, skin, 0.06 + 0.1 * Math.max(0, a.muscle), 0.35));
    const fa = B('foreArm.' + side, ua, 0, -A.upperLen, 0);
    fa.add(limb(A.foreR, A.foreR2, A.foreLen, skin, 0.1, 0.22));
    const hand = B('hand.' + side, fa, 0, -A.foreLen, 0);
    parts.hands.push(...buildHand(hand, skin, sx, A.foreR2, a));
  }
  for (const side of ['L', 'R']) {
    const sx = side === 'L' ? 1 : -1, L = S.leg;
    const ul = B('upperLeg.' + side, hips, sx * L.x, L.y, 0);
    ul.add(limb(L.upperR, L.upperR2, L.upperLen, skin, 0.04, 0.3));
    const ll = B('lowerLeg.' + side, ul, 0, -L.upperLen, 0);
    ll.add(limb(L.lowerR, L.lowerR2, L.lowerLen, skin, 0.12 + 0.08 * a.muscle, 0.28));
    const ft = B('foot.' + side, ll, 0, -L.lowerLen, 0);
    const fm = mesh(new T.CapsuleGeometry(0.034, S.leg.footLen - 0.07, 6, 14), skin);
    fm.rotation.x = Math.PI / 2; fm.scale.set(0.85, 1, 0.72); fm.position.set(0, -0.013, 0.055); ft.add(fm);
    const heel = mesh(new T.SphereGeometry(0.033, 14, 10), skin); heel.position.set(0, -0.012, -0.005); ft.add(heel);
    parts.feet.push(fm, heel);
  }

  buildHead(headC, a, skin);
  const style = HAIR[a.hairStyle] || HAIR.bob;
  const hair = new T.Group(); hair.name = 'hair';
  const H = S.head, base = FV.SPEC.head;
  hair.scale.set(H.r * H.scale[0] / (0.115 * base.scale[0]), H.r * H.scale[1] / (0.115 * base.scale[1]), H.r * H.scale[2] / (0.115 * base.scale[2]));
  const vol = 1 + 0.1 * a.hairVolume * (style.short ? 0.4 : 1);
  hair.scale.x *= vol; hair.scale.z *= vol;
  style.build(hair, hairMatV(a.hairColor), a, 1 + 0.4 * a.hairLength);
  headC.add(hair);
  paintHair(hair, a);
  // Hat socket follows hair volume
  const hat = B('hat', headC, 0, (style.lift || 0) * hair.scale.y, 0);
  hat.scale.copy(hair.scale).multiplyScalar(style.hatScale || 1);

  root.traverse(o => { o.userData.identity = true; });
  return { root, bones, parts, look: a, lift: 0, pitch: 0 };
}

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

/** Capsule bridging neck base and shoulder joint, in hips space. off = garment layer. */
function shoulderSlope(off, material, sx) {
  const S = FV.body, a = new T.Vector2(0.03, 0.488), b = new T.Vector2(S.shoulder.x, S.shoulder.y);
  const len = a.distanceTo(b), r = 0.045 * (S.shoulder.r / FV.SPEC.shoulder.r) + off;
  const m = mesh(new T.CapsuleGeometry(r, len, 6, 16), material);
  m.position.set(sx * (a.x + b.x) / 2, (a.y + b.y) / 2, 0);
  m.rotation.z = sx * (Math.PI / 2 - Math.atan2(a.y - b.y, b.x - a.x));
  m.scale.z = 0.85;
  return m;
}

function buildHead(hc, a, skin) {
  const F = FV.body.face;
  hc.add(mesh(headGeo(56, 40, 0, Math.PI * 2, 0, Math.PI, 0), skin));
  const brow = shade(a.hairColor, 0.75), lip = skinLip(a), ink = plain('#1a1210', 0.5);
  const browMat = plain(brow, 0.8);
  const es = 0.0195 * (1 + 0.22 * a.eyeSize), open = 1 + 0.28 * a.eyeOpen;
  const white = plain('#fbf8f4', 0.25), iris = plain(a.eyeColor, 0.2, { emissive: new T.Color(a.eyeColor), emissiveIntensity: 0.08 }), pupil = plain('#070505', 0.2);
  const hi = plain('#ffffff', 0.1, { emissive: new T.Color('#ffffff'), emissiveIntensity: 0.9 });
  const crease = plain(shade(a.skin, 0.72), 0.7);
  for (const sx of [1, -1]) {
    const x = sx * F.eyeX, y = F.eyeY, z = headSurfaceZ(x, y);
    const eg = new T.Group(); eg.position.set(x, y, z - es * 0.42); eg.rotation.set(0, sx * 0.32, sx * a.eyeTilt * 0.2); hc.add(eg);
    const sc = mesh(new T.SphereGeometry(es, 24, 16), white, false); sc.scale.set(1.32, 0.86 * open, 0.62); eg.add(sc);
    const ir = mesh(new T.SphereGeometry(es * 0.6, 20, 14), iris, false); ir.scale.set(1, 1.02, 0.35); ir.position.set(-sx * es * 0.08, -es * 0.04, es * 0.47); eg.add(ir);
    const pu = mesh(new T.SphereGeometry(es * 0.29, 14, 10), pupil, false); pu.scale.set(1, 1, 0.3); pu.position.set(-sx * es * 0.08, -es * 0.04, es * 0.6); eg.add(pu);
    const h1 = mesh(new T.SphereGeometry(es * 0.13, 8, 6), hi, false); h1.position.set(-sx * es * 0.08 + es * 0.2, es * 0.18, es * 0.66); eg.add(h1);
    const h2 = mesh(new T.SphereGeometry(es * 0.07, 6, 5), hi, false); h2.position.set(-sx * es * 0.08 - es * 0.17, -es * 0.2, es * 0.64); eg.add(h2);
    // upper lash line + optional flick
    const lw = 0.0024 + 0.0018 * a.lashes;
    const lash = mesh(new T.TorusGeometry(es * 1.3, lw, 5, 20, Math.PI * 0.86), ink, false);
    lash.rotation.z = Math.PI * 0.07; lash.scale.set(1.0, 0.72 * open, 1); lash.position.set(0, -es * 0.06, es * 0.2); eg.add(lash);
    if (a.lashes > 0.25) {
      const fl = mesh(new T.ConeGeometry(lw * 1.4, 0.009 + 0.008 * a.lashes, 6), ink, false);
      fl.position.set(sx * es * 1.32, es * 0.28 * open, es * 0.12); fl.rotation.z = -sx * 1.0; eg.add(fl);
    }
    const lower = mesh(new T.TorusGeometry(es * 1.25, 0.0012, 4, 16, Math.PI * 0.7), crease, false);
    lower.rotation.z = Math.PI + Math.PI * 0.15; lower.scale.set(1, 0.55 * open, 1); lower.position.set(0, es * 0.02, es * 0.22); eg.add(lower);
    // makeup: eyeshadow over the lid, liner along the lash line (+ wing)
    if (a.shadowAmount > 0.02) {
      const sm = plain(a.shadowColor, 0.7, { transparent: true, opacity: 0.55 * a.shadowAmount, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      const sh = mesh(new T.SphereGeometry(es * 1.09, 22, 10, 0, Math.PI * 2, 0, Math.PI * (a.liner === 'smoky' ? 0.5 : 0.4)), sm, false);
      sh.scale.set(1.5, 1.15 * open, 0.72); sh.position.set(sx * es * 0.08, es * 0.12, es * 0.02); eg.add(sh);
    }
    if (a.liner !== 'none') {
      const lm = plain(a.linerColor, 0.4), lt = a.liner === 'thin' ? 0.0012 : 0.0022;
      const ln = mesh(new T.TorusGeometry(es * 1.32, lt, 4, 20, Math.PI * 0.8), lm, false);
      ln.rotation.z = Math.PI * 0.1; ln.scale.set(1.0, 0.74 * open, 1); ln.position.set(0, -es * 0.04, es * 0.24); eg.add(ln);
      if (a.liner === 'wing' || a.liner === 'smoky') { const w = mesh(new T.ConeGeometry(lt * 1.6, 0.014, 5), lm, false); w.position.set(sx * es * 1.42, es * 0.3 * open, es * 0.12); w.rotation.z = -sx * 1.15; eg.add(w); }
    }
    if (a.lid === 'crease') {
      const cr = mesh(new T.TorusGeometry(es * 1.35, 0.0013, 4, 18, Math.PI * 0.7), crease, false);
      cr.rotation.z = Math.PI * 0.15; cr.scale.set(1, 0.75, 1); cr.position.set(0, es * 0.25 * open, es * 0.12); eg.add(cr);
    } else if (a.lid === 'hooded' || a.lid === 'mono') {
      const lid = mesh(new T.SphereGeometry(es * 1.04, 20, 10, 0, Math.PI * 2, 0, Math.PI * (a.lid === 'mono' ? 0.4 : 0.34)), skin, false);
      lid.scale.set(1.36, 0.9 * open, 0.68); lid.position.set(0, a.lid === 'mono' ? -es * 0.05 : es * 0.04, es * 0.02); eg.add(lid);
    }
    // brow
    const BS = BROWS[a.browStyle] || BROWS.natural, bt = 0.0026 * (1 + 0.65 * a.browThick) * BS[1], arch = BS[0] + 0.12 * a.browArch;
    const bw = mesh(new T.TorusGeometry(0.026, bt, 5, 16, Math.PI * arch), browMat, false);
    const by = y + 0.034 + es * 0.4;
    bw.position.set(x + sx * 0.003, by - 0.026 * (0.86 + 0.06 * a.browArch), headSurfaceZ(x, by) - 0.002);
    bw.rotation.set(0, sx * 0.3, Math.PI / 2 - Math.PI * arch / 2 - sx * 0.08); bw.scale.set(1.05, (0.55 + 0.22 * a.browArch) * BS[2], 1);
    hc.add(bw);
    // ear
    const ear = mesh(new T.SphereGeometry(0.026 * (1 + 0.18 * a.earSize), 16, 12), skin);
    ear.scale.set(0.42, 1, 0.66); ear.position.set(sx * F.earX, -0.01, -0.008); ear.rotation.y = sx * 0.3; hc.add(ear);
    // blush
    if (a.blush > 0.02) {
      const cx = sx * 0.06, cy = -0.035;
      const bl = mesh(new T.CircleGeometry(0.017, 20), plain(a.blushColor, 0.9, { transparent: true, opacity: 0.34 * a.blush, depthWrite: false }), false);
      bl.position.set(cx, cy, headSurfaceZ(cx, cy) + 0.002); bl.lookAt(cx * 4, cy, 0.6); hc.add(bl);
    }
  }
  // highlighter on the cheekbones, beauty mark
  if (a.glow > 0.02) for (const sx of [1, -1]) {
    const gx = sx * 0.055, gy = -0.012;
    const gm = mesh(new T.CircleGeometry(0.011, 16), plain('#fff4e8', 0.2, { transparent: true, opacity: 0.22 * a.glow, depthWrite: false, emissive: new T.Color('#fff1de'), emissiveIntensity: 0.25 * a.glow }), false);
    gm.position.set(gx, gy, headSurfaceZ(gx, gy) + 0.0022); gm.lookAt(gx * 4, gy, 0.6); gm.scale.set(1.5, 0.7, 1); hc.add(gm);
  }
  if (a.mark !== 'none') {
    const [mx, my] = { cheek: [0.05, -0.05], lip: [0.03, -0.058], eye: [0.068, -0.004] }[a.mark] || [0.05, -0.05];
    const mm = mesh(new T.CircleGeometry(0.0022, 10), plain(shade(a.skin, 0.42), 0.8), false); mm.position.set(mx, my, headSurfaceZ(mx, my) + 0.0013); mm.lookAt(mx * 4, my, 0.6); hc.add(mm);
  }
  // freckles
  if (a.freckles > 0.02) {
    const fm = plain(shade(a.skin, 0.62), 0.9, { transparent: true, opacity: Math.min(1, 0.25 + 0.75 * a.freckles), depthWrite: false });
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const n = Math.round(8 + 22 * a.freckles);
    for (let i = 0; i < n; i++) {
      const fx = (rnd() * 2 - 1) * 0.075, fy = -0.012 - rnd() * 0.038;
      if (Math.abs(fx) < 0.012 && fy > -0.03) continue;
      const d = mesh(new T.CircleGeometry(0.0016 + rnd() * 0.0012, 6), fm, false);
      d.position.set(fx, fy, headSurfaceZ(fx, fy) + 0.0012); d.lookAt(fx * 4, fy, 0.6); hc.add(d);
    }
  }
  // nose: bridge + tip + wings
  const nw = 1 + 0.25 * a.noseWidth, ny = F.noseY, nz = headSurfaceZ(0, ny);
  const bl = 0.022 + 0.008 * a.noseLength, by0 = ny + bl / 2 + 0.002;
  const bridge = mesh(new T.CapsuleGeometry(0.0055, bl, 4, 10), skin);
  bridge.scale.set(1, 1, 0.45 + 0.25 * a.noseBridge); bridge.position.set(0, by0, headSurfaceZ(0, by0) - 0.0005); bridge.rotation.x = -0.18; hc.add(bridge);
  const tip = mesh(new T.SphereGeometry(0.0092, 16, 12), skin); tip.scale.set(nw, 0.9, 0.85); tip.position.set(0, ny, nz + 0.0025 + 0.0015 * a.noseBridge); hc.add(tip);
  for (const sx of [1, -1]) { const w = mesh(new T.SphereGeometry(0.0062, 12, 10), skin); w.scale.set(1, 0.75, 0.7); w.position.set(sx * 0.0085 * nw, ny - 0.0025, nz - 0.0025); hc.add(w); }
  // lips: two halves each, bent by smile
  const mw = F.mouthW, my = F.mouthY, mz = headSurfaceZ(0, my), lf = a.lipFull;
  const lipLine = plain(shade('#' + lip.color.getHexString(), 0.5), 0.6);
  for (const sx of [1, -1]) {
    const ul = mesh(new T.CapsuleGeometry(0.0034 * (1 + 0.45 * lf), mw * 0.34, 6, 12), lip);
    ul.rotation.z = Math.PI / 2 + sx * (0.1 + 0.16 * a.smile); ul.scale.set(1, 1, 0.5);
    ul.position.set(sx * mw * 0.2, my + 0.0042 + 0.0012 * lf + mw * 0.03 * a.smile, mz + 0.0012); hc.add(ul);
    const ln = mesh(new T.CapsuleGeometry(0.0011, mw * 0.4, 3, 8), lipLine, false);
    ln.rotation.z = Math.PI / 2 + sx * 0.2 * a.smile; ln.position.set(sx * mw * 0.22, my + mw * 0.045 * a.smile, mz + 0.0022); hc.add(ln);
  }
  const ll = mesh(new T.CapsuleGeometry(0.0046 * (1 + 0.5 * lf), mw * 0.42, 6, 12), lip);
  ll.rotation.z = Math.PI / 2; ll.scale.set(1, 1, 0.5); ll.position.set(0, my - 0.0048 - 0.0016 * lf, mz + 0.0008); hc.add(ll);

  // facial hair
  const fhm = hairMat(a.hairColor);
  const lipHide = (x, y) => Math.abs(x) < mw * 0.62 && y > my - 0.011 && y < my + 0.01;
  if (a.facialHair === 'stubble') {
    const sm = plain(shade(a.hairColor, 0.9), 1, { transparent: true, opacity: 0.32, depthWrite: false });
    hc.add(mesh(headGeo(48, 28, Math.PI / 2 - 1.35, 2.7, Math.PI * 0.55, Math.PI * 0.45, 0.0012, (x, y) => lipHide(x, y) || y > F.noseY - 0.012), sm, false));
  } else if (a.facialHair === 'beard') {
    hc.add(mesh(headGeo(48, 28, Math.PI / 2 - 1.4, 2.8, Math.PI * 0.52, Math.PI * 0.48, 0.006,
      (x, y) => lipHide(x, y) || (y > my + 0.012 && Math.abs(x) < 0.075) || (y > F.noseY && Math.abs(x) >= 0.075 && y > 0.0),
      (nx, ny, nz) => 0.004 * Math.sin(nx * 40) * Math.sin(ny * 37) + 0.006 * Math.max(0, -ny - 0.6)), fhm));
  }
  if (a.facialHair === 'mustache' || a.facialHair === 'beard') {
    for (const sx of [1, -1]) {
      const mu = mesh(new T.CapsuleGeometry(0.0055, mw * 0.35, 5, 10), fhm);
      mu.rotation.z = Math.PI / 2 + sx * 0.32; mu.scale.set(1, 1, 0.6);
      mu.position.set(sx * mw * 0.24, my + 0.013, headSurfaceZ(sx * mw * 0.24, my + 0.013) + 0.003); hc.add(mu);
    }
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
function cap(g, m, r = 0.129, thL = 0.42, tilt = 0) { const c = mesh(new T.SphereGeometry(r, 44, 18, 0, Math.PI * 2, 0, Math.PI * thL), m); c.scale.set(0.95, 1.03, 1); c.rotation.x = tilt; c.position.y = 0.002; g.add(c); return c; }
function fringe(g, m, phiL = 2.0, thS = 0.15, thL = 0.23, rz = 0) { const f = mesh(new T.SphereGeometry(0.1315, 32, 10, Math.PI / 2 - phiL / 2, phiL, Math.PI * thS, Math.PI * thL), m); f.scale.set(0.93, 1.03, 0.98); f.position.y = 0.002; f.rotation.z = rz; g.add(f); return f; }
function lathe(g, m, prof, gap, segs = 56, scaleZ = 0.97) { const l = mesh(weld(new T.LatheGeometry(prof.map(([r, y]) => V(r, y)), segs, gap, Math.PI * 2 - gap * 2)), m); l.scale.z = scaleZ; g.add(l); return l; }
const refZ = (x, y) => 0.1104 * Math.sqrt(Math.max(0, 1 - (x / 0.1058) ** 2 - (y / 0.1208) ** 2));
/** Bumpy hair volume with a face opening (hairline at y0). */
function volume(g, m, c, rad, bump, freq, y0 = 0.055) {
  const geo = new T.SphereGeometry(1, 64, 44), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i);
    const n = Math.sin(dx * freq + 1.3) * Math.sin(dy * freq * 1.1 + 0.4) * Math.sin(dz * freq * 0.9 + 2.1);
    const k = 1 + bump * n;
    let x = c[0] + dx * rad[0] * k, y = c[1] + dy * rad[1] * k, z = c[2] + dz * rad[2] * k;
    if (z > -0.02 && y < y0 && Math.abs(x) < 0.1) z = Math.min(z, Math.max(refZ(x, y) - 0.012, -0.03));
    p.setXYZ(i, x, y, z);
  }
  g.add(mesh(weld(geo), m)); return geo;
}

/** Tapered tube through points (hair-group space). r0 → r1 radius, flat squashes the x/z section. */
function strand(g, m, pts, r0, r1, flat = 1, segs = 24) {
  const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
  const geo = new T.TubeGeometry(curve, segs, 1, 10, false), p = geo.attributes.position, c = new T.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, r = r0 + (r1 - r0) * t; curve.getPointAt(t, c);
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
function bunAt(g, m, x, y, z, r) { const b = mesh(new T.SphereGeometry(r, 22, 16), m); b.position.set(x, y, z); b.scale.set(1, 0.9, 1); g.add(b);
  const w = mesh(new T.TorusGeometry(r * 0.8, r * 0.22, 8, 22), m); w.position.set(x, y - r * 0.3, z); w.rotation.x = Math.PI / 2 - 0.3; g.add(w); return b; }
const LONG = (L) => [[0.12, -0.12 - 0.34 * L + 0.02], [0.142, -0.1 - 0.34 * L], [0.152, -0.33 * Math.min(L, 1.1)], [0.147, -0.2], [0.138, -0.08], [0.13, 0.0], [0.11, 0.04]];
/** Long back/side curtain of hair; wave adds S-waves. */
function drape(g, m, L, o = {}) {
  const prof = LONG(L).map(([r, y]) => [r + (o.wave ? 0.012 * Math.sin(y * 28) : 0) + (o.extra || 0), y]);
  const d = mesh(weld(new T.LatheGeometry(prof.map(([r, y]) => V(r, y)), 44, Math.PI * (o.open ?? 0.52), Math.PI * (2 - 2 * (o.open ?? 0.52)))), m);
  d.scale.z = o.depth ?? 0.62; d.position.z = -0.03; g.add(d); return d;
}
function sideLocks(g, m, len = 0.3, x = 0.105, z = 0.035, r = 0.022) { for (const sx of [1, -1]) strand(g, m, [[sx * x, 0.02, z], [sx * (x + 0.012), -0.08, z + 0.01], [sx * (x + 0.01), -len, z]], r, r * 0.6, 1); }
function capLong(g, m) { cap(g, m, 0.129, 0.45); lathe(g, m, [[0.0, 0.135], [0.06, 0.127], [0.096, 0.108], [0.121, 0.078], [0.133, 0.035], [0.135, -0.02], [0.133, -0.08], [0.136, -0.13], [0.14, -0.15], [0.128, -0.152]], 0.78); }

const HAIR = {
  bob: { lift: 0, build(g, m) { cap(g, m); lathe(g, m, [[0.0, 0.135], [0.06, 0.126], [0.095, 0.106], [0.12, 0.076], [0.132, 0.036], [0.134, -0.01], [0.13, -0.06], [0.127, -0.094], [0.133, -0.117], [0.146, -0.13], [0.14, -0.137], [0.124, -0.129]], 0.9); fringe(g, m); } },
  pixie: { lift: -0.004, short: true, build(g, m) { cap(g, m, 0.126, 0.5, -0.2); fringe(g, m, 1.5, 0.12, 0.22, 0.28); lathe(g, m, [[0, 0.135], [0.07, 0.122], [0.11, 0.09], [0.126, 0.04], [0.127, -0.02], [0.12, -0.06], [0.108, -0.075]], 1.25); } },
  long: { lift: 0, build(g, m, a, L) {
    capLong(g, m); drape(g, m, L);
    for (const sx of [1, -1]) { const p = mesh(new T.SphereGeometry(0.1315, 20, 8, Math.PI / 2 + (sx > 0 ? -1.0 : 0.1), 0.9, Math.PI * 0.08, Math.PI * 0.3), m); p.scale.set(0.95, 1.03, 0.99); g.add(p); }
  } },
  ponytail: { lift: -0.008, build(g, m, a, L) {
    cap(g, m, 0.124, 0.56, -0.28);
    const tie = mesh(new T.TorusGeometry(0.022, 0.008, 8, 18), m); tie.position.set(0, 0.025, -0.124); g.add(tie);
    strand(g, m, [[0, 0.02, -0.13], [0, -0.04, -0.17], [0, -0.14 * L, -0.18], [0, -0.26 * L, -0.17]], 0.032, 0.008, 0.85);
  } },
  bun: { lift: -0.008, build(g, m) { cap(g, m, 0.124, 0.56, -0.3); bunAt(g, m, 0, 0.12, -0.06, 0.056); } },
  afro: { lift: 0.07, hatScale: 1.3, build(g, m, a, L) { volume(g, m, [0, 0.045, -0.03], [0.19 * (0.8 + 0.2 * L), 0.18 * (0.85 + 0.15 * L), 0.185 * (0.8 + 0.2 * L)], 0.035, 22, 0.06); } },
  curls: { lift: 0.03, hatScale: 1.15, build(g, m, a, L) { volume(g, m, [0, -0.01 * L, -0.02], [0.16, 0.175 * (0.85 + 0.15 * L), 0.162], 0.05, 26, 0.055); fringe(g, m, 1.9, 0.14, 0.2); } },
  braids: { lift: -0.008, build(g, m, a, L) { cap(g, m, 0.124, 0.56, -0.25); for (const sx of [1, -1]) braid(g, m, [[sx * 0.1, -0.03, -0.02], [sx * 0.115, -0.15, 0.04], [sx * 0.12, -0.36 * L, 0.07]], 0.022, 0.014, 12); } },
  buzz: { lift: -0.012, short: true, build(g, m) { cap(g, m, 0.119, 0.52, -0.3); } },
  bald: { lift: -0.016, short: true, build() {} },
  // ---- v3 styles
  lob: { lift: 0, build(g, m, a, L) { cap(g, m); lathe(g, m, [[0.0, 0.135], [0.06, 0.126], [0.095, 0.106], [0.12, 0.076], [0.132, 0.036], [0.136, -0.03], [0.137, -0.1], [0.14, -0.16 - 0.04 * L], [0.15, -0.19 - 0.05 * L], [0.135, -0.2 - 0.05 * L]], 0.95); fringe(g, m, 1.2, 0.15, 0.16, 0.3); } },
  shag: { lift: 0.008, build(g, m, a, L) { volume(g, m, [0, -0.02, -0.02], [0.148, 0.16 + 0.03 * L, 0.15], 0.045, 30, 0.05); for (const sx of [1, -1]) { const f = fringe(g, m, 0.9, 0.14, 0.2, -sx * 0.25); f.rotation.y = sx * 0.35; } } },
  wolf: { lift: 0.008, build(g, m, a, L) { volume(g, m, [0, 0.0, -0.02], [0.15, 0.15, 0.152], 0.05, 26, 0.05); fringe(g, m, 1.6, 0.14, 0.2); for (let i = -2; i <= 2; i++) strand(g, m, [[i * 0.035, -0.05, -0.12], [i * 0.04, -0.15, -0.13], [i * 0.045, -0.2 - 0.12 * L, -0.11]], 0.022, 0.006, 0.6); } },
  curtain: { lift: 0, build(g, m, a, L) { capLong(g, m); drape(g, m, L); for (const sx of [1, -1]) strand(g, m, [[sx * 0.01, 0.11, 0.11], [sx * 0.06, 0.06, 0.125], [sx * 0.1, -0.02, 0.1], [sx * 0.11, -0.12, 0.06]], 0.02, 0.012, 0.6); } },
  waves: { lift: 0.004, build(g, m, a, L) { capLong(g, m); drape(g, m, L * 1.15, { wave: true, extra: 0.01, depth: 0.7 }); for (const sx of [1, -1]) strand(g, m, [[sx * 0.11, 0.02, 0.05], [sx * 0.13, -0.08, 0.07], [sx * 0.12, -0.18, 0.05], [sx * 0.135, -0.3 * L, 0.04]], 0.026, 0.012, 1, 32); } },
  hime: { lift: 0, build(g, m, a, L) { capLong(g, m); drape(g, m, L * 1.1, { depth: 0.55 }); fringe(g, m, 2.3, 0.15, 0.26); for (const sx of [1, -1]) { const b = mesh(new T.BoxGeometry(0.012, 0.13, 0.045), m); b.position.set(sx * 0.115, -0.06, 0.06); g.add(b); } } },
  highpony: { lift: 0.0, build(g, m, a, L) { cap(g, m, 0.124, 0.58, -0.45); const tie = mesh(new T.TorusGeometry(0.024, 0.009, 8, 18), m); tie.position.set(0, 0.11, -0.095); tie.rotation.x = 1.1; g.add(tie);
    strand(g, m, [[0, 0.12, -0.1], [0, 0.15, -0.17], [0, 0.04, -0.22], [0, -0.12 * L, -0.2], [0, -0.24 * L, -0.17]], 0.035, 0.008, 0.85, 30); } },
  spacebuns: { lift: 0.02, build(g, m) { cap(g, m, 0.124, 0.56, -0.15); for (const sx of [1, -1]) bunAt(g, m, sx * 0.085, 0.1, -0.03, 0.045); } },
  pigtails: { lift: -0.006, build(g, m, a, L) { cap(g, m, 0.125, 0.55, -0.15); fringe(g, m, 1.8, 0.15, 0.2); for (const sx of [1, -1]) { const t = mesh(new T.TorusGeometry(0.018, 0.007, 8, 16), m); t.position.set(sx * 0.115, -0.03, -0.06); t.rotation.y = Math.PI / 2; g.add(t);
    strand(g, m, [[sx * 0.12, -0.03, -0.06], [sx * 0.15, -0.1, -0.05], [sx * 0.15, -0.22 * L, -0.03]], 0.028, 0.008, 0.85); } } },
  halfup: { lift: 0.004, build(g, m, a, L) { capLong(g, m); drape(g, m, L); bunAt(g, m, 0, 0.08, -0.12, 0.032); } },
  frenchbraid: { lift: -0.008, build(g, m, a, L) { cap(g, m, 0.125, 0.56, -0.3); braid(g, m, [[0, 0.1, -0.1], [0, 0.0, -0.135], [0, -0.12, -0.14], [0, -0.3 * L, -0.12]], 0.03, 0.016, 16); } },
  locs: { lift: 0.01, build(g, m, a, L) { cap(g, m, 0.13, 0.5, -0.1);
    for (let i = 0; i < 22; i++) { const ang = Math.PI * 0.32 + (i / 21) * Math.PI * 1.36, x = Math.sin(ang) * 0.12, z = Math.cos(ang) * 0.12; const len = 0.22 + 0.2 * L + 0.03 * Math.sin(i * 2.3);
      strand(g, m, [[x * 0.9, 0.06, z * 0.9], [x * 1.12, -0.04, z * 1.1], [x * 1.2, -len, z * 1.05 + 0.01]], 0.011, 0.009, 1, 12); } } },
  cornrows: { lift: -0.01, short: true, build(g, m, a, L) { cap(g, m, 0.12, 0.55, -0.25);
    for (let i = -3; i <= 3; i++) { const t = mesh(new T.TorusGeometry(0.124, 0.006, 6, 30, Math.PI * 0.75), m); t.rotation.set(0, Math.PI / 2 + i * 0.12, Math.PI * 0.62); t.position.y = 0.0; g.add(t); }
    for (const sx of [1, -1]) braid(g, m, [[sx * 0.03, -0.08, -0.12], [sx * 0.04, -0.2 * L, -0.12]], 0.012, 0.009, 8); } },
  puffs: { lift: 0.03, build(g, m) { cap(g, m, 0.124, 0.56, -0.1); for (const sx of [1, -1]) { const p = new T.Group(); volume(p, m, [0, 0, 0], [0.07, 0.065, 0.07], 0.06, 30, -1); p.position.set(sx * 0.09, 0.1, -0.03); g.add(p); } } },
  twa: { lift: 0.015, hatScale: 1.08, short: true, build(g, m) { volume(g, m, [0, 0.03, -0.015], [0.138, 0.14, 0.142], 0.03, 34, 0.07); } },
  mohawk: { lift: 0.0, short: true, build(g, m, a, L) { cap(g, m, 0.118, 0.52, -0.3); const r = mesh(new T.TorusGeometry(0.11, 0.02 + 0.01 * L, 8, 30, Math.PI * 1.1), m); r.rotation.set(0, Math.PI / 2, Math.PI * 0.45); r.scale.set(1, 1.1 + 0.25 * L, 0.5); r.position.y = 0.02; g.add(r); } },
  quiff: { lift: 0.02, short: true, build(g, m) { cap(g, m, 0.12, 0.52, -0.3); const q = mesh(new T.SphereGeometry(0.085, 24, 14), m); q.scale.set(1, 0.55, 1.2); q.position.set(0, 0.11, 0.03); q.rotation.x = -0.3; g.add(q); } },
  slick: { lift: -0.004, short: true, build(g, m) { cap(g, m, 0.127, 0.55, -0.45); lathe(g, m, [[0, 0.135], [0.07, 0.122], [0.11, 0.09], [0.127, 0.04], [0.128, -0.02], [0.12, -0.07]], 1.3); } },
  mullet: { lift: 0.004, build(g, m, a, L) { cap(g, m, 0.127, 0.5, -0.2); fringe(g, m, 1.4, 0.13, 0.18); volume(g, m, [0, -0.12, -0.08], [0.1, 0.1 + 0.05 * L, 0.06], 0.05, 26, -1); } },
  messybun: { lift: -0.004, build(g, m) { cap(g, m, 0.125, 0.56, -0.3); const b = new T.Group(); volume(b, m, [0, 0, 0], [0.065, 0.055, 0.065], 0.09, 24, -1); b.position.set(0, 0.125, -0.055); g.add(b); sideLocks(g, m, 0.12, 0.1, 0.05, 0.009); } },
  chignon: { lift: -0.01, build(g, m) { cap(g, m, 0.125, 0.56, -0.38); bunAt(g, m, 0, -0.07, -0.125, 0.05); } },
  beehive: { lift: 0.08, hatScale: 1.1, build(g, m) { cap(g, m, 0.128, 0.5, -0.1); const h = mesh(new T.SphereGeometry(0.11, 28, 18), m); h.scale.set(1.0, 1.05, 1.05); h.position.set(0, 0.1, -0.03); g.add(h); lathe(g, m, [[0, 0.1], [0.12, 0.06], [0.133, 0.0], [0.13, -0.05], [0.142, -0.08], [0.12, -0.085]], 0.9); } },
  fingerwaves: { lift: -0.006, short: true, build(g, m) { const c = new T.Group(); volume(c, m, [0, 0.01, -0.01], [0.135, 0.135, 0.138], 0.02, 14, 0.06); g.add(c); fringe(g, m, 1.6, 0.13, 0.2, 0.3); } },
  bowl: { lift: 0, short: true, build(g, m) { cap(g, m, 0.13, 0.5, 0); lathe(g, m, [[0, 0.14], [0.07, 0.128], [0.12, 0.09], [0.136, 0.04], [0.137, 0.0], [0.13, -0.01]], 0.0); fringe(g, m, 2.6, 0.15, 0.22); } },
  curlybob: { lift: 0.02, hatScale: 1.1, build(g, m, a, L) { volume(g, m, [0, -0.03, -0.015], [0.16, 0.15 + 0.03 * L, 0.158], 0.06, 30, 0.055); } },
  manbun: { lift: -0.006, short: true, build(g, m) { cap(g, m, 0.124, 0.56, -0.35); bunAt(g, m, 0, 0.1, -0.1, 0.038); } }
};
FV.Character = { build, mat, plain, mesh, limb, headSurfaceZ, shoulderSlope, skinMat, hairMat, weld };
