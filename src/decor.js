/* FASHIONVERSE — furniture catalog for the Loft. Procedural placeholder builders; each returns a Group
 * sitting on y=0, centred on its footprint. Swap a builder for a glTF later without touching gameplay. */
import * as THREE from 'three';
const T = THREE;
const { surface, rbox, turned, foliage, leafMat, batch } = FV.Surf;
const shadow = o => { o.receiveShadow = true; return o; };
const M = (g, m, cast = true) => shadow(FV.Character.mesh(g, m, cast));
const at = (m, x, y, z, ry) => { m.position.set(x, y, z); if (ry) m.rotation.y = ry; return m; };
const dark = (c, k = 0.72) => '#' + new T.Color(c).multiplyScalar(k).getHexString();
const wood = (c, r = 0.55) => surface('grain', c, r, { clearcoat: 0.25, clearcoatRoughness: 0.45 }), cloth = (c, k = 'linen') => surface(k, c, 0.95), metal = c => FV.Character.plain(c, 0.28, { metalness: 0.85 }), lacquer = (c, r = 0.35) => FV.Character.plain(c, r);
const box = (w, h, d, m, r = 0.02, seg = 2) => M(rbox(w, h, d, r, seg), m);
const lathe = (p, m, s = 40, smooth = true) => M(turned(p, s, smooth), m);
const tube = (p, r, m, segs = 24, rad = 10) => M(FV.Character.vtube(p, typeof r === 'function' ? r : () => r, segs, rad), m);
/** Plump upholstered cushion with piping around its widest line. */
function cushion(w, h, d, m, o = {}) {
  const G = new T.Group(), puff = o.puff ?? 0.28;
  const grid = new T.BoxGeometry(1, 1, 1, 14, 4, 14), p = grid.attributes.position, uv = grid.attributes.uv, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { // superellipsoid-like pillow
    v.set(p.getX(i) * 2, p.getY(i) * 2, p.getZ(i) * 2); const n = Math.pow(Math.abs(v.x) ** 6 + Math.abs(v.y) ** 3 + Math.abs(v.z) ** 6, 1 / 4.4), k = 1 / Math.max(1, n), x = v.x * k, z = v.z * k, crown = (1 - x * x) * (1 - z * z);
    p.setXYZ(i, x * w / 2, v.y * k * h / 2 * (1 + puff * crown), z * d / 2); uv.setXY(i, x * w / 2, z * d / 2 + v.y * h / 2);
  }
  grid.deleteAttribute('normal'); const mg = weldUV(grid); G.add(M(mg, m));
  if (o.pipe !== false) { const pts = [], R = Math.min(w, d) * 0.14; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 5; i++) { const a = (a0 + i / 5) * Math.PI / 2; pts.push(new T.Vector3(sx * (w / 2 - R) + Math.cos(a) * R, 0, sz * (d / 2 - R) + Math.sin(a) * R)); } G.add(M(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 80, o.pt || 0.008, 6, true), o.pipe || m)); }
  return G;
}
/** Smooth normals across box seams while keeping per-face UVs. */
function weldUV(g) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, map = new Map(), key = i => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), a = map.get(k) || map.set(k, new T.Vector3()).get(k); a.add(new T.Vector3(n.getX(i), n.getY(i), n.getZ(i))); }
  for (let i = 0; i < p.count; i++) { const a = map.get(key(i)).clone().normalize(); n.setXYZ(i, a.x, a.y, a.z); } return g;
}
/** Four turned feet. */
const feet = (g, w, d, h, m, r = 0.024) => { for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(lathe([[0, 0], [r * 0.6, 0], [r * 0.7, h * 0.3], [r, h], [0, h]], m, 16), x * w, 0, z * d)); };
const WOOD = '#a8754a', BRASS = '#d9a94e', INK = '#34333b', CREAM = '#fff8ef';
const mirrorM = () => FV.Arch.mirrorGlass();

