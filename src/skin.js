/* FASHIONVERSE — skinning kit. Every body part and garment piece is authored on named bones, then baked into
 * one SkinnedMesh per material that shares the rig's skeleton. Joints bend smoothly and a whole outfit costs a
 * handful of draw calls. Limb sweeps (sleeves, trouser legs, skin) are continuous across shoulder/elbow/hip/knee. */
import * as THREE from 'three';
const T = THREE;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const gs = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));

/** Rest matrix of a bone in root space (root at origin). Live before bind(), captured after. */
function rest(rig, name) {
  if (rig.rest) return rig.rest[name];
  rig.root.updateMatrixWorld(true);
  return new T.Matrix4().copy(rig.root.matrixWorld).invert().multiply(rig.bones[name].matrixWorld);
}
/** Capture the rest pose and create the shared skeleton. Call once, when every bone exists and is unposed. */
function bind(rig) {
  const names = Object.keys(rig.bones), r = {};
  for (const n of names) r[n] = rest(rig, n);
  rig.rest = r; rig.index = Object.fromEntries(names.map((n, i) => [n, i]));
  rig.nameOf = new Map(names.map(n => [rig.bones[n], n]));
  rig.skeleton = new T.Skeleton(names.map(n => rig.bones[n]), names.map(n => r[n].clone().invert()));
  rig.root.userData.skeleton = rig.skeleton;
}

// ---------- body profiles (metres along the limb from its joint) ----------
const ARM_IN = 0.115; // how far the arm sweep reaches inward from the shoulder joint, under the neckline
function armR(s) {
  const A = FV.body.arm, a = FV.body.look, sr = FV.body.shoulder.r * 0.93;
  if (s < 0) return lerp(sr, 0.034, smooth(0, -ARM_IN, s));
  const u = A.upperLen, bul = 0.05 + 0.1 * Math.max(0, a.muscle);
  const up = lerp(A.upperR, A.upperR2, s / u) * (1 + bul * gs(s / u, 0.38, 0.26));
  const f = clamp01((s - u) / A.foreLen), fo = lerp(A.foreR, A.foreR2, f) * (1 + 0.1 * gs(f, 0.25, 0.22)) * (1 - 0.2 * smooth(0.72, 1, f));
  const r = lerp(up, fo, smooth(u - 0.05, u + 0.04, s));
  return lerp(sr, r, smooth(0, 0.085, s));
}
/** Thigh tops are drawn in under the hip line so the leg emerges from the pelvis instead of stepping out of it. */
function hipK(s) { const L = FV.body.leg, y = Math.max(-0.07, L.y - s); return lerp(Math.min(1, (FV.torsoRadiusAt(y) - 0.004 - L.x) / L.upperR), 1, smooth(-0.03, 0.09, s)); }
function legR(s) {
  const L = FV.body.leg, a = FV.body.look, u = L.upperLen;
  const up = lerp(L.upperR, L.upperR2, clamp01(s / u)) * (1 + 0.05 * gs(s / u, 0.25, 0.3)) * hipK(s);
  const f = clamp01((s - u) / L.lowerLen), lo = lerp(L.lowerR, L.lowerR2, f) * (1 + (0.14 + 0.08 * a.muscle) * gs(f, 0.3, 0.2)) * (1 - 0.16 * smooth(0.6, 0.97, f));
  return lerp(up, lo, smooth(u - 0.06, u + 0.05, s));
}
/** Extra front-back depth where the thigh meets the pelvis, so legs flow out of the hips without a step. */
const legDepth = s => 1 + 0.2 * gs(s, 0.05, 0.07);
const legZ = s => { const L = FV.body.leg, f = (s - L.upperLen) / L.lowerLen; return -0.009 * gs(f, 0.3, 0.25) + 0.003 * gs(f, 0, 0.12) - 0.004 * (1 - smooth(-0.05, 0.12, s)); };

