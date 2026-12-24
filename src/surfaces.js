/* FASHIONVERSE — world surfaces: procedural tileable colour + normal maps (original, no files), rounded boxes with
 * metre-scaled UVs, and static batching. Colour maps are near-white so one map tints to any palette colour. */
import * as THREE from 'three';
const T = THREE;
/** Mesh detail: 1 for the player, lower while building residents and shop displays. */
FV.lod = 1; FV.Q = (n, min = 3) => FV.lod === 1 ? n : Math.max(Math.min(n, min), Math.round(n * FV.lod));
/** THREE with round primitives that honour FV.lod (used by the character and clothing builders). */
FV.LodThree = Object.assign({}, THREE, {
  SphereGeometry: class extends THREE.SphereGeometry { constructor(r, w = 32, h = 16, ...a) { super(r, FV.Q(w, 7), FV.Q(h, 5), ...a); } },
  CapsuleGeometry: class extends THREE.CapsuleGeometry { constructor(r, l, c = 4, s = 8, ...a) { super(r, l, FV.Q(c, 3), FV.Q(s, 7), ...a); } },
  TorusGeometry: class extends THREE.TorusGeometry { constructor(r, t, s = 12, n = 48, ...a) { super(r, t, FV.Q(s, 5), FV.Q(n, 10), ...a); } }
});

const N = 256;
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** Tileable value noise with octaves, 0..1. */
function noise(cells, oct = 3) {
  const out = new Float32Array(N * N); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++, cells *= 2, amp *= 0.5) {
    const g = Float32Array.from({ length: cells * cells }, rnd); tot += amp;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x / N * cells, fy = y / N * cells, x0 = fx | 0, y0 = fy | 0; let u = fx - x0, v = fy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells, a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
      out[y * N + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
/** Each kind returns { h: height 0..1, c: brightness 0..1 (per pixel), k: normal strength, size: metres per tile, warm }. */
const KINDS = {
  paving() { // staggered dressed-stone slabs with soft worn edges
    const f = noise(16, 3), m = noise(4, 2), h = new Float32Array(N * N), c = new Float32Array(N * N), tone = Array.from({ length: 32 }, rnd);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const row = y >> 6, xx = (x + (row % 2) * 48) % N, w = 96, col = Math.min(2, Math.floor(xx / w)), ww = col === 2 ? N - 192 : w, u = xx - col * w, v = y & 63;
      const e = Math.min(u, ww - u, v, 64 - v), edge = Math.min(1, Math.max(0, (e - 1.2) / 4.5)), i = y * N + x, t = tone[row * 3 + col];
      h[i] = Math.sqrt(edge) * 0.8 + f[i] * 0.16 + t * 0.05; c[i] = (0.62 + 0.38 * Math.min(1, edge * 1.6)) * (0.86 + 0.1 * t + 0.1 * (m[i] - 0.5) + 0.12 * (f[i] - 0.5));
    }
    return { h, c, k: 5, size: 2.4 };
  },
  plaster() { const a = noise(8, 5), b = noise(3, 2); return { h: a, c: a.map((v, i) => 0.93 + 0.05 * (v - 0.5) + 0.07 * (b[i] - 0.5)), k: 2.2, size: 1.6 }; },
  stone() { const a = noise(12, 4), b = noise(3, 3); return { h: a.map((v, i) => v * 0.7 + b[i] * 0.3), c: a.map((v, i) => 0.9 + 0.16 * (v - 0.5) + 0.1 * (b[i] - 0.5)), k: 3, size: 1.2 }; },
  wood() { // planks along x with grain
    const a = noise(4, 3), h = new Float32Array(N * N), c = new Float32Array(N * N), fine = Array.from({ length: N }, rnd), tone = Array.from({ length: 8 }, rnd);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, p = y >> 6, v = y & 63, e = Math.min(1, Math.min(v, 63 - v) / 1.6);
      const warp = a[(y * N) + ((x + p * 71) % N)] * 34, g = 0.5 + 0.5 * Math.sin((v + warp) * 0.75), s = fine[(y * 3 + (warp | 0)) % N];
      h[i] = e * 0.7 + g * 0.16 + s * 0.08; c[i] = (0.55 + 0.45 * e) * (0.83 + 0.1 * tone[p] + 0.1 * g + 0.06 * s); }
    return { h, c, k: 2.4, size: 0.9 };
  },
  grain() { const w = KINDS.wood(), a = noise(5, 3), fine = Array.from({ length: N }, rnd); // furniture timber, no plank gaps
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, warp = a[i] * 9, g = 0.5 + 0.5 * Math.sin(y * Math.PI * 20 / N + warp * 0.5), s = fine[(y + (warp | 0)) % N]; w.h[i] = g * 0.12 + s * 0.12; w.c[i] = 0.88 + 0.07 * g + 0.07 * s; }
    w.k = 1.2; w.size = 0.8; return w; },
  marble() { const a = noise(4, 5), b = noise(3, 3), c = a.map((v, i) => { const t = Math.abs(Math.sin((v * 2.6 + b[i] * 1.5) * Math.PI)); return 0.97 - 0.2 * Math.exp(-t * 9) - 0.05 * b[i]; }); return { h: a.map(() => 0.5), c, k: 0, size: 2 }; },
  tiles() { const m = KINDS.marble(), h = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x & 127, v = y & 127, e = Math.min(1, Math.min(u, 127 - u, v, 127 - v) / 1.8), i = y * N + x; h[i] = e; m.c[i] *= (0.72 + 0.28 * e) * (((x >> 7) + (y >> 7)) % 2 ? 0.93 : 1); } return { h, c: m.c, k: 1.6, size: 2 }; },
  boucle() { const a = noise(40, 2), b = noise(6, 2); return { h: a, c: a.map((v, i) => 0.84 + 0.2 * v + 0.06 * (b[i] - 0.5)), k: 3.4, size: 0.42 }; },
  linen() { const a = noise(64, 1), h = new Float32Array(N * N), c = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, wv = ((x >> 2) + (y >> 2)) % 2 ? Math.sin((x & 3) / 3 * Math.PI) : Math.sin((y & 3) / 3 * Math.PI); h[i] = wv * 0.6 + a[i] * 0.4; c[i] = 0.88 + 0.07 * wv + 0.07 * a[i]; } return { h, c, k: 1.8, size: 0.3 }; },
  bark() { const a = noise(6, 4), h = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; h[i] = 0.5 + 0.5 * Math.sin(x * Math.PI * 24 / N + a[i] * 9); } return { h, c: h.map((v, i) => 0.62 + 0.3 * v + 0.15 * a[i]), k: 4, size: 0.5 }; },
  ripple() { const a = noise(5, 3); return { h: a, c: a.map(() => 1), k: 6, size: 1.1 }; },
  grass() { const a = noise(48, 2), b = noise(5, 2); return { h: a, c: a.map((v, i) => 0.6 + 0.45 * v + 0.25 * (b[i] - 0.5)), k: 5, size: 0.9 }; }
};
const maps = {};
function surfaceMaps(kind) {
  if (maps[kind]) return maps[kind];
  seed = 11 + kind.length * 7;
  const { h, c, k, size } = KINDS[kind]();
  const tex = (fill, srgb) => { const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N); fill(im.data); g.putImageData(im, 0, 0); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.repeat.set(1 / size, 1 / size); return t; };
  const map = tex(d => { for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(1, c[i])) * 255; d[i * 4] = v; d[i * 4 + 1] = v * 0.99; d[i * 4 + 2] = v * 0.975; d[i * 4 + 3] = 255; } }, true);
  const normal = k ? tex(d => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * k, dy = (h[((y + N - 1) % N) * N + x] - h[((y + 1) % N) * N + x]) * k, l = Math.hypot(dx, dy, 1); d[i * 4] = (0.5 - dx / l / 2) * 255; d[i * 4 + 1] = (0.5 - dy / l / 2) * 255; d[i * 4 + 2] = (0.5 + 0.5 / l) * 255; d[i * 4 + 3] = 255; } }) : null;
  return (maps[kind] = { map, normal });
}
const mats = {};
/** Tinted tactile surface. Geometry must carry metre-scaled UVs (rbox / planeUV / worldUV). */
function surface(kind, color, rough = 0.85, extra) {
  const k = `${kind}|${color}|${rough}|${extra ? JSON.stringify(extra) : ''}`; if (mats[k]) return mats[k];
  const m = surfaceMaps(kind), o = Object.assign({ color: new T.Color(color), roughness: rough, map: m.map }, extra || {});
  if (m.normal) o.normalMap = m.normal;
  return (mats[k] = o.clearcoat || o.sheen ? new T.MeshPhysicalMaterial(o) : new T.MeshStandardMaterial(o));
}

