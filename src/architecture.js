/* FASHIONVERSE — architecture kit: rounded, tactile building parts and street furniture (original, procedural).
 * Every part returns a Group standing on y=0 whose front faces +z. Static parts are merged later by Surf.batch. */
import * as THREE from 'three';
const T = THREE;
const P = (c, r = 0.8, x) => FV.Character.plain(c, r, x);
const M = (g, m, cast = true) => { const o = FV.Character.mesh(g, m, cast); o.receiveShadow = true; return o; };
const S = (k, c, r, x) => FV.Surf.surface(k, c, r, x);
const at = (o, x, y, z, ry) => { o.position.set(x, y, z); if (ry) o.rotation.y = ry; return o; };
const box = (w, h, d, m, r = 0.02, seg = 1, cast = true) => M(FV.Surf.rbox(w, h, d, r, seg), m, cast);
/** Thin detail part: plain box, no shadow (glazing bars, slats, dentils). */
const slab = (w, h, d, m) => M(new T.BoxGeometry(w, h, d), m, false);
const tube = (pts, r, m, segs = 24, rad = 8) => M(FV.Character.vtube(pts, typeof r === 'function' ? r : () => r, segs, rad), m);
const group = (...c) => { const g = new T.Group(); g.add(...c); return g; };

const PAL = { stone: '#f1e4d6', trim: '#fff8ef', rose: '#d4506b', teal: '#2f6f73', ivory: '#fbf2e6', brass: '#d9a94e', iron: '#34333b', wood: '#a8754a', leaf: '#86ab74', roof: '#b9606a' };
const iron = () => P(PAL.iron, 0.42, { metalness: 0.55 }), brass = () => P(PAL.brass, 0.28, { metalness: 0.9 });

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Painted name board in a rounded brass-edged frame. */
function sign(text, w, h, bg = '#1d1a1f', fg = '#fbf2e6', px = 0.6) {
  const map = canvasTex(1024, Math.round(1024 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = fg; g.globalAlpha = 0.45; g.lineWidth = H * 0.018; g.strokeRect(H * 0.09, H * 0.09, W - H * 0.18, H * 0.82); g.globalAlpha = 1; g.fillStyle = fg; g.font = `italic ${Math.round(H * px)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + H * 0.03); });
  const f = box(w + 0.12, h + 0.12, 0.08, brass(), 0.03, 2), p = M(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: 0.55 }), false); p.position.z = 0.043; const q = p.clone(); q.position.z = -0.043; q.rotation.y = Math.PI;
  return group(f, p, q);
}

let glow = null;
/** Lit-room texture behind window glass: warm gradient, curtains and a hint of a sill plant. */
function roomGlow() {
  if (glow) return glow;
  const map = canvasTex(128, 192, (g, W, H) => {
    const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#ffe9bf'); l.addColorStop(0.55, '#f3c794'); l.addColorStop(1, '#c98f6d'); g.fillStyle = l; g.fillRect(0, 0, W, H);
    const r = g.createRadialGradient(W * 0.5, H * 0.24, 4, W * 0.5, H * 0.24, W * 0.62); r.addColorStop(0, 'rgba(255,255,240,.95)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H);
    for (const s of [0, 1]) for (let i = 0; i < 5; i++) { const x = s ? W - i * 8 : i * 8; g.fillStyle = i % 2 ? 'rgba(255,250,240,.85)' : 'rgba(240,215,200,.9)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (s ? -9 : 9), 0); g.lineTo(x + (s ? 6 - i * 2 : i * 2 - 6), H); g.lineTo(x + (s ? 14 : -14), H); g.fill(); }
  });
  return (glow = new T.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.42, roughness: 0.16, envMapIntensity: 1.5 }));
}
/** Arched or square outline shape, base at y=0. */
function archShape(w, h, arched, inset = 0) {
  const s = new T.Shape(), a = w / 2 - inset, top = h - inset;
  s.moveTo(-a, inset); s.lineTo(a, inset); if (arched) { s.lineTo(a, h - w / 2); s.absarc(0, h - w / 2, a, 0, Math.PI, false); } else { s.lineTo(a, top); s.lineTo(-a, top); } s.lineTo(-a, inset); return s;
}
function unitUV(g, w, h) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h); return g; }
/** Window: moulded surround, lit glass, glazing bars, sill, optional shutters and flower box. */
function windowUnit(w, h, o = {}) {
  const g = new T.Group(), trim = o.trimMat || S('stone', o.trim || PAL.trim, 0.8), bar = P(o.bar || '#fffaf2', 0.55), arched = !!o.arched;
  const fr = archShape(w + 0.24, h + 0.12, arched); fr.holes.push(new T.Path(archShape(w, h, arched).getPoints(14).reverse()));
  g.add(M(new T.ExtrudeGeometry(fr, { depth: 0.09, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 1, curveSegments: 9 }), trim));
  const gl = M(unitUV(new T.ShapeGeometry(archShape(w, h, arched), 12), w, h), roomGlow(), false); gl.position.z = 0.012; g.add(gl);
  g.add(at(slab(0.045, h - 0.02, 0.04, bar), 0, h / 2, 0.035));
  for (let i = 1; i < (o.rows || 3); i++) g.add(at(slab(w, 0.036, 0.034, bar), 0, (arched ? h - w / 2 : h) * i / ((o.rows || 3) - (arched ? 1 : 0)), 0.033));
  for (const s of [-1, 1]) g.add(at(slab(0.05, arched ? h - w / 2 : h, 0.045, bar), s * (w / 2 - 0.02), (arched ? h - w / 2 : h) / 2, 0.035));
  g.add(at(box(w + 0.42, 0.1, 0.22, trim, 0.03), 0, -0.05, 0.09));
  if (arched) g.add(at(box(0.15, 0.26, 0.17, trim, 0.03), 0, h + 0.05, 0.06)); // keystone
  if (o.shutters) for (const s of [-1, 1]) {
    const sw = w * 0.44, sh = arched ? h - w / 2 : h, m = S('grain', o.shutters, 0.7), k = at(group(at(box(sw, sh, 0.05, m, 0.015), 0, sh / 2, 0)), s * (w / 2 + sw / 2 + 0.15), 0, 0.06); k.rotation.y = -s * 0.12;
    for (let i = 0, n = Math.round(sh / 0.13); i < n; i++) { const l = at(slab(sw - 0.1, 0.075, 0.03, m), 0, 0.09 + i * (sh - 0.12) / n, 0.035); l.rotation.x = 0.45; k.add(l); } g.add(k);
  }
  if (o.flowers) {
    g.add(at(box(w + 0.1, 0.2, 0.24, S('grain', o.boxColor || PAL.teal, 0.7), 0.04), 0, 0.06, 0.24));
    const n = Math.max(3, Math.round(w / 0.24)), b = Array.from({ length: n }, (_, i) => [(i / (n - 1) - 0.5) * w * 0.92, 0.22 + (i % 2) * 0.05, 0.26, 0.15]);
    g.add(M(FV.Surf.foliage(b, 26, 0.12, 0.3, 1), FV.Surf.leafMat(PAL.leaf)), flowers(b.flatMap(([x, y, z], i) => [[x - 0.05, y + 0.12, z + 0.06], [x + 0.06, y + 0.03, z + 0.13], [x + 0.02, y + 0.13, z - 0.02 + (i % 2) * 0.05]]), 0.05, o.flowers));
  }
  return g;
}
/** Cluster of small rounded blossoms, one mesh. */
function flowers(pts, r, color) {
  const g = new T.Group(), m = P(color, 0.75), c = P('#fbe3a4', 0.7);
  for (const [x, y, z] of pts) { const b = M(new T.IcosahedronGeometry(r, 1), m, false); b.scale.set(1, 0.72, 1); at(b, x, y, z); const d = M(new T.IcosahedronGeometry(r * 0.45, 0), c, false); at(d, x, y + r * 0.35, z + r * 0.62); g.add(b, d); }
  return g;
}
/** Panelled door in an arched or square surround. */
function door(w, h, color, o = {}) {
  const g = new T.Group(), trim = S('stone', PAL.trim, 0.8), m = S('grain', color, 0.5, { clearcoat: 0.35, clearcoatRoughness: 0.35 }), leaves = o.double ? 2 : 1, lw = w / leaves;
  const H = h + (o.fan ? w / 2 : 0), fr = archShape(w + 0.34, H + 0.17, o.fan); fr.holes.push(new T.Path(archShape(w, H, o.fan).getPoints(16).reverse()));
  g.add(M(new T.ExtrudeGeometry(fr, { depth: 0.14, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 16 }), trim));
  if (o.fan) {
    const f = M(unitUV(new T.ShapeGeometry(archShape(w, H, true), 16), w, H), roomGlow(), false); f.position.z = 0.01; g.add(f);
    for (const a of [0.5, 0.25, 0.75]) { const b = box(0.035, w / 2, 0.035, P('#fffaf2', 0.55), 0.01), q = a * Math.PI; at(b, Math.cos(q) * w / 4, h + Math.sin(q) * w / 4, 0.04); b.rotation.z = q - Math.PI / 2; g.add(b); }
    g.add(at(box(w, 0.07, 0.08, P('#fffaf2', 0.55), 0.015), 0, h, 0.05), at(box(0.2, 0.32, 0.24, trim, 0.04, 2), 0, H + 0.1, 0.08));
  }
  for (let i = 0; i < leaves; i++) {
    const x = (i - (leaves - 1) / 2) * lw, L = group(at(box(lw - 0.015, h - 0.03, 0.06, m, 0.015), 0, h / 2, 0.03));
    const rows = o.glazed ? [[h * 0.17, h * 0.22, 0], [h * 0.62, h * 0.55, 1]] : [[h * 0.14, h * 0.18, 0], [h * 0.4, h * 0.26, 0], [h * 0.76, h * 0.38, 0]];
    for (const [y, ph, glass] of rows) { const pw = lw - 0.26;
      if (glass) { const q = M(unitUV(new T.PlaneGeometry(pw, ph).translate(0, ph / 2, 0), pw, ph), roomGlow(), false); L.add(at(q, 0, y - ph / 2, 0.064)); } else L.add(at(box(pw - 0.05, ph - 0.05, 0.035, m, 0.017, 2), 0, y, 0.062));
      for (const s of [-1, 1]) L.add(at(box(0.03, ph + 0.03, 0.03, m, 0.012), s * pw / 2, y, 0.068), at(box(pw + 0.03, 0.03, 0.03, m, 0.012), 0, y + s * ph / 2, 0.068)); }
    const hx = o.double ? (i ? -1 : 1) * (lw / 2 - 0.075) : lw / 2 - 0.085;
    if (o.double) L.add(tube([[hx, h * 0.38, 0.07], [hx, h * 0.39, 0.12], [hx, h * 0.5, 0.125], [hx, h * 0.51, 0.07]], 0.013, brass())); else { L.add(at(M(new T.SphereGeometry(0.042, 18, 14), brass()), hx, h * 0.46, 0.12)); const r = M(new T.CylinderGeometry(0.045, 0.05, 0.02, 20), brass()); r.rotation.x = Math.PI / 2; L.add(at(r, hx, h * 0.46, 0.066)); }
    g.add(at(L, x, 0, 0));
  }
  if (!o.noStep) g.add(at(box(w + 0.7, 0.08, 0.5, trim, 0.03, 2), 0, 0.02, 0.3));
  return g;
}
/** Fluted column with base and capital. */
function column(h, r, m) {
  const p = [[0, 0], [r * 1.5, 0], [r * 1.5, r * 0.5], [r * 1.25, r * 0.6], [r * 1.3, r * 0.85], [r, r * 1.05], [r * 0.96, h * 0.5], [r * 0.86, h - r * 1.5], [r * 1.02, h - r * 1.35], [r * 0.95, h - r * 1.15], [r * 1.35, h - r * 0.55], [r * 1.45, h - r * 0.5], [r * 1.45, h], [0, h]];
  const g = FV.Surf.turned(p, 40, false), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const y = q.getY(i); if (y > r * 1.04 && y < h - r * 1.45) { const a = Math.atan2(q.getX(i), q.getZ(i)), k = 1 - 0.05 * Math.pow(Math.abs(Math.sin(a * 10)), 0.6); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } }
  g.computeVertexNormals(); return M(g, m);
}
/** Horizontal moulding with a stepped profile, centred, projecting +z. */
function cornice(w, h, d, m, dentils) {
  const g = group(at(box(w, h * 0.34, d * 0.5, m, 0.02, 2), 0, h * 0.17, d * 0.25), at(box(w + d * 0.5, h * 0.3, d * 0.8, m, 0.03, 2), 0, h * 0.47, d * 0.4), at(box(w + d, h * 0.34, d * 1.1, m, 0.04, 2), 0, h * 0.8, d * 0.55));
  if (dentils) for (let i = 0, n = Math.round(w / 0.32); i < n; i++) g.add(at(slab(0.13, h * 0.3, d * 0.3, m), (i + 0.5) / n * w - w / 2, h * 0.14, d * 0.6));
  return g;
}
/** Curved striped awning with a scalloped valance. */
function awning(w, depth, drop, colors, n) {
  const g = new T.Group(), sw = w / n;
  for (let i = 0; i < n; i++) {
    const pos = [], uv = [], idx = [], A = 8, B = 9, x0 = -w / 2 + i * sw;
    for (let a = 0; a <= A; a++) for (let b = 0; b <= B; b++) { const t = b / 7, u = a / A, x = x0 + u * sw; let y, z; if (b <= 7) { y = -drop * (0.55 * t + 0.45 * t * t); z = depth * (t * 1.25 - 0.25 * t * t); } else { const e = (b - 7) / 2; y = -drop - e * (0.13 + 0.13 * Math.sin(u * Math.PI)); z = depth + 0.012 * e; } y += 0.012 * Math.sin(u * Math.PI); pos.push(x, y, z); uv.push(x, t * 1.6); }
    for (let a = 0; a < A; a++) for (let b = 0; b < B; b++) { const k = a * (B + 1) + b; idx.push(k, k + 1, k + B + 1, k + 1, k + B + 2, k + B + 1); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals();
    g.add(M(q, S('linen', colors[i % colors.length], 0.9, { side: T.DoubleSide })));
  }
  for (const s of [-1, 1]) g.add(tube([[s * (w / 2 - 0.03), -drop - 0.02, 0.02], [s * (w / 2 - 0.03), -drop - 0.02, depth - 0.02]], 0.014, iron(), 4));
  return g;
}
/** Mansard roof with rounded tile courses. */
function roof(w, d, h, color, inset = 0.7) {
  const g = new T.Group(), m = S('plaster', color, 0.85), n = Math.max(3, Math.round(h / 0.26));
  for (let i = 0; i < n; i++) { const t = i / n, k = inset * t; g.add(at(box(w - k * 2, h / n + 0.05, d - k * 2, m, 0.05, 2), 0, (i + 0.5) * h / n, 0)); }
  g.add(at(box(w - inset * 2 + 0.1, 0.1, d - inset * 2 + 0.1, S('stone', PAL.trim, 0.8), 0.04, 2), 0, h + 0.03, 0));
  return g;
}
/** Town house. o: { w, h, d, wall, shutters, flowers, roof, floors, cols, ground:'arch'|'door'|null, skip:[cols on the ground floor] } */
function house(o) {
  const g = new T.Group(), { w, h, d } = o, trim = S('stone', PAL.trim, 0.82), wall = S('plaster', o.wall, 0.93), floors = o.floors || 2, G = 2.9, fh = (h - G - 0.3) / Math.max(1, floors - 1);
  g.add(at(box(w, h, d, wall, 0.05), 0, h / 2, -d / 2), at(box(w + 0.12, 0.5, d + 0.12, S('stone', '#e2d0c0', 0.9), 0.05, 2), 0, 0.25, -d / 2), at(cornice(w, 0.42, 0.36, trim, true), 0, h - 0.4, 0), at(box(w + 0.1, 0.14, 0.18, trim, 0.04, 2), 0, G + 0.02, 0.02));
  for (const s of [-1, 1]) for (let i = 0, n = Math.floor((h - 1) / 0.42); i < n; i++) g.add(at(box(i % 2 ? 0.34 : 0.5, 0.36, 0.08, trim, 0.025), s * (w / 2 - (i % 2 ? 0.17 : 0.25) + 0.02), 0.72 + i * 0.42, 0.025)); // quoins
  const cols = o.cols || Math.max(2, Math.round(w / 2.3));
  for (let c = 0; c < cols; c++) { const x = (c + 0.5) / cols * (w - 0.7) - (w - 0.7) / 2;
    if (!(o.skip || []).includes(c)) g.add(at(windowUnit(1.15, 1.75, { arched: true, bar: o.bar }), x, 0.78, 0.01));
    for (let f = 1; f < floors; f++) g.add(at(windowUnit(0.92, Math.min(1.5, fh - 0.85), { shutters: o.shutters, flowers: (c + f) % 2 ? null : o.flowers, boxColor: o.shutters, rows: 3 }), x, G + 0.55 + (f - 1) * fh, 0.01)); }
  g.add(at(roof(w + 0.35, d + 0.35, 1.15, o.roof || PAL.roof), 0, h + 0.02, -d / 2));
  for (let i = 0, n = Math.max(1, Math.round(w / 4)); i < n; i++) { const x = (i + 0.5) / n * w - w / 2, dm = group(at(box(1.1, 1.0, 0.9, trim, 0.05, 2), 0, 0.5, -0.45), at(windowUnit(0.62, 0.66, { rows: 2, trimMat: trim }), 0, 0.18, 0.01), at(M(new T.CylinderGeometry(0.62, 0.62, 1.0, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(0).scale(1, 0.55, 1), S('plaster', o.roof || PAL.roof, 0.85, { side: T.DoubleSide })), 0, 0.98, -0.42)); g.add(at(dm, x, h + 0.08, -0.02)); }
  g.traverse(m => { if (m.isMesh && m.material !== wall) m.castShadow = false; }); g.children[2].traverse(m => { if (m.isMesh) m.castShadow = true; }); // walls and cornice cast; small trim leaves its shading to AO
  g.add(at(box(0.6, 1.0, 0.5, S('stone', '#d9b9a4', 0.9), 0.04, 2), w * 0.28, h + 1.4, -d * 0.55), at(box(0.72, 0.12, 0.62, trim, 0.04, 2), w * 0.28, h + 1.94, -d * 0.55));
  return g;
}
/** Broad-leaved street tree in a stone planter with underplanting. */
function tree(o = {}) {
  const g = new T.Group(), stone = S('stone', '#e9dacb', 0.85), bark = S('bark', '#8d6a50', 0.95), k = o.k || 1, z = o.seed || 0, j = i => Math.sin(i * 12.9 + z * 7.7) * 0.5;
  g.add(M(FV.Surf.turned([[0, 0], [0.7, 0], [0.74, 0.03], [0.72, 0.09], [0.66, 0.13], [0.74, 0.34], [0.8, 0.48], [0.88, 0.5], [0.9, 0.55], [0.88, 0.61], [0.8, 0.62], [0.77, 0.58], [0.76, 0.52]], 44, false), stone));
  const soil = M(new T.CircleGeometry(0.78, 28), P('#6a4a3a', 1), false); soil.rotation.x = -Math.PI / 2; g.add(at(soil, 0, 0.54, 0));
  const ring = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 6.283; return [Math.cos(a) * 0.56, 0.6 + 0.04 * j(i), Math.sin(a) * 0.56, 0.2]; });
  g.add(M(FV.Surf.foliage(ring, 26, 0.14, 0.3, 1), FV.Surf.leafMat('#7fa56b')), flowers(ring.flatMap(([x, y, q], i) => [[x * 1.12, y + 0.17, q * 1.12], [x * 1.3, y + 0.08, q * 1.3 + 0.05 * j(i)]]), 0.058, o.flower || '#ef9fae'));
  g.add(tube([[0, 0.5, 0], [0.03, 1.0, 0.02], [-0.03, 1.6, 0], [0.02, 2.25, 0]], t => 0.125 - 0.055 * t + 0.05 * Math.max(0, 0.15 - t) * 6, bark, 18, 12));
  for (const [x, y, q] of [[0.55, 2.35, 0.15], [-0.5, 2.4, 0.2], [0.1, 2.5, -0.5]]) g.add(tube([[0, 1.55, 0], [x * 0.45, 1.95, q * 0.45], [x, y, q]], t => 0.06 - 0.035 * t, bark, 10, 8));
  const b = [[0, 2.65, 0, 0.72], [0.55, 2.38, 0.2, 0.52], [-0.55, 2.42, 0.22, 0.54], [0.05, 2.35, -0.52, 0.52], [0.1, 2.32, 0.55, 0.48], [0.22, 3.12, -0.05, 0.5], [-0.28, 3.02, 0.1, 0.46]].map(([x, y, q, r], i) => [(x + 0.12 * j(i)) * k, y * (0.75 + 0.25 * k), (q + 0.12 * j(i + 5)) * k, r * k]);
  g.add(M(FV.Surf.foliage(b, 150, 0.2, 0.42), FV.Surf.leafMat(o.leaf || PAL.leaf)));
  if (o.blossom) g.add(flowers(b.flatMap(([x, y, q, r], i) => Array.from({ length: 7 }, (_, n) => { const a = n * 2.4 + i, u = 0.75 - n * 0.16, s = Math.sqrt(1 - u * u); return [x + Math.cos(a) * s * r, y + u * r, q + Math.sin(a) * s * r]; })), 0.062, o.blossom));
  return g;
}
/** Clipped topiary in a square planter. */
function topiary(c = PAL.teal) {
  const m = S('grain', c, 0.65), g = group(at(box(0.44, 0.4, 0.44, m, 0.03, 2), 0, 0.22, 0), at(box(0.5, 0.06, 0.5, m, 0.025, 2), 0, 0.42, 0), tube([[0, 0.4, 0], [0.01, 0.65, 0], [0, 0.9, 0]], 0.03, S('bark', '#8d6a50', 0.95), 6));
  g.add(M(FV.Surf.foliage([[0, 1.05, 0, 0.3], [0, 1.52, 0, 0.19]], 170, 0.1, 0.4), FV.Surf.leafMat('#6f9c68'))); return g;
}
/** Cast-iron street lamp with a glass lantern. */
function lamp() {
  const m = iron(), g = new T.Group();
  g.add(M(FV.Surf.turned([[0, 0], [0.2, 0], [0.2, 0.06], [0.16, 0.1], [0.15, 0.3], [0.1, 0.36], [0.115, 0.42], [0.07, 0.5], [0.055, 0.6], [0.05, 1.5], [0.042, 2.5], [0.07, 2.55], [0.045, 2.6], [0.04, 2.72], [0.11, 2.78], [0.12, 2.82], [0, 2.83]], 24, false), m));
  for (const s of [-1, 1]) g.add(tube([[0, 2.35, 0], [s * 0.16, 2.36, 0], [s * 0.26, 2.47, 0], [s * 0.2, 2.56, 0], [s * 0.15, 2.49, 0]], t => 0.014 - 0.006 * t, m, 20, 6));
  g.add(at(M(FV.Surf.turned([[0, 0], [0.09, 0], [0.16, 0.12], [0.185, 0.24], [0.16, 0.38], [0.12, 0.44], [0, 0.44]], 28), P('#fff2cf', 0.25, { emissive: new T.Color('#ffdf9c'), emissiveIntensity: 1.15 }), false), 0, 2.83, 0));
  g.add(at(M(FV.Surf.turned([[0.205, 0], [0.2, 0.03], [0.12, 0.12], [0.045, 0.17], [0.05, 0.21], [0.025, 0.25], [0, 0.31]], 24, false), m), 0, 3.24, 0));
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a); g.add(tube([[c * 0.11, 2.83, s * 0.11], [c * 0.2, 3.06, s * 0.2], [c * 0.17, 3.25, s * 0.17]], 0.009, m, 8, 5)); }
  return g;
}
/** Slatted park bench with scrolled iron ends. */
function bench() {
  const g = new T.Group(), w = S('grain', PAL.wood, 0.6, { clearcoat: 0.25, clearcoatRoughness: 0.5 }), m = iron();
  for (let i = 0; i < 5; i++) g.add(at(box(1.8, 0.042, 0.078, w, 0.014, 2), 0, 0.46 - 0.006 * Math.abs(i - 2), 0.2 - i * 0.092));
  for (let i = 0; i < 4; i++) { const s = at(box(1.8, 0.078, 0.036, w, 0.014, 2), 0, 0.57 + i * 0.096, -0.235 - i * 0.026); s.rotation.x = -0.26; g.add(s); }
  for (const x of [-0.78, 0.78]) g.add(tube([[x, 0, 0.26], [x, 0.16, 0.21], [x, 0.42, 0.24], [x, 0.43, 0], [x, 0.42, -0.22], [x, 0.6, -0.27], [x, 0.93, -0.36]], 0.021, m, 36), tube([[x, 0.42, -0.2], [x, 0.2, -0.22], [x, 0, -0.3]], 0.021, m, 12), tube([[x, 0.72, -0.29], [x, 0.7, 0.02], [x, 0.66, 0.22], [x, 0.56, 0.27], [x, 0.44, 0.23]], 0.018, m, 24));
  return g;
}
/** Tiered fountain. Returns { group, water:[meshes that stay separate] }. */
function fountain() {
  const g = new T.Group(), st = S('stone', '#f3e8db', 0.7), acc = S('stone', '#e6b9ae', 0.75), tur = (p, m = st, s = 72, sm = false) => M(FV.Surf.turned(p, s, sm), m);
  g.add(tur([[1.95, 0], [1.95, 0.1], [1.9, 0.13], [1.8, 0.14], [1.77, 0.18], [1.75, 0.42], [1.79, 0.46], [1.88, 0.48], [1.91, 0.52], [1.9, 0.57], [1.85, 0.6], [1.68, 0.6], [1.62, 0.57], [1.6, 0.52], [1.58, 0.2], [0, 0.18]]));
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, p = box(0.16, 0.27, 0.05, acc, 0.02, 2); at(p, Math.sin(a) * 1.775, 0.3, Math.cos(a) * 1.775, a); g.add(p); }
  g.add(tur([[0, 0.16], [0.46, 0.16], [0.46, 0.3], [0.36, 0.38], [0.22, 0.5], [0.17, 0.7], [0.24, 0.92], [0.18, 1.02], [0.24, 1.1], [0.5, 1.17], [0.82, 1.32], [0.93, 1.46], [0.95, 1.5], [0.92, 1.53], [0.87, 1.51], [0.78, 1.42], [0.3, 1.34], [0, 1.34]], st, 64));
  g.add(tur([[0, 1.32], [0.17, 1.34], [0.12, 1.48], [0.09, 1.66], [0.13, 1.78], [0.1, 1.86], [0.3, 1.94], [0.44, 2.06], [0.46, 2.1], [0.43, 2.12], [0.38, 2.08], [0.1, 2.02], [0.07, 2.12], [0.1, 2.2], [0.05, 2.28], [0.07, 2.36], [0.045, 2.43], [0, 2.47]], st, 48));
  const wm = S('ripple', '#8fcbd6', 0.06, { transparent: true, opacity: 0.86, metalness: 0.1 }), fall = P('#dff3f6', 0.1, { transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide }), water = [];
  const disc = (r, y) => { const d = new T.Mesh(new T.RingGeometry(0.02, r, 64, 1), wm), u = d.geometry.attributes.uv, p = d.geometry.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i), p.getY(i)); d.rotation.x = -Math.PI / 2; d.position.y = y; d.receiveShadow = true; water.push(d); };
  disc(1.62, 0.5); disc(0.84, 1.475); disc(0.4, 2.09);
  const curtain = (r, y0, y1, n) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.2, c = Math.cos(a), s = Math.sin(a), q = tube([[c * r * 0.96, y0, s * r * 0.96], [c * (r + 0.05), y0 - 0.02, s * (r + 0.05)], [c * (r + 0.13), (y0 + y1) / 2 + 0.05, s * (r + 0.13)], [c * (r + 0.17), y1, s * (r + 0.17)]], t => 0.032 - 0.018 * Math.sin(t * Math.PI) + 0.012 * t, fall, 12, 6); q.castShadow = false; g.add(q); const f = M(new T.SphereGeometry(0.075, 12, 6), fall, false); f.scale.y = 0.35; g.add(at(f, c * (r + 0.17), y1 + 0.01, s * (r + 0.17))); } };
  curtain(0.92, 1.52, 0.5, 12); curtain(0.43, 2.11, 1.47, 7);
  return { group: g, water };
}
/** String of warm bulbs hanging between two points. */
function lights(a, b, sag = 0.45, n = 11) {
  const g = new T.Group(), A = new T.Vector3(...a), B = new T.Vector3(...b), pt = t => A.clone().lerp(B, t).add(new T.Vector3(0, -sag * 4 * t * (1 - t), 0));
  g.add(tube(Array.from({ length: 9 }, (_, i) => pt(i / 8)), 0.007, iron(), 24, 4)); const m = P('#fff0c4', 0.3, { emissive: new T.Color('#ffd889'), emissiveIntensity: 1.3 });
  for (let i = 1; i < n; i++) { const p = pt(i / n), q = M(new T.SphereGeometry(0.048, 10, 8), m, false); q.scale.y = 1.25; g.add(at(q, p.x, p.y - 0.07, p.z)); }
  return g;
}
/** Pleated curtain panel, w × h, hanging from y=h. */
function curtain(w, h, m, o = {}) {
  const X = 48, Y = 14, pos = [], uv = [], idx = [], n = o.folds || Math.round(w / 0.11), tie = o.tie;
  for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) { const u = i / X, v = j / Y, y = h * (1 - v); let x = (u - 0.5) * w; if (tie) { const k = Math.exp(-(((v - 0.62) / 0.16) ** 2)); x = T.MathUtils.lerp(x, tie * w * 0.42 + x * 0.28, k * 0.85 + 0.25 * T.MathUtils.smoothstep(v, 0.62, 1)); } pos.push(x, y, 0.035 * (0.5 + 0.7 * v) * Math.sin(u * n * 6.283 + Math.sin(v * 3) * 0.6)); uv.push(x, y); }
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i, b = a + X + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return M(g, m);
}
/** Rectangular wall moulding (picture-frame panel). */
function panel(w, h, m, t = 0.045, d = 0.022) { const g = new T.Group(); for (const s of [-1, 1]) g.add(at(box(w, t, d, m, 0.009, 1, false), 0, s * (h - t) / 2, 0), at(box(t, h - t, d, m, 0.009, 1, false), s * (w - t) / 2, 0, 0)); return g; }
/** Dress form wearing a simple gown silhouette (window dressing). */
function dressForm(c, skirt = 0.42) {
  const b = brass(), g = group(M(FV.Surf.turned([[0, 0], [0.2, 0], [0.2, 0.02], [0.03, 0.05], [0.018, 0.3], [0.018, 0.6]], 24, false), b));
  g.add(M(FV.Surf.turned([[0.04, 1.62], [0.05, 1.56], [0.13, 1.5], [0.165, 1.42], [0.17, 1.33], [0.13, 1.18], [0.115, 1.12], [0.17, 1.0], [0.21, 0.9], [skirt * 0.82, 0.6], [skirt, 0.32], [skirt * 0.97, 0.315]], 40), S('linen', c, 0.7, { side: T.DoubleSide }))); g.add(at(M(new T.SphereGeometry(0.035, 14, 10), b), 0, 1.64, 0)); g.children[1].scale.z = 0.82; return g;
}
let mirM = null;
/** Standing-mirror glass: soft diagonal sheen over a pale reflection. */
function mirrorGlass() {
  if (mirM) return mirM; const map = canvasTex(128, 256, (g, W, H) => { const l = g.createLinearGradient(0, 0, W * 0.6, H); l.addColorStop(0, '#dcebf0'); l.addColorStop(0.5, '#f6ece6'); l.addColorStop(1, '#d9c4ba'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.5)'; for (const [x, w] of [[-10, 34], [40, 12]]) { g.beginPath(); g.moveTo(x + 70, 0); g.lineTo(x + 70 + w, 0); g.lineTo(x + w, H); g.lineTo(x, H); g.fill(); } });
  return (mirM = new T.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.28, roughness: 0.05, metalness: 0.35 }));
}
/** Sky dome: warm horizon to soft blue with painted clouds. */
function sky(r = 58) {
  const map = canvasTex(1024, 512, (g, W, H) => {
    const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#86b9da'); l.addColorStop(0.28, '#b5d6e6'); l.addColorStop(0.43, '#ecdfd3'); l.addColorStop(0.5, '#f7dccb'); l.addColorStop(1, '#ecd5c6'); g.fillStyle = l; g.fillRect(0, 0, W, H);
    let s = 9; const q = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let c = 0; c < 15; c++) { const cx = q() * W, cy = H * (0.2 + 0.22 * q()), k = 26 + 44 * q(); for (let i = 0; i < 26; i++) { const x = cx + (q() - 0.5) * k * 5, y = cy - q() * k * 0.5 * (1 - Math.abs(x - cx) / (k * 2.6)), R = k * (0.25 + 0.45 * q()); for (const ox of [-W, 0, W]) { const f = g.createRadialGradient(x + ox, y, 0, x + ox, y, R); f.addColorStop(0, 'rgba(255,250,244,.42)'); f.addColorStop(1, 'rgba(255,244,236,0)'); g.fillStyle = f; g.fillRect(x + ox - R, y - R, R * 2, R * 2); } } }
  });
  const m = new T.Mesh(new T.SphereGeometry(r, 48, 24), new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; m.name = 'sky'; return m;
}
FV.Arch = { PAL, M, S, at, box, tube, group, iron, brass, sign, canvasTex, windowUnit, door, column, cornice, awning, roof, house, tree, topiary, lamp, bench, fountain, lights, curtain, panel, dressForm, flowers, mirrorGlass, unitUV, sky, archShape, roomGlow };