/** Arm centre line (root space): from under the neckline over the shoulder, then straight down the arm. */
function armPath(rig, side) {
  const sx = side === 'L' ? 1 : -1, M = rest(rig, 'upperArm.' + side), p0 = new T.Vector3().setFromMatrixPosition(M), d = new T.Vector3(0, -1, 0).transformDirection(M);
  const A = new T.Vector3(sx * 0.047, FV.body.hipHeight + 0.466, 0), C = p0.clone().add(new T.Vector3(sx * 0.018, 0.034, 0)), E = p0.clone().addScaledVector(d, 0.06);
  return s => { if (s >= 0.06) return p0.clone().addScaledVector(d, s); const q = clamp01((s + ARM_IN) / (0.06 + ARM_IN)), k = 1 - q; return new T.Vector3().addScaledVector(A, k * k).addScaledVector(C, 2 * k * q).addScaledVector(E, q * q); };
}
/** Smooth union: both surfaces swell where they meet, so shoulder and chest flow together instead of creasing. */
const BLEND = 0.05, swell = d => { const h = Math.max(0, BLEND - Math.abs(d)); return h * h / (4 * BLEND); };
const legC = (rig, side) => { const p0 = new T.Vector3().setFromMatrixPosition(rest(rig, 'upperLeg.' + side)); return s => new T.Vector3(p0.x, p0.y - s, legZ(s)); };
/** Swell and share shading where the torso meets the arms (and thighs). geo: hips space, z divided by depth. */
function blendTorso(rig, geo, depth, off = 0, legs = false) {
  const p = geo.attributes.position, hy = FV.body.hipHeight, A = armPath(rig, 'L'), G = legC(rig, 'L'), arm = [], leg = []; for (let s = -ARM_IN; s <= 0.17; s += 0.012) arm.push([A(s), armR(s) + off]);
  if (legs) for (let s = -0.05; s <= 0.14; s += 0.012) leg.push([G(s), legR(s) + off]);
  FV.Character.weld(geo); const n = geo.attributes.normal, v = new T.Vector3(), e = new T.Vector3(), b = new T.Vector3(), q = new T.Vector3();
  const near = i => { // distance to the closest limb surface, its outward direction in e, and a fade weight
    const y = p.getY(i), list = y > 0.24 ? arm : legs && y < 0.05 ? leg : null; if (!list) return null; const k = list === leg ? legDepth(0.05) : 1;
    v.set(Math.abs(p.getX(i)), y + hy, p.getZ(i) * depth); let d = 9; for (const [c, r] of list) { b.copy(v).sub(c); b.z /= k; const t = b.length() - r; if (t < d) { d = t; e.copy(b); } } e.z /= k; e.normalize();
    return [d, list === leg ? smooth(0.05, 0, y) : smooth(0.24, 0.32, y), list === leg];
  };
  const move = []; for (let i = 0; i < p.count; i++) { const r = near(i); if (!r) continue; const h = swell(r[0]) * r[1] * (r[2] ? 1 : smooth(0.004, 0.05, v.x)); if (h) move.push([i, h]); }
  for (const [i, h] of move) p.setXYZ(i, p.getX(i) + n.getX(i) * h, p.getY(i) + n.getY(i) * h * 0.5, p.getZ(i) + n.getZ(i) * h);
  FV.Character.weld(geo); const m = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) { const r = near(i); if (!r) continue; const w = 0.95 * smooth(0.045, 0.004, Math.abs(r[0])) * r[1]; if (!w) continue; q.set(m.getX(i), m.getY(i), m.getZ(i)); q.x += w * e.x * (p.getX(i) < 0 ? -1 : 1); q.y += w * e.y; q.z += w * e.z; q.normalize(); m.setXYZ(i, q.x, q.y, q.z); }
}
/** Continuous tube along an arm or leg. R(s, th) → radius (th: 0 outer side, π/2 front). rim: finished hem at s1. */
function sweep(rig, limb, side, s0, s1, R, material, o = {}) {
  const S = FV.body, sx = side === 'L' ? 1 : -1, arm = limb === 'arm', seg = FV.Q(o.seg || 24, 12);
  const M = rest(rig, (arm ? 'upperArm.' : 'upperLeg.') + side), p0 = new T.Vector3().setFromMatrixPosition(M);
  const d = new T.Vector3(0, -1, 0).transformDirection(M), hipY = S.hipHeight;
  const P = arm ? armPath(rig, side) : s => { const p = p0.clone().addScaledVector(d, s); p.z += legZ(s); return p; };
  const ups = arm ? S.arm.upperLen : S.leg.upperLen, names = arm ? ['chest', 'upperArm.' + side, 'foreArm.' + side] : ['hips', 'upperLeg.' + side, 'lowerLeg.' + side];
  const ids = names.map(n => rig.index[n]);
  const n = Math.max(3, Math.ceil((s1 - s0) / (o.step || 0.013) * (0.4 + 0.6 * FV.lod))), rows = [];
  for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n); rows.push([s, 0, i / n]); }
  if (o.rim) { const t = o.rim; rows.push([s1 + 0.0015, t * 0.5, 1], [s1 + 0.003, t * 0.1, 1], [s1 + 0.002, -t * 1.2, 1], [s1 - 0.02, -t * 1.6, 1]); }
  const nv = rows.length * (seg + 1), pos = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Float32Array(nv * 4), idx = [];
  const T1 = new T.Vector3(), N = new T.Vector3(), circ = o.uvU ?? 0.45;
  rows.forEach(([s, add], i) => {
    const c = P(s); T1.copy(P(s + 0.003)).sub(P(s - 0.003)); T1.z = 0; T1.normalize(); N.set(-T1.y * sx, T1.x * sx, 0);
    const w1 = arm ? smooth(-0.045, 0.045, s) : smooth(-0.05, 0.06, s), w2 = smooth(ups - 0.04, ups + 0.04, s);
    for (let j = 0; j <= seg; j++) {
      const th = j / seg * Math.PI * 2; let r = R(s, th) + add; const k = i * (seg + 1) + j;
      if (arm && s < 0.17) { const x = c.x + N.x * Math.cos(th) * r, y = c.y + N.y * Math.cos(th) * r - hipY, z = Math.sin(th) * r; r += swell(Math.hypot(x, z / S.depthScale) - FV.torsoRadiusAt(Math.min(0.5, y)) - (o.off || 0)) * smooth(0.17, 0.1, s); }
      if (!arm && o.off && s < 0.13) { const x = c.x + N.x * Math.cos(th) * r, z = c.z + Math.sin(th) * r * legDepth(s); r += swell(Math.hypot(x, z / S.depthScale) - FV.torsoRadiusAt(Math.max(-0.1, c.y - hipY)) - (o.off || 0)) * smooth(0.13, 0.06, s); }
      const rz = r * (arm ? 1 : legDepth(s));
      pos[k * 3] = c.x + N.x * Math.cos(th) * r; pos[k * 3 + 1] = c.y + N.y * Math.cos(th) * r; pos[k * 3 + 2] = c.z + Math.sin(th) * rz;
      uv[k * 2] = j / seg * circ * (o.uvK || 1); uv[k * 2 + 1] = -s / 0.62 * (o.uvK || 1);
      si.set([ids[0], ids[1], ids[2], 0], k * 4); sw.set([(1 - w1) * (1 - w2), w1 * (1 - w2), w2, 0], k * 4);
    }
  });
  const row = seg + 1;
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * row + j, b = a + row; sx > 0 ? idx.push(a, a + 1, b, a + 1, b + 1, b) : idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); g.setIndex(idx);
  g.computeVertexNormals();
  const nn = g.attributes.normal; // close the seam
  for (let i = 0; i < rows.length; i++) { const a = i * row, b = a + seg; N.set(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize(); nn.setXYZ(a, N.x, N.y, N.z); nn.setXYZ(b, N.x, N.y, N.z); }
  for (let k = 0; k < nv; k++) { const x = pos[k * 3], y = pos[k * 3 + 1] - hipY, z = pos[k * 3 + 2], D = S.depthScale, d = Math.hypot(x, z / D) - FV.torsoRadiusAt(Math.min(0.5, y)) - (o.off || 0), w = 0.95 * smooth(0.045, 0.004, Math.abs(d)) * (arm ? smooth(0.24, 0.32, y) : smooth(-0.13, -0.07, y)); if (!w || rows[(k / row) | 0][0] > 0.17) continue; const l = Math.hypot(x, z / D / D) || 1; N.set(nn.getX(k) + w * x / l, nn.getY(k), nn.getZ(k) + w * z / D / D / l).normalize(); nn.setXYZ(k, N.x, N.y, N.z); }
  const m = new T.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
}

