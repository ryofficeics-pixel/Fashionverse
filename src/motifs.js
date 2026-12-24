/* FASHIONVERSE — one library of 2D outlines, shared by charms, buckles, bag bodies and lens shapes.
 * OUTLINE[kind](t) → [x, y] in a unit box, t: 0 → 2π. motif() turns one into a bevelled 3D charm facing +z. */
const T = FV.LodThree, TAU = Math.PI * 2;
const mesh = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
const polar = f => t => { const r = f(t); return [r * Math.cos(t), r * Math.sin(t)]; };
/** Closed polygon walked at constant parameter speed per edge. */
const poly = (...P) => t => { const f = ((t / TAU) % 1 + 1) % 1 * P.length, i = Math.floor(f), k = f - i, a = P[i], b = P[(i + 1) % P.length]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
const ngon = (n, rot = 0) => poly(...Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU + rot), Math.sin(i / n * TAU + rot)]));
const OUTLINE = {
  coin: polar(() => 1),
  oval: t => [Math.cos(t) * 0.72, Math.sin(t)],
  heart: t => { const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); return [16 * Math.sin(t) ** 3 / 16, y / 15 + 0.14]; },
  star: poly(...Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.46 : 1, a = Math.PI / 2 + i * Math.PI / 5; return [r * Math.cos(a), r * Math.sin(a)]; })),
  burst: poly(...Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? 0.66 : 1, a = i * Math.PI / 12; return [r * Math.cos(a), r * Math.sin(a)]; })),
  spark: polar(t => 0.24 + 0.76 * Math.abs(Math.cos(2 * t)) ** 5),
  flower: polar(t => 0.76 + 0.24 * Math.cos(5 * (t - Math.PI / 2))),
  clover: polar(t => 0.7 + 0.3 * Math.cos(4 * (t - Math.PI / 4))),
  moon: t => { const u = t / TAU; if (u < 0.6) { const a = 0.9 + u / 0.6 * (TAU - 1.8); return [Math.cos(a), Math.sin(a)]; } const a = TAU - 0.9 - (u - 0.6) / 0.4 * (TAU - 1.8), r = 0.8, x0 = Math.cos(0.9) - r * Math.cos(1.36); return [x0 + r * Math.cos(1.36 + (a - 0.9) / (TAU - 1.8) * (TAU - 2.72)), 0.8 * Math.sin(1.36 + (a - 0.9) / (TAU - 1.8) * (TAU - 2.72))]; },
  drop: t => [0.92 * Math.sin(t) * Math.abs(Math.sin(t / 2)) ** 1.5, Math.cos(t)],
  leaf: t => [0.5 * Math.sin(t) * Math.abs(Math.sin(t)) ** 0.7, Math.cos(t)],
  bolt: poly([0.25, 1], [-0.55, -0.1], [-0.05, -0.1], [-0.3, -1], [0.55, 0.2], [0.05, 0.2]),
  diamond: poly([0, 1], [-0.72, 0], [0, -1], [0.72, 0]),
  gemcut: poly([0.55, 0.7], [-0.55, 0.7], [-1, 0.2], [0, -0.95], [1, 0.2]),
  butterfly: t => { const r = (0.22 + 0.78 * Math.abs(Math.sin(2 * t)) ** 0.7) * (Math.sin(t) > 0 ? 1.05 : 0.78); return [r * Math.cos(t) * 1.15, r * Math.sin(t)]; },
  square: t => { const c = Math.cos(t), s = Math.sin(t), k = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.9; return [c * k, s * k]; },
  hex: ngon(6), octagon: ngon(8, Math.PI / 8), triangle: poly([0, 1], [-1, -0.8], [1, -0.8]),
  trapeze: poly([0.68, 1], [-0.68, 1], [-1, -0.86], [-0.9, -1], [0.9, -1], [1, -0.86]),
  cup: poly([1, 0.9], [0.92, 1], [-0.92, 1], [-1, 0.9], [-0.66, -1], [0.66, -1]),
  dome: t => { const x = Math.cos(t), y = Math.sin(t); return [x, y > 0 ? y * 1.35 - 0.35 : Math.max(-0.65, y * 2.4 - 0.35)]; },
  half: t => { const x = Math.cos(t), y = Math.sin(t); return [x, y < 0 ? 0.75 + y * 1.75 : 0.75 + y * 0.12]; },
  shell: t => { const x = Math.cos(t), y = Math.sin(t), k = y > -0.2 ? 0.94 + 0.06 * Math.cos(t * 12) : 1; return [x * k * (y < 0 ? 1 - 0.55 * -y : 1), y * k]; },
  cloud: polar(t => 0.78 + 0.16 * Math.abs(Math.sin(t * 3 + 0.4)) + 0.05 * Math.cos(t)),
  envelope: poly([1, 0.72], [-1, 0.72], [-1, -0.72], [1, -0.72])
};
/** Flat Shape from an outline scaled to half-width a, half-height b. */
function outlineShape(kind, a, b = a, n = 60) { const f = OUTLINE[kind] || OUTLINE.coin; return new T.Shape(Array.from({ length: n }, (_, i) => { const [x, y] = f(i / n * TAU); return new T.Vector2(x * a, y * b); })); }
/** Bevelled slab of an outline, centred. */
function slab(kind, a, b, d, bevel = Math.min(d * 0.45, 0.012)) {
  const g = new T.ExtrudeGeometry(outlineShape(kind, a - bevel, b - bevel), { depth: Math.max(0.0005, d - bevel * 2), bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 4 }); g.translate(0, 0, -(d - bevel * 2) / 2); return g;
}
/** Small charm of radius r facing +z. Solid kinds: pearl, gem, cube, ring, key, cherry, tassel, bow; anything else is an outline. */
function motif(kind, r, mat) {
  const g = new T.Group(), M = (geo, m = mat) => { const o = mesh(geo, m); g.add(o); return o; };
  if (kind === 'pearl') M(new T.SphereGeometry(r, 16, 12));
  else if (kind === 'gem') M(new T.OctahedronGeometry(r));
  else if (kind === 'cube') M(new T.BoxGeometry(r * 1.4, r * 1.4, r * 1.4)).rotation.set(0.5, 0.6, 0);
  else if (kind === 'ring') M(new T.TorusGeometry(r * 0.8, r * 0.18, 8, 28));
  else if (kind === 'key') { M(new T.TorusGeometry(r * 0.38, r * 0.12, 8, 20)).position.y = r * 0.6; M(new T.BoxGeometry(r * 0.2, r * 1.3, r * 0.2)).position.y = -r * 0.35; for (const y of [-0.62, -0.9]) M(new T.BoxGeometry(r * 0.38, r * 0.16, r * 0.2)).position.set(r * 0.22, y * r, 0); }
  else if (kind === 'cherry') { for (const s of [1, -1]) { M(new T.SphereGeometry(r * 0.42, 16, 12)).position.set(s * r * 0.45, -r * 0.5, 0); const st = M(new T.CylinderGeometry(r * 0.05, r * 0.05, r * 1.15, 6), FV.Materials.fabric('matte', '#4d7a3a')); st.position.set(s * r * 0.24, r * 0.3, 0); st.rotation.z = s * 0.4; } M(slab('leaf', r * 0.4, r * 0.5, r * 0.12), FV.Materials.fabric('matte', '#4d7a3a')).position.set(r * 0.3, r * 0.8, 0); }
  else if (kind === 'tassel') { M(new T.SphereGeometry(r * 0.28, 10, 8)).position.y = r * 0.8; M(new T.CylinderGeometry(r * 0.2, r * 0.42, r * 1.6, 14)).position.y = -r * 0.1; }
  else if (kind === 'bow') { for (const s of [1, -1]) { const l = M(slab('drop', r * 0.55, r * 0.7, r * 0.3)); l.position.x = s * r * 0.55; l.rotation.z = s * Math.PI / 2; } M(new T.SphereGeometry(r * 0.24, 10, 8)); }
  else M(slab(kind, r, r, r * 0.42, r * 0.16));
  return g;
}
FV.Motifs = { OUTLINE, outlineShape, slab, motif };