/** Box with rounded edges; UVs in metres per face so textures keep one scale everywhere. */
function rbox(w, h, d, r = 0.02, seg = 3) {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4); const n = seg * 2 + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv, half = 0.5 / n, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), fx = nn.getX(i), fy = nn.getY(i);
    v.set(x - Math.sign(x) * half, y - Math.sign(y) * half, z - Math.sign(z) * half).normalize();
    const X = Math.sign(x) * (w / 2 - r) + v.x * r, Y = Math.sign(y) * (h / 2 - r) + v.y * r, Z = Math.sign(z) * (d / 2 - r) + v.z * r;
    p.setXYZ(i, X, Y, Z); nn.setXYZ(i, v.x, v.y, v.z);
    Math.abs(fx) > 0.5 ? uv.setXY(i, Z, Y) : Math.abs(fy) > 0.5 ? uv.setXY(i, X, Z) : uv.setXY(i, X, Y);
  }
  return g;
}
/** Metre-scaled UVs for lathe-like (round) or planar geometry. */
function planeUV(g) { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) - b.min.x, p.getY(i) - b.min.y); return g; }
function roundUV(g, r) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, uv.getX(i) * Math.round(Math.PI * 2 * r * 2) / 2, p.getY(i) + Math.hypot(p.getX(i), p.getZ(i)) * 0.5); return g; }
/** Smooth turned profile (pots, columns, fountain bowls). */
function turned(pts, segs = 40, smoothIt = true) {
  let v = pts.map(([r, y]) => new T.Vector2(r, y)); if (smoothIt) { const c = new T.CatmullRomCurve3(v.map(p => new T.Vector3(p.x, p.y, 0)), false, 'centripetal'); v = c.getPoints(pts.length * 4).map(p => new T.Vector2(Math.max(0, p.x), p.y)); }
  return roundUV(new T.LatheGeometry(v, segs), Math.max(...pts.map(p => p[0])));
}
/** Leafy crown: hundreds of cupped leaves over soft blobs. blobs: [[x,y,z,r]…]. Returns geometry with vertex colours. */
function foliage(blobs, perBlob = 130, leaf = 0.16, tone = 0.3, detail = 2) {
  const pos = [], nor = [], col = [], uv = [], idx = []; seed = 31; const q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), n = new T.Vector3();
  const minY = Math.min(...blobs.map(b => b[1] - b[3])), maxY = Math.max(...blobs.map(b => b[1] + b[3]));
  for (const [bx, by, bz, r] of blobs) {
    const core = new T.IcosahedronGeometry(r * 0.8, detail), cp = core.attributes.position, b0 = pos.length / 3;
    for (let i = 0; i < cp.count; i++) { n.fromBufferAttribute(cp, i).normalize(); pos.push(bx + cp.getX(i), by + cp.getY(i), bz + cp.getZ(i)); nor.push(n.x, n.y, n.z); col.push(0.4, 0.46, 0.4); uv.push(0, 0); idx.push(b0 + i); }
    for (let i = 0; i < perBlob; i++) {
      const y = 1 - 2 * (i + 0.5) / perBlob, a = i * 2.39996, s = Math.sqrt(1 - y * y); n.set(Math.cos(a) * s, y, Math.sin(a) * s);
      const c = [bx + n.x * r * (0.84 + 0.18 * rnd()), by + n.y * r * (0.84 + 0.18 * rnd()), bz + n.z * r * (0.84 + 0.18 * rnd())], k = leaf * (0.75 + 0.5 * rnd());
      q.setFromUnitVectors(new T.Vector3(0, 0, 1), n); e.set((rnd() - 0.5) * 1.5 - 0.35, (rnd() - 0.5) * 1.5, rnd() * 6.28); q.multiply(new T.Quaternion().setFromEuler(e));
      const base = pos.length / 3, br = (1 - tone) + tone * ((c[1] - minY) / (maxY - minY)) * 1.4 + (rnd() - 0.5) * 0.22;
      for (const [lx, ly, lz] of [[0, -0.5, 0], [0.3, -0.05, 0.09], [0, 0.6, -0.04], [-0.3, -0.05, 0.09], [0, 0, 0]]) { v.set(lx * k, ly * k, lz * k).applyQuaternion(q); pos.push(c[0] + v.x, c[1] + v.y, c[2] + v.z); nor.push(n.x, n.y, n.z); col.push(br * (1 + 0.12 * (rnd() - 0.5)), br, br * 0.9); uv.push(0, 0); }
      for (const [x, y2, z] of [[4, 0, 1], [4, 1, 2], [4, 2, 3], [4, 3, 0]]) idx.push(base + x, base + y2, base + z);
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
const leafMat = c => mats['leaf' + c] || (mats['leaf' + c] = new T.MeshStandardMaterial({ color: c, roughness: 0.7, vertexColors: true, side: T.DoubleSide }));

/** Merge every static mesh under `root` by material (world space). `skip(mesh)` keeps moving or interactive objects. */
function batch(root, skip = () => false) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), groups = new Map(), v = new T.Vector3(), NM = new T.Matrix3();
  root.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || skip(m)) return; const k = m.material.uuid + m.castShadow + m.receiveShadow + m.renderOrder; (groups.get(k) || groups.set(k, []).get(k)).push(m); });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const pos = [], nor = [], uv = [], col = [], idx = [];
    for (const m of list) { const M = inv.clone().multiply(m.matrixWorld), g = m.geometry, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, b = pos.length / 3; NM.getNormalMatrix(M); const flip = M.determinant() < 0;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); nor.push(v.x, v.y, v.z); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); if (m.material.vertexColors) col.push(c ? c.getX(i) : 1, c ? c.getY(i) : 1, c ? c.getZ(i) : 1); }
      const cnt = g.index ? g.index.count : p.count; for (let i = 0; i < cnt; i += 3) for (let e = 0; e < 3; e++) { const f = i + (flip ? 2 - e : e); idx.push(b + (g.index ? g.index.getX(f) : f)); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); if (col.length) g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const f = list[0], o = new T.Mesh(g, f.material); o.castShadow = f.castShadow; o.receiveShadow = f.receiveShadow; o.renderOrder = f.renderOrder; root.add(o);
    for (const m of list) { m.parent.remove(m); if (!m.geometry.userData.shared) m.geometry.dispose(); }
  }
  return root;
}
FV.Surf = { surface, maps: surfaceMaps, rbox, planeUV, roundUV, turned, foliage, leafMat, batch };