/** Weights for anything authored on the hips bone: follows hips → spine → chest by height; skirts follow the thighs. */
function torsoWeights(rig, x, y, skirt, out) {
  const I = rig.index;
  if (skirt && y < -0.07) {
    const w = 0.85 * smooth(-0.06, -0.3, y), l = smooth(-0.085, 0.085, x);
    out[0] = I.hips; out[1] = I['upperLeg.L']; out[2] = I['upperLeg.R']; out[3] = 0; out[4] = 1 - w; out[5] = w * l; out[6] = w * (1 - l); out[7] = 0; return;
  }
  const a = smooth(0.05, 0.19, y), b = smooth(0.22, 0.38, y);
  out[0] = I.hips; out[1] = I.spine; out[2] = I.chest; out[3] = 0; out[4] = 1 - a; out[5] = a * (1 - b); out[6] = a * b; out[7] = 0;
}

/** Bake objects parented to bones into skinned meshes (one per material + castShadow). Source geometry is freed. */
function flatten(rig, objs, decorate) {
  const groups = new Map(), all = [];
  for (const o of objs) o.traverse(m => { if (m.isMesh && m.visible && !all.includes(m)) all.push(m); });
  for (const m of all) {
    const M = new T.Matrix4(); let o = m;
    while (o && !rig.nameOf.has(o)) { o.updateMatrix(); M.premultiply(o.matrix); o = o.parent; }
    if (!o) continue;
    const bone = rig.nameOf.get(o), mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!m.geometry.attributes.skinIndex) M.premultiply(rig.rest[bone]);
    const k = mat.uuid + '|' + m.castShadow;
    (groups.get(k) || groups.set(k, []).get(k)).push({ m, M, bone, mat });
  }
  const out = [], v = new T.Vector3(), w = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const list of groups.values()) {
    let nv = 0, ni = 0; for (const { m } of list) { const c = m.geometry.attributes.position.count; nv += c; ni += m.geometry.index ? m.geometry.index.count : c; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Float32Array(nv * 4), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni);
    const col = list[0].mat.vertexColors ? new Float32Array(nv * 3).fill(1) : null;
    let v0 = 0, i0 = 0; const NM = new T.Matrix3();
    for (const { m, M, bone } of list) {
      const g = m.geometry; if (!g.attributes.normal) g.computeVertexNormals();
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, s = g.attributes.skinIndex, q = g.attributes.skinWeight;
      NM.getNormalMatrix(M); const flip = M.determinant() < 0, hy = rig.rest.hips.elements[13], bi = rig.index[bone];
      for (let i = 0; i < p.count; i++) {
        const k = v0 + i;
        v.fromBufferAttribute(p, i).applyMatrix4(M); pos[k * 3] = v.x; pos[k * 3 + 1] = v.y; pos[k * 3 + 2] = v.z;
        if (s) for (let e = 0; e < 4; e++) { si[k * 4 + e] = s.array[i * 4 + e]; sw[k * 4 + e] = q.array[i * 4 + e]; }
        else if (bone === 'hips') { torsoWeights(rig, v.x, v.y - hy, m.userData.skirt, w); for (let e = 0; e < 4; e++) { si[k * 4 + e] = w[e]; sw[k * 4 + e] = w[4 + e]; } }
        else { si[k * 4] = bi; sw[k * 4] = 1; }
        v.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); nor[k * 3] = v.x; nor[k * 3 + 1] = v.y; nor[k * 3 + 2] = v.z;
        if (u) { uv[k * 2] = u.getX(i); uv[k * 2 + 1] = u.getY(i); }
        if (col && c) { col[k * 3] = c.getX(i); col[k * 3 + 1] = c.getY(i); col[k * 3 + 2] = c.getZ(i); }
      }
      const cnt = g.index ? g.index.count : p.count;
      for (let i = 0; i < cnt; i += 3) for (let e = 0; e < 3; e++) { const f = i + (flip ? 2 - e : e); idx[i0 + i + e] = v0 + (g.index ? g.index.getX(f) : f); }
      v0 += p.count; i0 += cnt;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (col) g.setAttribute('color', new T.BufferAttribute(col, 3));
    g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); g.setIndex(new T.BufferAttribute(idx, 1));
    const sm = new T.SkinnedMesh(g, list[0].mat); sm.castShadow = list[0].m.castShadow; sm.receiveShadow = true; sm.frustumCulled = false;
    sm.bind(rig.skeleton, new T.Matrix4()); rig.root.add(sm); decorate && decorate(sm); out.push(sm);
  }
  for (const o of objs) o.parent && o.parent.remove(o);
  for (const m of all) if (!m.geometry.userData.shared) m.geometry.dispose();
  return out;
}