const F = (id, name, price, w, d, colors, build, floor) => ({ id, name, price, w, d, colors, build, floor: !!floor });
const FURNITURE = [
  F('bed', 'Cloud Bed', 0, 1.6, 2.1, ['#f2e6da', '#a8c3b0', '#e7b3a8', '#8e9fc4'], (g, c) => {
    const w = wood(WOOD), sheet = cloth(CREAM), quilt = cloth(c);
    g.add(at(box(1.58, 0.17, 2.06, w, 0.03), 0, 0.21, 0)); feet(g, 0.68, 0.92, 0.14, w, 0.045);
    g.add(at(cushion(1.5, 0.24, 1.98, sheet, { puff: 0.06, pipe: cloth(dark(CREAM, 0.88)) }), 0, 0.39, 0.0));
    const q = new T.PlaneGeometry(1.7, 1.46, 60, 44).rotateX(-Math.PI / 2), p = q.attributes.position, uv = q.attributes.uv; // draped quilt with channels
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const ex = Math.max(0, Math.abs(x) - 0.73), ez = Math.max(0, z - 0.68), s = Math.sign(x); uv.setXY(i, x, z); let y = 0.555 + 0.02 * (1 - (x / 0.85) ** 2) + 0.022 * Math.sqrt(Math.abs(Math.sin((x + 0.85) * 3.7 * Math.PI / 1.7 * 1.0))) + 0.014 * Math.sqrt(Math.abs(Math.sin((z + 0.73) * 4 * Math.PI / 1.46))); y -= ex * 1.7 + ez * 1.5 + 0.02 * ex * Math.sin(z * 14) * 10; x = s * (Math.min(Math.abs(x), 0.73) + Math.min(ex, 0.055) + 0.012 * Math.sin(z * 15) * Math.min(1, ex * 10)); z = Math.min(z, 0.68) + Math.min(ez, 0.05); p.setXYZ(i, x, y, z); }
    q.computeVertexNormals(); g.add(at(M(q, surface('linen', c, 0.92, { side: T.DoubleSide })), 0, 0, 0.3));
    g.add(at(tube([[-0.79, 0.57, 0], [0, 0.6, 0], [0.79, 0.57, 0]], 0.045, cloth(CREAM)), 0, 0.0, -0.42));
    for (const x of [-0.37, 0.37]) { const a = at(cushion(0.66, 0.17, 0.42, sheet, { puff: 0.7 }), x, 0.62, -0.72); a.rotation.x = 0.28; g.add(a); const b = at(cushion(0.42, 0.13, 0.34, quilt, { puff: 0.7 }), x * 0.72, 0.68, -0.5); b.rotation.x = 0.75; g.add(b); }
    for (let i = -2; i <= 2; i++) g.add(at(cushion(0.316, 0.12, 0.74, cloth(dark(c, 0.92), 'boucle'), { puff: 0.35, pipe: false }), i * 0.312, 0.72, -0.99)); g.children.slice(-5).forEach(o => { o.rotation.x = Math.PI / 2; });
    g.add(at(box(1.66, 0.94, 0.06, w, 0.028), 0, 0.62, -1.05));
  }),
  F('sofa', 'Velvet Sofa', 120, 2.0, 0.9, ['#2f6f73', '#d4506b', '#c9a876', '#5a3e6b'], (g, c) => {
    const m = surface('linen', c, 0.72, { sheen: 1, sheenRoughness: 0.4, sheenColor: new T.Color(c).lerp(new T.Color('#ffffff'), 0.5) }), p = cloth(dark(c));
    feet(g, 0.86, 0.33, 0.13, metal(BRASS)); g.add(at(box(1.92, 0.2, 0.82, m, 0.06, 3), 0, 0.22, 0));
    const b = at(cushion(1.86, 0.24, 0.6, m, { puff: 0.1, pipe: p }), 0, 0.56, -0.32); b.rotation.x = Math.PI / 2 - 0.12; g.add(b);
    for (const x of [-0.9, 0.9]) { g.add(at(cushion(0.2, 0.44, 0.86, m, { puff: 0.05, pipe: false }), x, 0.4, 0)); const r = M(new T.CapsuleGeometry(0.105, 0.62, 8, 22).rotateX(Math.PI / 2), m); g.add(at(r, x, 0.6, 0)); g.add(at(M(new T.TorusGeometry(0.07, 0.007, 8, 28), p), x, 0.6, 0.385)); }
    for (const x of [-0.4, 0.4]) { g.add(at(cushion(0.78, 0.18, 0.66, m, { pipe: p }), x, 0.42, 0.07)); const k = at(cushion(0.74, 0.17, 0.42, m, { puff: 0.45, pipe: p }), x, 0.7, -0.2); k.rotation.x = Math.PI / 2 - 0.22; g.add(k); }
    const t = at(cushion(0.36, 0.13, 0.36, cloth(CREAM, 'boucle'), { puff: 0.7 }), -0.6, 0.66, 0.02); t.rotation.set(1.15, 0.2, 0.25); g.add(t);
  }),
  F('armchair', 'Shell Armchair', 70, 0.9, 0.9, ['#e7b3a8', '#f2e6da', '#2f6f73', '#c9a876'], (g, c) => {
    const m = cloth(c, 'boucle'), n = 9; // scalloped shell back
    for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 3.5, hi = 0.46 - 0.2 * Math.abs(a / 1.75) ** 2, k = M(new T.CapsuleGeometry(0.085, hi, 8, 18), m); k.position.set(Math.sin(a) * 0.355, 0.38 + hi / 2, -Math.cos(a) * 0.34 + 0.03); k.rotation.set(-Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.2); g.add(k); }
    g.add(at(lathe([[0, 0.24], [0.3, 0.24], [0.37, 0.28], [0.39, 0.36], [0.36, 0.44], [0, 0.47]], m, 44), 0, 0, 0.02)); g.add(at(lathe([[0, 0.42], [0.27, 0.42], [0.32, 0.47], [0.3, 0.535], [0.18, 0.565], [0, 0.57]], cloth(dark(c, 0.94), 'boucle'), 44), 0, 0, 0.06));
    feet(g, 0.21, 0.21, 0.25, wood(WOOD), 0.028);
  }),
  F('coffee_table', 'Marble Coffee Table', 60, 1.1, 0.6, ['#f3ede6', '#1d1a1f', '#c9a876'], (g, c) => {
    const t = M(rbox(1.1, 0.05, 0.6, 0.024, 4), surface('marble', c, 0.16, { clearcoat: 0.8, clearcoatRoughness: 0.1 })); g.add(at(t, 0, 0.4, 0));
    const b = metal(BRASS); for (const x of [-0.4, 0.4]) g.add(tube([[x, 0.38, -0.22], [x, 0.05, -0.24], [x, 0.014, -0.2], [x, 0.014, 0.2], [x, 0.05, 0.24], [x, 0.38, 0.22]], 0.013, b, 40)); g.add(tube([[-0.4, 0.09, 0], [0.4, 0.09, 0]], 0.011, b, 4));
    g.add(at(box(0.26, 0.03, 0.19, lacquer('#d4506b', 0.6), 0.008), -0.28, 0.44, 0.04, 0.2), at(box(0.22, 0.028, 0.16, lacquer('#2f6f73', 0.6), 0.008), -0.27, 0.469, 0.04, -0.1));
    g.add(at(lathe([[0, 0], [0.05, 0], [0.075, 0.05], [0.05, 0.12], [0.028, 0.15], [0.036, 0.17]], surface('stone', '#e7b3a8', 0.5), 32), 0.3, 0.425, -0.05)); g.add(at(FV.Arch.flowers([[0, 0.22, 0], [0.05, 0.2, 0.03], [-0.05, 0.21, 0.01], [0.01, 0.2, -0.05], [0.02, 0.26, 0.02]], 0.036, '#ef9fae'), 0.3, 0.425, -0.05));
  }),
  F('rug_round', 'Round Rug', 0, 2.4, 2.4, ['#e7b3a8', '#d8c3a5', '#2f6f73', '#c5d86d'], (g, c) => {
    const m = cloth(c, 'boucle'), d = cloth(dark(c, 0.82), 'boucle'); const slab = (r, h, mm) => { const o = M(new T.CylinderGeometry(r, r + 0.008, h, 72), mm, false), p = o.geometry.attributes.position, u = o.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getZ(i)); return at(o, 0, h / 2, 0); };
    g.add(slab(1.16, 0.02, m)); for (const [r, t] of [[1.17, 0.022], [0.86, 0.017], [0.5, 0.017]]) { const q = M(new T.TorusGeometry(r, t, 8, 90), d, false); q.rotation.x = Math.PI / 2; q.scale.z = 0.7; g.add(at(q, 0, 0.017, 0)); }
  }, true),
  F('rug_rect', 'Striped Rug', 45, 2.6, 1.8, ['#f2e6da', '#9b2d3c', '#3d5a80'], (g, c) => {
    const m = cloth(c, 'boucle'), d = cloth(dark(c), 'boucle'); g.add(at(M(rbox(2.44, 0.022, 1.78, 0.01, 2), m, false), 0, 0.011, 0)); for (let i = -2; i <= 2; i++) g.add(at(M(rbox(0.16, 0.012, 1.76, 0.005, 1), d, false), i * 0.46, 0.022, 0));
    for (const s of [-1, 1]) for (let i = 0; i < 44; i++) { const f = M(new T.CapsuleGeometry(0.008, 0.055, 3, 6).rotateZ(Math.PI / 2), cloth(CREAM), false); g.add(at(f, s * 1.255, 0.009, (i / 43 - 0.5) * 1.72, 0.25 * Math.sin(i * 5))); }
  }, true),
  F('plant', 'Fiddle Plant', 0, 0.5, 0.5, ['#d8c9bb', '#1d1a1f', '#d4506b'], (g, c) => {
    g.add(lathe([[0, 0], [0.13, 0], [0.17, 0.04], [0.215, 0.2], [0.205, 0.33], [0.215, 0.36], [0.215, 0.385], [0.19, 0.39], [0.18, 0.35]], surface('stone', c, 0.55), 44)); g.add(at(M(new T.CylinderGeometry(0.185, 0.185, 0.02, 28), lacquer('#5d4234', 1), false), 0, 0.345, 0));
    const bk = surface('bark', '#8d6a50', 0.95); g.add(tube([[0, 0.34, 0], [0.02, 0.7, 0.01], [-0.02, 1.05, 0], [0.01, 1.42, 0.01]], t => 0.021 - 0.009 * t, bk, 20, 8));
    const pos = [], nor = [], col = [], uv = [], idx = [], q = new T.Quaternion(), v = new T.Vector3(), n = 26; // big wavy leaves
    for (let l = 0; l < n; l++) { const f = l / n, a = l * 2.4, y = 0.72 + f * 0.78, L = 0.27 * (1 - 0.35 * f), tilt = 0.15 + 1.0 * f, b0 = pos.length / 3; q.setFromEuler(new T.Euler(-tilt, a, 0, 'YXZ'));
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) { const t = i / 8, s = j / 2 - 1, w = 0.095 * (1 - 0.25 * f) * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.05)) ** 0.7 * (0.7 + 0.5 * t); v.set(s * w, 0.03 * Math.abs(s) + 0.012 * Math.sin(t * 16) * Math.abs(s) - 0.12 * t * t, 0.03 + t * L).applyQuaternion(q); pos.push(v.x, y + v.y, v.z); nor.push(0, 1, 0); const k = (0.78 + 0.3 * f) * (j === 2 ? 1.2 : 1); col.push(k, k, k * 0.9); uv.push(0, 0); }
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const p = b0 + i * 5 + j; idx.push(p, p + 5, p + 1, p + 1, p + 5, p + 6); } }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); lg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); lg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); lg.setIndex(idx); lg.computeVertexNormals(); g.add(M(lg, leafMat('#6f9e6a')));
  }),
  F('lamp', 'Arc Floor Lamp', 0, 0.4, 0.4, ['#d6b25e', '#1d1a1f', '#f4f1ea'], (g, c) => {
    const m = metal(c); g.add(lathe([[0, 0], [0.17, 0], [0.175, 0.015], [0.16, 0.035], [0.03, 0.05], [0.014, 0.09], [0.012, 0.12]], m, 44)); g.add(tube([[0, 0.05, 0], [0, 0.8, 0], [0, 1.56, 0]], 0.0115, m, 8)); g.add(at(M(new T.SphereGeometry(0.02, 14, 10), m), 0, 0.85, 0));
    const pl = new T.CylinderGeometry(0.115, 0.2, 0.25, 72, 1, true), p = pl.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (i % 2 ? 0.022 : -0.022); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } pl.computeVertexNormals();
    g.add(at(M(pl, FV.Character.plain('#fff0d6', 0.8, { side: T.DoubleSide, emissive: new T.Color('#ffd291'), emissiveIntensity: 0.6 })), 0, 1.62, 0)); for (const [r, y] of [[0.117, 1.745], [0.202, 1.495]]) { const t = M(new T.TorusGeometry(r, 0.006, 8, 48), m); t.rotation.x = Math.PI / 2; g.add(at(t, 0, y, 0)); }
    g.add(at(M(new T.SphereGeometry(0.05, 16, 12), FV.Character.plain('#fff4d6', 0.2, { emissive: new T.Color('#ffe2a8'), emissiveIntensity: 1.6 }), false), 0, 1.58, 0));
  }),
  F('mirror', 'Standing Mirror', 50, 0.8, 0.3, ['#d6b25e', '#1d1a1f', '#f4f1ea'], (g, c) => {
    const m = metal(c), k = new T.Group(); at(k, 0, 0.06, 0); k.rotation.x = -0.07; g.add(k); const out = FV.Arch.archShape(0.72, 1.78, true), hole = FV.Arch.archShape(0.61, 1.725, true, 0); const pts = hole.getPoints(24).map(p => new T.Vector2(p.x, p.y + 0.0)); pts.forEach(p => { if (p.y < 0.01) p.y = 0.055; }); out.holes.push(new T.Path(pts.reverse()));
    k.add(at(M(new T.ExtrudeGeometry(out, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 28 }), m), 0, 0, -0.02)); k.add(at(M(FV.Arch.unitUV(new T.ShapeGeometry(FV.Arch.archShape(0.64, 1.74, true), 28), 0.64, 1.74), mirrorM(), false), 0, 0, 0.0), at(box(0.62, 1.4, 0.02, wood(WOOD), 0.008), 0, 0.72, -0.03));
    for (const x of [-0.3, 0.3]) g.add(tube([[x, 0.07, 0.13], [x, 0.03, 0.1], [x, 0.06, 0], [x, 0.03, -0.1], [x, 0.015, -0.14]], 0.016, m, 16)); g.add(tube([[-0.3, 0.05, 0], [0.3, 0.05, 0]], 0.014, m, 4));
  }),
  F('rack', 'Clothing Rack', 80, 1.4, 0.5, ['#1d1a1f', '#d6b25e', '#f4f1ea'], (g, c) => {
    const m = metal(c); g.add(tube([[-0.66, 0.03, 0], [-0.66, 1.42, 0], [-0.6, 1.5, 0], [0.6, 1.5, 0], [0.66, 1.42, 0], [0.66, 0.03, 0]], 0.0145, m, 70)); for (const x of [-0.66, 0.66]) { g.add(tube([[x, 0.02, -0.23], [x, 0.035, 0], [x, 0.02, 0.23]], 0.015, m, 10)); for (const z of [-0.23, 0.23]) g.add(at(M(new T.SphereGeometry(0.02, 12, 8), m), x, 0.02, z)); } g.add(at(box(1.3, 0.025, 0.3, wood(WOOD), 0.01), 0, 0.14, 0));
    ['#d4506b', '#f2e6da', '#2f6f73', '#c9a876', '#8e9fc4', '#9b2d3c'].forEach((cc, i) => { const x = -0.47 + i * 0.19, l = 0.62 + 0.13 * (i % 3), G = lathe([[0.02, 0], [0.09, -0.03], [0.12, -0.09], [0.1, -0.24], [0.13, -l * 0.7], [0.17, -l], [0.164, -l]], surface('linen', cc, 0.88, { side: T.DoubleSide }), 36), p = G.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const t = -p.getY(k) / l, a = Math.atan2(p.getX(k), p.getZ(k)), f = 1 + 0.1 * t * Math.sin(a * 7 + i); p.setX(k, p.getX(k) * f * 0.36); p.setZ(k, p.getZ(k) * f * 1.15); } G.geometry.computeVertexNormals(); g.add(at(G, x, 1.41, 0), tube([[x, 1.405, 0], [x, 1.45, 0], [x, 1.49, 0.02], [x, 1.522, 0], [x, 1.505, -0.018]], 0.0035, metal(BRASS), 14, 6)); });
    g.add(at(box(0.26, 0.14, 0.2, surface('grain', '#e7b3a8', 0.7), 0.012), -0.42, 0.225, 0), at(box(0.3, 0.1, 0.22, surface('grain', '#fff8ef', 0.7), 0.012), 0.35, 0.205, 0));
  }),
  F('dresser', 'Oak Dresser', 75, 1.2, 0.5, ['#9a6b47', '#f2e6da', '#2f6f73'], (g, c) => {
    const m = wood(c), b = metal(BRASS); feet(g, 0.5, 0.18, 0.13, m, 0.032); g.add(at(box(1.16, 0.72, 0.46, m, 0.02), 0, 0.48, 0), at(box(1.22, 0.035, 0.5, m, 0.014, 3), 0, 0.855, 0));
    for (const x of [-0.285, 0.285]) for (const y of [0.24, 0.475, 0.71]) { g.add(at(box(0.53, 0.205, 0.03, m, 0.012, 3), x, y, 0.232)); g.add(at(lathe([[0, 0], [0.01, 0], [0.008, 0.014], [0.02, 0.022], [0.018, 0.032], [0, 0.036]], b, 20), x, y, 0.246)); g.children.at(-1).rotation.x = Math.PI / 2; }
    g.add(at(lathe([[0, 0], [0.05, 0], [0.07, 0.07], [0.045, 0.15], [0.03, 0.2], [0.04, 0.22]], surface('stone', '#e7b3a8', 0.5), 32), 0.42, 0.872, 0), at(M(foliage([[0, 0.3, 0, 0.09], [0.05, 0.38, 0, 0.07]], 40, 0.09), leafMat('#86ab74')), 0.42, 0.872, 0), at(box(0.2, 0.05, 0.15, wood('#e8c7a0'), 0.01), -0.36, 0.898, 0.02, 0.2));
  }),
  F('vanity', 'Vanity Table', 95, 1.0, 0.5, ['#f2e6da', '#e7b3a8', '#1d1a1f'], (g, c) => {
    const m = wood(c, 0.4), b = metal(BRASS); g.add(at(box(1.0, 0.13, 0.46, m, 0.02, 3), 0, 0.68, 0), at(box(1.03, 0.028, 0.49, surface('marble', CREAM, 0.2), 0.012, 3), 0, 0.76, 0)); for (const x of [-0.44, 0.44]) for (const z of [-0.18, 0.18]) g.add(at(lathe([[0, 0], [0.012, 0], [0.018, 0.04], [0.014, 0.08], [0.026, 0.5], [0.03, 0.62], [0, 0.62]], m, 18), x, 0, z));
    for (const x of [-0.24, 0.24]) { g.add(at(box(0.44, 0.09, 0.02, m, 0.009, 2), x, 0.68, 0.232), at(M(new T.SphereGeometry(0.014, 14, 10), b), x, 0.68, 0.252)); }
    const mr = M(new T.CircleGeometry(0.31, 56), mirrorM(), false); g.add(at(mr, 0, 1.2, -0.185), at(M(new T.CylinderGeometry(0.33, 0.33, 0.025, 56).rotateX(Math.PI / 2), m), 0, 1.2, -0.205), at(M(new T.TorusGeometry(0.325, 0.02, 12, 64), b), 0, 1.2, -0.19), at(box(0.12, 0.13, 0.04, b, 0.012), 0, 0.83, -0.2));
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI * 1.3 - Math.PI * 0.15; g.add(at(M(new T.SphereGeometry(0.02, 12, 9), FV.Character.plain('#fff3d6', 0.3, { emissive: new T.Color('#ffe0a0'), emissiveIntensity: 1.1 }), false), Math.cos(a) * 0.325, 1.2 + Math.sin(a) * 0.325, -0.165)); }
    [['#d4506b', -0.36, 0.09, 0.02], ['#2f6f73', -0.29, 0.06, 0.026], ['#e8b04e', 0.32, 0.08, 0.022]].forEach(([k, x, h, r]) => g.add(at(lathe([[0, 0], [r, 0], [r, h * 0.7], [r * 0.4, h * 0.85], [r * 0.45, h], [0, h]], lacquer(k, 0.2), 20), x, 0.774, 0.02)));
  }),
  F('bookshelf', 'Bookshelf', 65, 1.0, 0.35, ['#9a6b47', '#f4f1ea', '#1d1a1f'], (g, c) => {
    const m = wood(c), cols = ['#d4506b', '#2f6f73', '#e8b04e', '#5d7ba6', '#e7b3a8', '#7e4a5e', '#fff1dc']; for (const x of [-0.48, 0.48]) g.add(at(box(0.035, 1.8, 0.34, m, 0.012), x, 0.91, 0)); g.add(at(box(0.96, 1.76, 0.015, m, 0.005, 1), 0, 0.91, -0.158), at(box(1.05, 0.05, 0.38, m, 0.02, 3), 0, 1.82, 0)); for (let i = 0; i < 4; i++) g.add(at(box(0.95, 0.03, 0.32, m, 0.01), 0, 0.09 + i * 0.44, 0)); g.add(at(box(0.98, 0.08, 0.3, m, 0.015), 0, 0.04, 0.01));
    for (let s = 0; s < 4; s++) { let x = -0.42, i = 0; const end = s % 2 ? 0.2 : 0.43; while (x < end - 0.05) { const w = 0.034 + ((i * 7 + s * 3) % 4) * 0.009, h = 0.25 + ((i * 5 + s * 2) % 5) * 0.022, k = cols[(i * 3 + s * 2) % 7], b = at(box(w - 0.003, h, 0.21, lacquer(k, 0.7), 0.007, 1), x + w / 2, 0.105 + s * 0.44 + h / 2, 0.02); if ((i + s) % 7 === 6) { b.rotation.z = -0.16; x += 0.03; } g.add(b); if (i % 3 === 0) g.add(at(box(w - 0.001, 0.012, 0.212, metal(BRASS), 0.004, 1), x + w / 2, 0.105 + s * 0.44 + h * 0.78, 0.021)); x += w; i++; } }
    g.add(at(lathe([[0, 0], [0.05, 0], [0.075, 0.07], [0.04, 0.16], [0.025, 0.21], [0.035, 0.23]], surface('stone', '#e7b3a8', 0.5), 32), 0.33, 0.545, 0.02), at(lathe([[0, 0], [0.05, 0], [0.065, 0.06], [0.06, 0.09]], surface('stone', CREAM, 0.6), 28), 0.33, 1.425, 0.02), at(M(foliage([[0, 0.16, 0, 0.09], [0.04, 0.22, 0.02, 0.06]], 40, 0.08), leafMat('#86ab74')), 0.33, 1.425, 0.02));
  }),
  F('pouf', 'Knit Pouf', 30, 0.6, 0.6, ['#f2e6da', '#d4506b', '#c5d86d', '#8e9fc4'], (g, c) => {
    const s = new T.SphereGeometry(0.3, 96, 40), p = s.attributes.position; // chunky braided rows
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), v = y / 0.3, k = 1 + 0.045 * Math.sqrt(Math.abs(Math.sin(a * 11))) * (1 - v ** 6) + 0.02 * Math.sin(a * 22 + Math.sign(Math.sin(a * 11)) * v * 26) * (1 - v ** 6); p.setXYZ(i, x * k, Math.sign(y) * Math.abs(v) ** 0.8 * 0.19, z * k); }
    s.computeVertexNormals(); g.add(at(M(s, cloth(c, 'boucle')), 0, 0.195, 0), at(M(new T.SphereGeometry(0.03, 16, 10), cloth(dark(c, 0.85))), 0, 0.385, 0)); g.children[1].scale.y = 0.5;
  }),
  F('easel', 'Art Easel', 55, 0.8, 0.6, ['#d4506b', '#2f6f73', '#d6b25e'], (g, c) => {
    const w = wood(WOOD, 0.7), bar = (a, b, r = 0.017) => g.add(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, w, 6, 8)); bar([-0.34, 0, 0.12], [-0.07, 1.62, -0.04]); bar([0.34, 0, 0.12], [0.07, 1.62, -0.04]); bar([0, 0.02, -0.28], [0, 1.55, -0.06]); bar([-0.27, 0.42, 0.09], [0.27, 0.42, 0.09], 0.013);
    g.add(at(box(0.74, 0.035, 0.09, w, 0.012), 0, 0.75, 0.09)); const k = new T.Group(); at(k, 0, 1.07, 0.055); k.rotation.x = -0.1; g.add(k); k.add(box(0.72, 0.58, 0.032, cloth(CREAM), 0.008));
    const blob = (x, y, r, s, m, z) => { const b = M(new T.SphereGeometry(r, 28, 12), m); b.scale.set(1, s, 0.06); k.add(at(b, x, y, z)); }; blob(-0.12, 0.05, 0.16, 1, cloth(c), 0.018); blob(0.13, -0.08, 0.12, 0.8, lacquer('#34333b', 0.8), 0.02); blob(0.12, 0.13, 0.07, 1, lacquer('#e8b04e', 0.7), 0.02); blob(-0.2, -0.15, 0.09, 0.5, lacquer('#e7b3a8', 0.8), 0.019);
    ['#d4506b', '#2f6f73', '#e8b04e'].forEach((q, i) => g.add(at(M(new T.CylinderGeometry(0.018, 0.018, 0.04, 16), lacquer(q, 0.4)), 0.16 + i * 0.05, 0.787, 0.1)));
  })
];
const byId = Object.fromEntries(FURNITURE.map(f => [f.id, f]));
const WALLS = ['#f3e7dc', '#e9d6cf', '#dfe8e1', '#e2e4ef', '#f6efd9', '#2f3b45'];
const FLOORS = ['#c9a27e', '#a7835f', '#e7dccd', '#6e5444', '#b9b2a8'];

function build(item) {
  const def = byId[item.id], g = new T.Group();
  def.build(g, item.color || def.colors[0]); batch(g);
  g.userData.uid = item.uid;
  g.traverse(o => { if (o.isMesh) o.userData.uid = item.uid; });
  return g;
}

FV.Decor = { FURNITURE, byId: id => byId[id], WALLS, FLOORS, build };