/** Static copy of a skinned mesh in its current pose, vertices in world space (boutique displays). */
function freeze(m) {
  m.updateMatrixWorld(true);
  const sk = m.skeleton, g = m.geometry.clone(), p = g.attributes.position, n = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const B = sk.bones.map((b, i) => { b.updateWorldMatrix(true, false); return new T.Matrix4().multiplyMatrices(b.matrixWorld, sk.boneInverses[i]).elements; });
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), b = n.getY(i), c = n.getZ(i); let X = 0, Y = 0, Z = 0, A = 0, C = 0, D = 0;
    for (let e = 0; e < 4; e++) { const w = sw.array[i * 4 + e]; if (!w) continue; const q = B[si.array[i * 4 + e]];
      X += w * (q[0] * x + q[4] * y + q[8] * z + q[12]); Y += w * (q[1] * x + q[5] * y + q[9] * z + q[13]); Z += w * (q[2] * x + q[6] * y + q[10] * z + q[14]);
      A += w * (q[0] * a + q[4] * b + q[8] * c); C += w * (q[1] * a + q[5] * b + q[9] * c); D += w * (q[2] * a + q[6] * b + q[10] * c); }
    const l = Math.hypot(A, C, D) || 1; p.setXYZ(i, X, Y, Z); n.setXYZ(i, A / l, C / l, D / l);
  }
  g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight');
  const o = new T.Mesh(g, m.material); o.castShadow = m.castShadow; o.receiveShadow = true; o.userData = Object.assign({}, m.userData); return o;
}

FV.Skin = { blendTorso, bind, rest, sweep, flatten, freeze, armR, legR, hipK, legDepth, ARM_IN, smooth, gs, lerp };
