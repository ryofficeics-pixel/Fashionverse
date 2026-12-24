/* FASHIONVERSE — Atelier: extra builders (purses, hats, earrings, neckwear, legwear) and named trims.
 * Trims are listed per item as `deco: [['name', ...args]]` and run after the item's main builder. */
import './clothing.js';
const T = FV.LodThree, { builders: B, deco: D, LAYER, LENS, kit } = FV.Clothing;
const { mesh, lerp, smooth, frontZ, legY, baseR, shell, tube, ring, plate, cloth, frill, bow, blossom, sash, FOOT_Y } = kit;
const { motif, slab, OUTLINE } = FV.Motifs, S = () => FV.body, hw = (k, c) => FV.Materials.hardware(k, c), fab = (k, c) => FV.Materials.fabric(k, c, 'solid', true);
const HW = ['gold', 'silver', 'pearl', 'gem'], TAU = Math.PI * 2, SIDES = [['L', 1], ['R', -1]];
/** 'gold' → hardware, 'fur:#fff' → fabric in a colour, nothing → the item's own material. */
/** Near-white cloth: trims of the same white would vanish on it, so they take a champagne shade instead. */
const pale = c => { const n = parseInt(c.slice(1), 16), v = [n >> 16 & 255, n >> 8 & 255, n & 255]; return Math.min(...v) > 200 && Math.max(...v) - Math.min(...v) < 40; };
const champagne = (c, k = 1) => '#' + new T.Color(c).lerp(new T.Color('#c9ad86'), 0.8 * k).getHexString();
const mat = (ctx, m) => {
  if (!m) return ctx.m(true);
  if (ctx.ground && m === 'pearl') return fab('pearl', champagne(ctx.ground));
  if (HW.includes(m)) return hw(m);
  if (m.includes(':')) { const [k, c] = m.split(':'); return fab(k, ctx.ground && pale(c) ? champagne(c) : c); }
  return FV.Materials.fabric(m, ctx.color, 'solid', true);
};
/** Context handed to an item's trims: on pale garments, self-coloured trims are shaded (big pieces more softly). */
const SOFT = { capelet: 0.5, frills: 0.5, legFrill: 0.5, ruching: 0.4 };
FV.trimContext = (ctx, name, pattern) => {
  if (!pale(ctx.color)) return ctx;
  const color = champagne(ctx.color, SOFT[name] || 1), t = Object.create(ctx);
  t.ground = ctx.color; t.color = color; t.m = d => FV.Materials.fabric(ctx.matKey, color, pattern, d); return t;
};
const tor = (ctx, y) => FV.torsoRadiusAt(y) + (ctx.item.slot === 'outer' ? LAYER.outer : LAYER.top);
const layer = ctx => (ctx.item.slot === 'outer' ? LAYER.outer : LAYER.top) + (ctx.item.params.puff || 0) + (ctx.item.params.fit || 0);

/** Front of the garment over a patch of radius r, so flat charms never sink into the bust. */
const surfZ = (x, y, r, off) => { let z = 0; for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) z = Math.max(z, frontZ(Math.abs(x + dx), Math.min(y + dy, 0.46), off)); return z; };
/** Curved cloth panel laid on the chest: u −1…1 across half-width w at cx, y0(u) → y1. */
function patch(ctx, m, w, y0, y1, off, o = {}) {
  const NU = 22, NV = 16, g = new T.PlaneGeometry(1, 1, NU, NV), q = g.attributes.position, uv = g.attributes.uv, bot = typeof y0 === 'function' ? y0 : () => y0;
  for (let i = 0; i < q.count; i++) { const u = q.getX(i) * 2, v = q.getY(i) + 0.5, x = (o.cx || 0) + u * w * (o.wf ? o.wf(v) : o.taper ? lerp(1, o.taper, v) : 1), y = lerp(bot(u), y1, v), edge = Math.max(Math.abs(u) > 0.99 ? 1 : 0, v < 0.01 && !o.free ? 1 : 0, v > 0.99 ? 1 : 0); q.setXYZ(i, x, y, frontZ(Math.abs(x), Math.min(y, 0.47), off) - edge * 0.008 + (o.wave ? o.wave * (1 - v) * (1 + Math.sin(u * 10)) : 0) + (o.puff ? o.puff * Math.sin(Math.PI * v) ** 0.6 * (1 - u * u) : 0) - (y > 0.47 ? (y - 0.47) * 1.1 : 0)); uv.setXY(i, x / 0.86 + 0.5, y / 0.62); }
  g.computeVertexNormals(); const o3 = mesh(g, mat(ctx, m)); ctx.add('hips', o3); return o3;
}
const LIFT = 0.007; // trims ride above fabric creases

// ---------------------------------------------------------------- lens outlines
Object.assign(LENS, {
  butterfly: t => { const x = Math.cos(t), y = Math.sin(t); return [x * 1.22, y * (0.78 + 0.26 * x)]; },
  octagon: t => OUTLINE.octagon(t).map(v => v * 1.05), star: t => OUTLINE.star(t).map(v => v * 1.3), flower: t => OUTLINE.flower(t).map(v => v * 1.18), cloud: t => { const [x, y] = OUTLINE.cloud(t); return [x * 1.25, y * 0.95]; },
  diamond: t => { const c = Math.cos(t), s = Math.sin(t), k = 1 / (Math.abs(c) + Math.abs(s)) ** 0.8; return [c * k * 1.35, s * k * 1.05]; },
  navigator: t => { const c = Math.cos(t), s = Math.sin(t), k = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.75; return [c * k * (1.02 + 0.16 * s), s * k * 0.92]; },
  wayfarer: t => { const c = Math.cos(t), s = Math.sin(t), k = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.7; return [c * k * (1.0 + 0.13 * s) + (s > 0 && c > 0 ? 0.08 * s : 0), s * k * 0.8]; },
  panto: t => { const c = Math.cos(t), s = Math.sin(t); return [c * (1.02 + 0.07 * s), s > 0 ? Math.min(0.72, s * 1.05) : s * 1.0]; },
  halfmoon: t => { const c = Math.cos(t), s = Math.sin(t); return [c * 1.12, s > 0 ? s * 0.12 + 0.05 : s * 0.72 + 0.05]; },
  drop: t => { const c = Math.cos(t), s = Math.sin(t); return [c * (1.05 - 0.22 * s) + 0.12 * Math.max(0, -s) * Math.sign(c), s * 0.98]; },
  slim: t => { const c = Math.cos(t), s = Math.sin(t), k = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.85; return [c * k * 1.28, s * k * 0.42]; },
  wing: t => { const x = Math.cos(t) * 1.25, y = Math.sin(t) * 0.62; return [x, y + (x > 0 ? 0.42 * x * x * (y > 0 ? 1 : 0.35) : 0)]; },
  triangle: t => { const c = Math.cos(t), s = Math.sin(t); return [c * (0.92 + 0.36 * s), s * 0.85]; }
});

// ---------------------------------------------------------------- bags
const arc = (r, h, t, m) => { const g = mesh(new T.TorusGeometry(r, t, 8, 28, Math.PI), m); g.scale.y = h / r; return g; };
/** Purse. shape: box|barrel|cyl or any outline; w,h,d; carry: hand|cross|shoulder|clutch; handle: top|double|ring|chain|stiff|pearl;
 *  flap, lock, ribs, studs, fringe, charm [kind,mat], bow, pocket, base, trim, feet, metal. Local front is +z. */
B.purse = (ctx, p) => {
  const g = new T.Group(), w = p.w || 0.2, h = p.h || 0.14, d = p.d || 0.06, metal = hw(p.metal || 'gold'), trim = p.trim ? mat(ctx, p.trim) : ctx.m(), sh = p.shape || 'box', carry = p.carry || 'hand';
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = geo.isObject3D ? geo : mesh(geo, m || ctx.m()); o.position.set(x, y, z); g.add(o); return o; };
  if (p.ribs) for (let i = 0; i < p.ribs; i++) { const rh = h / p.ribs; add(FV.Surf.rbox(w, rh * 1.12, d, rh * 0.48), null, 0, h / 2 - rh * (i + 0.5)); }
  else if (sh === 'box') add(FV.Surf.rbox(w, h, d, Math.min(d, h) * (p.soft ? 0.42 : 0.2)));
  else if (sh === 'barrel') { add(new T.CapsuleGeometry(h / 2, Math.max(0.01, w - h), 8, 24)).rotation.z = Math.PI / 2; for (const x of [-1, 1]) add(new T.TorusGeometry(h / 2 + 0.001, 0.004, 8, 32), trim, x * (w - h) / 2).rotation.y = Math.PI / 2; }
  else if (sh === 'cyl') { add(FV.Surf.turned([[0, -h / 2], [w * 0.44, -h / 2], [w * 0.48, -h / 2 + 0.008], [w / 2, h / 2 - 0.006], [w / 2 - 0.004, h / 2], [0, h / 2]], 40, false)); add(new T.TorusGeometry(w / 2, 0.004, 8, 40), trim, 0, h / 2 - 0.012).rotation.x = Math.PI / 2; }
  else add(slab(sh, w / 2, h / 2, d));
  const face = sh === 'cyl' ? w / 2 : sh === 'barrel' ? h / 2 : d / 2;
  if (p.flap === 'point') add(slab('gemcut', w / 2 + 0.002, h * 0.36, 0.008), trim, 0, h * 0.22, face + 0.003);
  else if (p.flap === 'round') add(slab('half', w / 2 + 0.002, h * 0.42, 0.008), trim, 0, h * 0.14, face + 0.003);
  else if (p.flap) add(FV.Surf.rbox(w + 0.004, h * 0.55, 0.009, 0.004), trim, 0, h * 0.24, face + 0.002);
  if (p.pocket) { add(FV.Surf.rbox(w * 0.62, h * 0.42, 0.018, 0.007), trim, 0, -h * 0.18, face + 0.006); add(new T.BoxGeometry(w * 0.5, 0.004, 0.004), metal, 0, h * 0.01, face + 0.014); }
  if (p.base) add(FV.Surf.rbox(w + 0.004, h * 0.3, d + 0.006, 0.008), mat(ctx, p.base), 0, -h * 0.36);
  if (p.belt) { add(FV.Surf.rbox(w + 0.005, 0.016, d + 0.007, 0.003), trim, 0, h * 0.12); add(motif('ring', 0.014, metal), null, 0, h * 0.12, face + 0.006); }
  if (p.lock) add(motif(p.lock, 0.013, metal), null, 0, p.flap ? -h * 0.02 : h * 0.12, face + (p.flap ? 0.009 : 0.002));
  if (p.studs) for (let i = 0; i < p.studs; i++) for (const y of [-0.3, 0, 0.3]) add(new T.SphereGeometry(0.0036, 8, 6), metal, ((i + 0.5) / p.studs - 0.5) * w * 0.84, y * h, face + 0.001);
  if (p.pearls) for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) add(new T.SphereGeometry(0.0085, 10, 8), hw('pearl'), (i / 10 - 0.5) * w * 0.94, (j / 5 - 0.5) * h * 0.9, face);
  if (p.fringe) for (let i = 0; i < 17; i++) add(new T.BoxGeometry(0.0055, 0.075, 0.003), null, (i / 16 - 0.5) * w * 0.9, (sh === 'half' ? 0.375 - 0.875 * Math.sqrt(1 - ((i / 8 - 1) * 0.9) ** 2) : -0.5) * h - 0.02, face - 0.004);
  if (p.bow) { const b = bow({ m: () => trim, add() {} }, '', 0, 0, 0, p.bow === true ? 1.3 : p.bow); add(b, null, 0, h * 0.1, face + 0.012); }
  if (p.charm) add(motif(p.charm[0], p.charm[2] || 0.02, mat(ctx, p.charm[1])), null, sh === 'cyl' || sh === 'shell' ? 0 : w * 0.3, h * 0.02, face + (p.flap ? 0.01 : 0.004));
  if (p.feet) for (const x of [-1, 1]) add(new T.SphereGeometry(0.006, 10, 8), metal, x * w * 0.36, -h / 2 - 0.002);
  const kiss = p.lock === 'kiss'; if (kiss) for (const s of [1, -1]) add(new T.SphereGeometry(0.008, 12, 10), metal, s * 0.007, h / 2 + 0.008);
  const H = p.drop || 0.075, hm = p.handle === 'top' || p.handle === 'double' || !p.handle ? trim : p.handle === 'pearl' ? hw('pearl') : p.handle === 'ring' ? mat(ctx, p.ring || 'gold') : metal, top = sh === 'half' ? h * 0.36 : h / 2;
  const hs = p.hs || Math.min(0.055, w * 0.3);
  if (carry === 'hand') {
    if (p.handle === 'double') for (const z of [-1, 1]) add(arc(hs, H, 0.0048, hm), null, 0, top - 0.004, z * d * 0.28);
    else if (p.handle === 'ring') add(new T.TorusGeometry(H / 2, 0.0065, 10, 36), hm, 0, top + H / 2 - 0.008);
    else if (p.handle === 'stiff') { for (const x of [-1, 1]) add(new T.CylinderGeometry(0.004, 0.004, H, 10), hm, x * hs, top + H / 2 - 0.004); add(new T.CapsuleGeometry(0.0055, hs * 2, 4, 10), hm, 0, top + H - 0.004).rotation.z = Math.PI / 2; }
    else if (p.handle === 'chain' || p.handle === 'pearl') for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; add(p.handle === 'pearl' ? new T.SphereGeometry(0.0085, 10, 8) : new T.TorusGeometry(0.0075, 0.0022, 6, 12), hm, Math.cos(a) * hs, top - 0.002 + Math.sin(a) * H).rotation.y = i % 2 ? 1.2 : 0.2; }
    else add(arc(hs, H, 0.006, hm), null, 0, top - 0.004);
    g.position.y = -H - h / 2 - 0.004; g.rotation.y = Math.PI / 2; ctx.add('hand.R', g);
  } else if (carry === 'cross') {
    sash(ctx, 0.07, p.strapT || 0.0044, p.handle === 'chain' ? metal : trim); g.rotation.y = 0.6; g.position.set(0.165 + d * 0.3, 0.03 - h * 0.1, 0.075 + d * 0.45); ctx.add('hips', g);
  } else if (carry === 'shoulder') {
    const X = S().arm.upperR + 0.012 + face, q = Math.min(0.065, w * 0.36), a = new T.Group(); a.position.set(0, -0.13 - h * 0.4, 0.02); g.rotation.y = Math.PI / 2; g.position.x = X; a.add(g);
    a.add(mesh(FV.Character.vtube([[X, h * 0.4, q], [X * 0.9, h * 0.4 + 0.07, q * 0.95], [X * 0.5, 0.17 + h * 0.4, 0.05], [-0.01, 0.21 + h * 0.4, 0], [X * 0.5, 0.17 + h * 0.4, -0.05], [X * 0.9, h * 0.4 + 0.07, -q * 0.95], [X, h * 0.4, -q]], () => 0.005, 50, 8), p.handle === 'chain' ? metal : trim)); ctx.add('upperArm.L', a);
  } else { g.rotation.y = Math.PI / 2; g.position.set(0.012, -0.09, 0.035); ctx.add('hand.L', g); }
};

// ---------------------------------------------------------------- hats
B.turban = (ctx, p) => { const c = mesh(new T.SphereGeometry(0.139, 36, 20, 0, TAU, 0, Math.PI * 0.56), ctx.m(true)); c.scale.set(0.98, 0.94, 1.03); c.position.y = 0.03; c.rotation.x = -0.25; ctx.add('hat', c);
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const r = mesh(new T.TorusGeometry(0.128 - i * 0.012, 0.018, 10, 48), ctx.m()); r.rotation.set(Math.PI / 2 - 0.3, s * (0.12 + i * 0.05), 0); r.position.set(0, 0.034 + i * 0.024, 0); r.scale.set(0.98, 1.03, 1); ctx.add('hat', r); }
  if (p.motif) { const m = motif(p.motif[0], p.motif[1], hw(p.motif[2])); m.position.set(0, 0.078, 0.14); m.rotation.x = -0.25; ctx.add('hat', m); } };
B.ushanka = (ctx, p) => { const c = mesh(FV.Surf.turned([[0.13, -0.01], [0.134, 0.05], [0.126, 0.1], [0.1, 0.122], [0, 0.128]], 48), ctx.m()); c.position.y = 0.03; ctx.add('hat', c);
  const f = fab('fur', p.fur || '#e6dccb'), b = mesh(new T.TorusGeometry(0.133, 0.026, 12, 48), f); b.rotation.x = Math.PI / 2 - 0.1; b.scale.set(0.98, 1.02, 1.3); b.position.y = 0.045; ctx.add('hat', b);
  for (const s of [1, -1]) { const e = mesh(FV.Surf.rbox(0.028, 0.12, 0.085, 0.013), f); e.position.set(s * 0.126, -0.035, -0.008); e.rotation.z = s * 0.06; ctx.add('hat', e); } };
B.bonnet = (ctx, p) => { const c = mesh(new T.SphereGeometry(0.142, 36, 18, 0, TAU, 0, Math.PI * 0.5), ctx.m(true)); c.scale.set(1, 1, 0.95); c.rotation.x = -1.05; c.position.set(0, 0.012, -0.012); ctx.add('hat', c);
  const g = new T.LatheGeometry([[0.136, 0], [0.15, 0.022], [0.172, 0.05]].map(([r, y]) => new T.Vector2(r, y)), 90, Math.PI * 0.16, Math.PI * 1.68), q = g.attributes.position; // ruffled brim framing the face
  for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getX(i), q.getZ(i)), k = 1 + (q.getY(i) / 0.05) * 0.05 * Math.sin(a * 22); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k); } g.computeVertexNormals();
  const r = mesh(g, ctx.m(true)); r.rotation.x = Math.PI / 2 - 0.05; r.position.set(0, 0.01, 0.035); ctx.add('hat', r); if (p.bow) bow(ctx, 'hat', 0.09, 0.1, 0.06, 1, mat(ctx, p.bow)); };
/** Hair slides, sticks and combs on the right side or crown. */
B.hairmotif = (ctx, p) => { const [kind, r, m] = p.motif, n = p.n || 1, M = mat(ctx, m);
  if (p.stick) for (const s of p.stick === 2 ? [1, -1] : [1]) { const c = mesh(new T.CylinderGeometry(0.003, 0.0022, 0.19, 10), ctx.m()); c.position.set(0, 0.045, -0.125); c.rotation.z = s * 0.95; ctx.add('hat', c); const e = motif(kind, r, M); e.position.set(s * -0.08, 0.1, -0.125); e.rotation.y = Math.PI; ctx.add('hat', e); }
  else if (p.arch) for (let i = 0; i < n; i++) { const a = n > 1 ? (i / (n - 1) - 0.5) * p.arch : 0, e = motif(kind, r * (1 - 0.35 * Math.abs(a / p.arch)), M); e.position.set(Math.sin(a) * 0.137, Math.cos(a) * 0.137 + 0.002, 0.05 * Math.cos(a)); e.rotation.set(-0.35, 0, -a); ctx.add('hat', e); }
  else for (let i = 0; i < n; i++) { const e = motif(kind, r, M); e.position.set(0.09 + i * 0.012, 0.052 - i * (0.022 + r * 0.3), 0.075 - i * 0.012).setLength(0.146); e.rotation.set(-0.15, 0.85 + i * 0.1, 0); ctx.add('hat', e); }
  if (p.band) { const b = mesh(new T.TorusGeometry(0.133, p.band, 8, 48, Math.PI), ctx.m()); b.rotation.x = -0.12; b.scale.set(1, 1.05, 1.4); ctx.add('hat', b); } };
/** Ribbon or bandana band around the crown. */
B.hairwrap = (ctx, p) => { const b = mesh(new T.TorusGeometry(0.134, 0.006, 8, 64), ctx.m()); b.rotation.x = Math.PI / 2 - (p.tilt ?? 0.75); b.scale.set(0.99, 1.02, p.wide || 3.2); b.position.y = p.y ?? 0.035; ctx.add('hat', b);
  if (p.knot) { const k = mesh(new T.SphereGeometry(0.02, 14, 10), ctx.m()); k.scale.set(1.2, 0.9, 0.8); k.position.set(0, 0.128, 0.07); ctx.add('hat', k); for (const s of [1, -1]) { const t = mesh(slab('leaf', 0.022, 0.034, 0.007), ctx.m()); t.position.set(s * 0.027, 0.148, 0.068); t.rotation.z = -s * 0.75; ctx.add('hat', t); } }
  if (p.tails) for (const s of [1, -1]) { const t = mesh(FV.Character.vtube([[s * 0.008, -0.05, -0.135], [s * 0.03, -0.12, -0.15], [s * 0.022, -0.2, -0.145], [s * 0.035, -0.28, -0.15]], () => 0.009, 24, 8, 0.22), ctx.m(true)); ctx.add('hat', t); }
  if (p.motifs) { const [kind, r, n, m] = p.motifs; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.1, e = motif(kind, r, mat(ctx, m)), v = new T.Vector3(Math.sin(a) * 0.14, 0, Math.cos(a) * 0.143).applyEuler(new T.Euler(-(p.tilt ?? 0.75), 0, 0)); e.position.copy(v); e.position.y += p.y ?? 0.035; e.rotation.set(-(p.tilt ?? 0.75) * 0.5, a, 0); ctx.add('hat', e); } } };
Object.assign(D, {
  hatFeather(ctx, p, color, s = 1) { const f = mesh(slab('leaf', 0.022 * s, 0.085 * s, 0.004), fab('silk', color)); f.position.set(-0.13, 0.13, 0.02); f.rotation.set(-0.3, -0.45, 0.35); ctx.add('hat', f); const q = mesh(new T.CylinderGeometry(0.0016, 0.0016, 0.17 * s, 6), fab('matte', '#efe6d8')); q.position.set(-0.133, 0.13, 0.02); q.rotation.set(-0.3, -0.45, 0.35); ctx.add('hat', q); },
  hatMotif(ctx, p, kind, r, m, x = 0, y = 0.075, z = 0.14) { const e = motif(kind, r, mat(ctx, m)); e.position.set(x, y, z); e.rotation.set(-0.15, Math.atan2(x, z), 0); ctx.add('hat', e); },
  hatRim(ctx, p, kind, r, n, m, R = 0.142, y = 0.045, tz = 0) { for (let i = 0; i < n; i++) { const a = i / n * TAU, e = motif(kind, r, mat(ctx, m)); e.position.set(Math.sin(a) * R, y + Math.sin(a) * R * tz, Math.cos(a) * R); e.rotation.y = a; ctx.add('hat', e); } },
  hatEars(ctx, p, kind, m) { for (const s of [1, -1]) { const e = mesh(kind === 'bear' ? new T.SphereGeometry(0.034, 18, 14) : slab(kind === 'bunny' ? 'leaf' : 'triangle', kind === 'bunny' ? 0.036 : 0.03, kind === 'bunny' ? 0.085 : 0.034, 0.014), mat(ctx, m)); if (kind === 'bear') e.scale.z = 0.55; e.position.set(s * (kind === 'bunny' ? 0.055 : 0.085), kind === 'bunny' ? 0.225 : 0.155, 0.005); e.rotation.z = -s * (kind === 'bunny' ? 0.2 : 0.4); ctx.add('hat', e); } },
  hatFlaps(ctx, p, m) { for (const s of [1, -1]) { const e = mesh(FV.Surf.rbox(0.016, 0.1, 0.07, 0.008), mat(ctx, m)); e.position.set(s * 0.13, -0.03, -0.005); ctx.add('hat', e); const c = mesh(FV.Character.vtube([[s * 0.13, -0.075, 0], [s * 0.125, -0.13, 0.02], [s * 0.115, -0.2, 0.025]], () => 0.0035, 14, 6), ctx.m()); ctx.add('hat', c); const t = motif('tassel', 0.02, ctx.m()); t.position.set(s * 0.115, -0.215, 0.025); ctx.add('hat', t); } },
  hatRibbon(ctx, p, m) { for (const s of [1, -1]) ctx.add('hat', mesh(FV.Character.vtube([[s * 0.012, 0.04, -0.14], [s * 0.028, -0.05, -0.155], [s * 0.02, -0.14, -0.15], [s * 0.034, -0.21, -0.155]], () => 0.0085, 24, 8, 0.22), mat(ctx, m))); bow(ctx, 'hat', 0, 0.045, -0.145, 1.2, mat(ctx, m)); },

  // ---------------------------------------------------------------- garment trims (hips space)
  motifs(ctx, p, kind, r, m, pts) { for (const [x, y] of pts) { const e = motif(kind, r, mat(ctx, m)); e.position.set(x, y, surfZ(x, y, r > 0.01 ? r * 0.8 : 0, layer(ctx)) + r * 0.2 + 0.003); e.rotation.y = x * 4; ctx.add('hips', e); } },
  scatter(ctx, p, kind, r, m, n = 22) { const pts = []; for (let i = 0; i < n; i++) { const u = (i * 0.618) % 1, y = 0.1 + 0.29 * (i + 0.5) / n; pts.push([(u - 0.5) * 0.17, y]); } D.motifs(ctx, p, kind, r, m, pts); },
  rose(ctx, p, x, y, r, m) { const b = blossom(r, mat(ctx, m)); b.position.set(x, y, surfZ(x, y, r, layer(ctx)) + 0.006); b.rotation.y = x * 5; ctx.add('hips', b); },
  bows(ctx, p, size, m, pts) { for (const [x, y] of pts) bow(ctx, 'hips', x, y, surfZ(x, y, 0.03 * size, layer(ctx)) + 0.006, size, m ? mat(ctx, m) : null); },
  shoulderBows(ctx, p, size = 0.9, m) { for (const s of [1, -1]) bow(ctx, 'hips', s * 0.082, S().shoulder.y + 0.062, 0.02, size, m ? mat(ctx, m) : null); },
frills(ctx, p, ys, drop = 0.05, flare = 0.02) { for (const y of ys) shell(ctx, y, y - drop, layer(ctx) + 0.003, { plain: true, shape: (q, t) => flare * t + 0.004 * smooth(0, 0.15, t), wave: { n: 15, amp: 0.028, from: y } }); },
  jabot(ctx, p, m, n = 4) { for (let i = 0; i < n; i++) { const y = 0.462 - i * 0.03; patch(ctx, m, 0.034 + i * 0.007, u => y - 0.042 - 0.004 * Math.cos(u * 10), y, layer(ctx) + LIFT + 0.002 + (n - i) * 0.002, { free: true, wave: 0.0055, taper: 0.55 }); } },
  yoke(ctx, p, m, y0 = 0.36) { patch(ctx, m, 0.131, u => y0 - 0.03 * (1 - Math.abs(u)), 0.484, layer(ctx) + LIFT); },
  bib(ctx, p, m, w = 0.055, y0 = 0.2) { patch(ctx, m, w, y0, 0.455, layer(ctx) + LIFT - 0.002); for (const s of [1, -1]) for (const k of [0.4, 0.75]) plate(ctx, 0.0025, 0.43 - y0, s * w * k, (0.44 + y0) / 2, layer(ctx) + LIFT, { t: 0.004, mat: ctx.ground ? fab('satin', ctx.ground) : mat(ctx, m) });
    if (p.studs) for (let i = 0; i < 4; i++) { const y = 0.425 - i * (0.4 - y0) / 3, e = mesh(new T.SphereGeometry(0.0065, 18, 12), fab('patent', '#1d1a1f')); e.scale.z = 0.6; e.position.set(0, y, surfZ(0, y, 0.01, layer(ctx) + LIFT) + 0.002); ctx.add('hips', e); } },
  bands(ctx, p, m, ys, t = 0.007) { for (const y of ys) { const o = shell(ctx, y + t, y - t, layer(ctx) + LIFT + 0.001, { plain: true, mat: mat(ctx, m) }); o.userData.trim = true; } },
  sleeveBands(ctx, p, m, vs, t = 0.006) { const A = S().arm, U = A.upperLen, O = layer(ctx) + 0.013; for (const [s] of SIDES) for (const v0 of vs) { const v = v0 * S().armK; ctx.add('root', FV.Skin.sweep(ctx.rig, 'arm', s, v - t, v + t, q => Math.max(FV.Skin.armR(q), v > U ? lerp(A.upperR2, A.foreR2, (v - U) / A.foreLen) : 0) + O + 0.002, mat(ctx, m), { rim: 0.002 })); } },
  furCuffs(ctx, p, c = '#efe6d8', t = 0.018) { const A = S().arm; for (const [s] of SIDES) ring(ctx, 'foreArm.' + s, -A.foreLen + 0.03, A.foreR2 + layer(ctx) + 0.002, t, fab('fur', c), 1); },
  furHem(ctx, p, c = '#efe6d8', t = 0.02) { const y = legY(-0.05 - (p.len ?? 0.1)); ring(ctx, 'hips', y + 0.01, baseR(y) + LAYER.outer + (p.puff || 0) + (p.flare || 0), t, fab('fur', c)); },
  toggles(ctx, p, n = 4, c = '#d8c3a5') { const O = layer(ctx) + 0.003; for (let i = 0; i < n; i++) { const y = 0.38 - i * 0.085; for (const s of [1, -1]) plate(ctx, 0.034, 0.005, s * 0.024, y, O, { t: 0.004, mat: fab('leather', '#4a3226') }); const g = mesh(new T.CapsuleGeometry(0.0052, 0.024, 4, 10), fab('matte', c)); g.rotation.z = Math.PI / 2; g.position.set(0, y, frontZ(0, y, O) + 0.007); ctx.add('hips', g); } },
  epaulettes(ctx, p, m = 'gold', fringe) { for (const s of [1, -1]) { const e = mesh(slab('coin', 0.036, 0.028, 0.009), mat(ctx, m)); e.rotation.set(-Math.PI / 2, 0, 0); e.position.set(s * 0.142, S().shoulder.y + 0.064, -0.002); e.rotation.y = s * 0.42; ctx.add('hips', e); if (fringe) for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.6, f = mesh(new T.CylinderGeometry(0.0022, 0.0022, 0.04, 6), mat(ctx, m)); f.position.set(s * (0.146 + Math.cos(a) * 0.034), S().shoulder.y + 0.034, Math.sin(a) * 0.03); ctx.add('hips', f); } } },
  frogs(ctx, p, m = 'gold', n = 5) { const O = layer(ctx) + 0.003; for (let i = 0; i < n; i++) { const y = 0.39 - i * 0.055, w = 0.062 - i * 0.004; plate(ctx, w * 2, 0.0055, 0, y, O, { t: 0.0045, mat: mat(ctx, m) }); for (const x of [-w, 0, w]) { const b = motif('pearl', 0.0065, mat(ctx, m)); b.position.set(x, y, frontZ(Math.abs(x), y, O) + 0.005); ctx.add('hips', b); } } },
  capelet(ctx, p, m, bot = 0.3, spread = 0.09) { shell(ctx, 0.475, bot, layer(ctx) + 0.012, { mat: mat(ctx, m), shape: (y, t) => spread * t ** 1.2 }); },
  suspenders(ctx, p, m, w = 0.018) { for (const s of [1, -1]) { plate(ctx, w, 0.3, s * 0.064, 0.3, LAYER.top + 0.004, { t: 0.004, mat: mat(ctx, m) }); plate(ctx, w + 0.006, 0.014, s * 0.064, 0.165, LAYER.top + 0.007, { t: 0.004, mat: hw('gold') }); const x = s * 0.064, y = S().shoulder.y + 0.06; ctx.add('hips', mesh(FV.Character.vtube([[x, 0.445, frontZ(0.064, 0.445, LAYER.top + 0.005)], [x * 1.04, y - 0.012, 0.055], [x * 1.08, y + 0.008, 0], [x * 1.04, y - 0.016, -0.055], [x * 0.7, 0.36, -frontZ(0.045, 0.36, LAYER.top + 0.005) + FV.torsoBump(0.045, 0.36, 1, 1)], [x * 0.5, 0.15, -frontZ(0.03, 0.15, LAYER.top + 0.008)]], () => w * 0.5, 40, 8, 0.3), mat(ctx, m))); } },
  stormFlap(ctx, p) { for (const s of p.both ? [1, -1] : [1]) patch(ctx, null, 0.041, u => 0.335 + 0.012 * u * s, 0.462, layer(ctx) + LIFT, { cx: s * 0.07 }); },
  chestPockets(ctx, p, y = 0.32, m) { for (const s of [1, -1]) { plate(ctx, 0.05, 0.052, s * 0.062, y, layer(ctx) + 0.001, { t: 0.006, mat: mat(ctx, m) }); plate(ctx, 0.054, 0.016, s * 0.062, y + 0.024, layer(ctx) + 0.003, { t: 0.008, mat: mat(ctx, m) }); } },
  lowPockets(ctx, p, y = 0.03, m) { for (const s of [1, -1]) { plate(ctx, 0.058, 0.06, s * 0.082, y, layer(ctx) + 0.002, { t: 0.007, mat: mat(ctx, m) }); plate(ctx, 0.062, 0.016, s * 0.082, y + 0.03, layer(ctx) + 0.004, { t: 0.008, mat: mat(ctx, m) }); } },
  waistTie(ctx, p, m, y = 0.15) { bow(ctx, 'hips', 0, y, frontZ(0, y, layer(ctx)) + 0.012, 1.1, mat(ctx, m)); ring(ctx, 'hips', y, FV.torsoRadiusAt(y) + layer(ctx) + 0.004, 0.006, mat(ctx, m)); },
  ruching(ctx, p, x = 0, y0 = 0.14, y1 = 0.36) { for (let y = y0; y < y1; y += 0.022) plate(ctx, 0.07, 0.0075, x, y, layer(ctx) - 0.001, { t: 0.0045, rot: x ? x * 3 : (y * 40 % 1 - 0.5) * 0.25 }); },
  // ---------------------------------------------------------------- legs (measured from the hip joint)
  legBand(ctx, p, m, vs, t = 0.01, extra = 0.004) { const L = S().leg, U = L.upperLen, k = S().legK, w = p.wide || 0; for (const [s] of SIDES) for (const v0 of vs) { const v = v0 * k; const base = q => { const f = Math.max(0, Math.min(1, (q - U) / L.lowerLen)), line = q < U ? lerp(L.upperR, L.upperR2, q / U) * FV.Skin.hipK(q) : lerp(L.upperR2, w || p.flare || p.taper ? L.lowerR : L.lowerR2, f); return Math.max(FV.Skin.legR(q) + 0.003, line + Math.max(0.0085, LAYER.bottom + (p.fit || 0)) + w * (q < U ? q / U : 1 + 0.5 * f) + (p.flare || 0) * f ** 1.6 - (p.taper || 0) * f); }; ctx.add('root', FV.Skin.sweep(ctx.rig, 'leg', s, v - t, v + t, q => base(q) + extra, mat(ctx, m), { rim: 0.002, seg: 32 })); } },
  legFrill(ctx, p, v, drop = 0.05) { const L = S().leg, k = v * S().legK, low = k > L.upperLen; for (const [s] of SIDES) frill(ctx, (low ? 'lowerLeg.' : 'upperLeg.') + s, low ? L.upperLen - k : -k, FV.Skin.legR(k) + 0.012 + (p.wide || 0) + (p.flare || 0), drop, 0.03, 14, null, 1); },
  legMotif(ctx, p, kind, r, m, v, front) { const L = S().leg, k = v * S().legK, low = k > L.upperLen; for (const [s, sx] of SIDES) { const e = motif(kind, r, mat(ctx, m)), R = Math.max(FV.Skin.legR(k), low ? 0 : lerp(L.upperR, L.upperR2, k / L.upperLen)) + 0.014 + (p.wide || 0) * (low ? 1.3 : k / L.upperLen); e.position.set(front ? 0 : sx * R, low ? L.upperLen - k : -k, front ? R : 0); if (!front) e.rotation.y = sx * Math.PI / 2; ctx.add((low ? 'lowerLeg.' : 'upperLeg.') + s, e); } },
  hipChain(ctx, p, m = 'silver') { const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8, a = 0.25 + u * 1.2, y = 0.1 - 0.075 * Math.sin(Math.PI * u), r = FV.torsoRadiusAt(Math.max(y, 0)) + 0.024; pts.push([Math.sin(a) * r, y, Math.cos(a) * r * S().depthScale]); } ctx.add('hips', mesh(FV.Character.vtube(pts, () => 0.0028, 40, 6), hw(m))); },

  // ---------------------------------------------------------------- shoes (foot space)
  onFeet(ctx, fn) { for (const [s, sx] of SIDES) { const g = new T.Group(); g.scale.x = sx; fn(g, s); ctx.add('foot.' + s, g); } },
  /** Padded tongue closing a low sneaker or lace-up, with optional laces. */
  tongue(ctx, p, m, laces) { D.onFeet(ctx, g => { const t = mesh(new T.SphereGeometry(0.03, 28, 20), mat(ctx, m)), c = [0, -0.013, 0.04], k = [0.95, 1.0, 2.15]; t.scale.set(...k); t.position.set(...c); g.add(t);
    if (laces) for (let i = 0; i < 4; i++) { const z = 0.04 + i * 0.0145, y = c[1] + 0.03 * k[1] * Math.sqrt(Math.max(0, 1 - ((z - c[2]) / (0.03 * k[2])) ** 2)), l = mesh(FV.Character.vtube([[-0.021, y - 0.0085, z], [0, y + 0.0015, z], [0.021, y - 0.0085, z]], () => 0.0024, 12, 6), fab('cotton', laces)); g.add(l); } }); },
  toeCap(ctx, p, m) { D.onFeet(ctx, g => { const c = mesh(new T.SphereGeometry(0.034, 24, 14, 0, TAU, 0, Math.PI / 2), mat(ctx, m)); c.scale.set(1.04, ((p.box ?? 0.036) + 0.004) / 0.034 * 0.86, p.toe === 'point' ? 1.3 : 1.02); c.position.set(0, FOOT_Y + 0.001, p.toe === 'point' ? 0.143 : 0.151); g.add(c); }); },
  toeMotif(ctx, p, kind, r, m, z = 0.105) { D.onFeet(ctx, g => { const e = motif(kind, r, mat(ctx, m)); e.position.set(0, FOOT_Y + (p.box ?? 0.034) + 0.006, z); e.rotation.x = -1.05; g.add(e); }); },
  ankleStrap(ctx, p, m, n = 1, gap = 0.022) { const L = S().leg; for (const [s, sx] of SIDES) for (let i = 0; i < n; i++) { const y = -L.lowerLen + 0.022 + i * gap; ring(ctx, 'lowerLeg.' + s, y, FV.Skin.legR(L.upperLen - y) + 0.0045, 0.0036, mat(ctx, m), 1); if (!i) { const b = motif('ring', 0.009, hw('gold')); b.position.set(sx * (FV.Skin.legR(L.upperLen - y) + 0.009), y, 0.004); b.rotation.y = Math.PI / 2; ctx.add('lowerLeg.' + s, b); } } },
  ankleBow(ctx, p, m, size = 0.8) { const L = S().leg, y = -L.lowerLen + 0.03; for (const [s] of SIDES) { ring(ctx, 'lowerLeg.' + s, y, FV.Skin.legR(L.upperLen - y) + 0.0045, 0.0036, mat(ctx, m), 1); const b = bow(ctx, 'lowerLeg.' + s, 0, y, -FV.Skin.legR(L.upperLen - y) - 0.012, size, mat(ctx, m)); b.rotation.y = Math.PI; } },
  legWrap(ctx, p, m, h = 0.2, turns = 3) { const L = S().leg; for (const [s] of SIDES) for (const dir of [1, -1]) ctx.add('lowerLeg.' + s, mesh(FV.Character.vtube(Array.from({ length: turns * 6 + 1 }, (_, i) => { const u = i / (turns * 6), a = Math.PI / 2 + dir * u * turns * Math.PI, y = -L.lowerLen + 0.02 + h * u, r = FV.Skin.legR(L.upperLen - y) + 0.004; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), () => 0.0032, turns * 24, 6), mat(ctx, m))); },
  tStrap(ctx, p, m) { D.onFeet(ctx, g => g.add(mesh(FV.Character.vtube([[0, FOOT_Y + (p.box ?? 0.03) + 0.003, 0.092], [0, FOOT_Y + 0.045, 0.062], [0, FOOT_Y + 0.056, 0.036]], () => 0.005, 14, 8, 0.5), mat(ctx, m)))); },
  sideStripes(ctx, p, m, n = 3) { D.onFeet(ctx, g => { for (const sx of [1, -1]) for (let i = 0; i < n; i++) { const b = mesh(FV.Surf.rbox(0.0035, 0.032, 0.007, 0.0015), mat(ctx, m)); b.position.set(sx * 0.0335, FOOT_Y + 0.02, 0.035 + i * 0.014); b.rotation.set(0.45, 0, sx * 0.14); g.add(b); } }); },
  shaftMotifs(ctx, p, kind, r, m, vs) { const L = S().leg; for (const [s, sx] of SIDES) for (const v of vs) { const y = -L.lowerLen + v * S().legK, e = motif(kind, r, mat(ctx, m)); const h = p.boot * S().legK, r0 = lerp(L.lowerR2, L.lowerR, Math.min(1, h / L.lowerLen)) + (p.shaftR || 0.012), R = lerp(L.lowerR2 + 0.003, r0, v / p.boot); e.position.set(sx * (R + 0.003), y, 0); e.rotation.y = sx * Math.PI / 2; ctx.add('lowerLeg.' + s, e); } },
  shaftStraps(ctx, p, n, m, buckle = 'silver') { const L = S().leg; for (const [s, sx] of SIDES) for (let i = 0; i < n; i++) { const v = p.boot * (i + 0.6) / (n + 0.2), y = -L.lowerLen + v * S().legK, r0 = lerp(L.lowerR2, L.lowerR, Math.min(1, p.boot * S().legK / L.lowerLen)) + (p.shaftR || 0.012), R = lerp(L.lowerR2 + 0.004, r0, v / p.boot) + 0.002; const b = ring(ctx, 'lowerLeg.' + s, y, R, 0.0045, mat(ctx, m), 1); b.scale.z = 1.7; const k = motif('ring', 0.012, hw(buckle)); k.position.set(sx * (R + 0.004), y, 0); k.rotation.y = Math.PI / 2; ctx.add('lowerLeg.' + s, k); } },
  shaftFringe(ctx, p, n = 18) { const L = S().leg, h = p.boot * S().legK; const R = lerp(L.lowerR2, L.lowerR, Math.min(1, h / L.lowerLen)) + (p.shaftR || 0.012); for (const [s] of SIDES) for (let i = 0; i < n; i++) { const a = i / n * TAU, f = mesh(new T.BoxGeometry(0.007, 0.075, 0.002), ctx.m()); f.position.set(Math.sin(a) * (R + 0.002), -L.lowerLen + h - 0.045, Math.cos(a) * (R + 0.002)); f.rotation.y = a; ctx.add('lowerLeg.' + s, f); } },
  overKnee(ctx, p, up = 0.13) { const L = S().leg, U = L.upperLen; for (const [s] of SIDES) ctx.add('root', FV.Skin.sweep(ctx.rig, 'leg', s, U - up, U + L.lowerLen - 0.02, v => FV.Skin.legR(v) + 0.0085, ctx.m(true), { rim: 0.003, seg: 32 })); },

  // ---------------------------------------------------------------- eyewear (headC space)
  lensAt(p, sx) { const F = S().face, x = sx * F.eyeX; return { x, y: F.eyeY, z: FV.Character.headSurfaceZ(x, F.eyeY) + 0.0185, s: (p.size || 0.024) * 1.22 }; },
  browBar(ctx, p, m) { const a = D.lensAt(p, 1), b = D.lensAt(p, -1), y = a.y + a.s * 0.62; ctx.add('headC', mesh(FV.Character.vtube([[a.x * 0.8, y, a.z + 0.001], [0, y + 0.002, a.z + 0.008], [b.x * 0.8, y, b.z + 0.001]], () => 0.0022, 24, 8), mat(ctx, m))); },
  corners(ctx, p, kind, r, m, dx = 1.0, dy = 0.55) { for (const s of [1, -1]) { const q = D.lensAt(p, s), e = motif(kind, r, mat(ctx, m)); e.position.set(q.x + s * q.s * dx, q.y + q.s * dy, q.z + 0.003 - 0.003 * dx); e.rotation.y = s * 0.2; ctx.add('headC', e); } },
  rimDots(ctx, p, kind, r, m, n = 10, from = 0, to = Math.PI) { for (const s of [1, -1]) { const q = D.lensAt(p, s), f = LENS[p.shape] || LENS.oval; for (let i = 0; i < n; i++) { const [x, y] = f(from + (to - from) * (i + 0.5) / n), e = motif(kind, r, mat(ctx, m)); e.position.set(q.x + s * x * q.s, q.y + y * q.s, q.z + 0.003 - s * 0 - Math.max(0, x) * 0.0035); ctx.add('headC', e); } } },
  glassChain(ctx, p, m, bead) { const F = S().face, ex = F.earX + 0.008; for (const s of [1, -1]) { const P = [[s * ex, F.eyeY + 0.004, 0.02], [s * (ex + 0.004), F.eyeY - 0.075, 0.005], [s * (ex - 0.012), F.eyeY - 0.125, -0.035], [s * 0.03, F.eyeY - 0.13, -0.085]]; ctx.add('headC', mesh(FV.Character.vtube(P, () => 0.0015, 30, 6), mat(ctx, m))); if (bead) for (let i = 0; i < 7; i++) { const c = new T.CatmullRomCurve3(P.map(v => new T.Vector3(...v))).getPointAt((i + 0.6) / 7.6), e = motif('pearl', 0.0045, mat(ctx, bead)); e.position.copy(c); ctx.add('headC', e); } } },
  sideShields(ctx, p, m) { const F = S().face; for (const s of [1, -1]) { const q = D.lensAt(p, s), e = mesh(FV.Surf.rbox(0.0035, q.s * 1.35, 0.028, 0.0016), mat(ctx, m)); e.position.set(q.x + s * q.s * 1.06, q.y, q.z - 0.016); e.rotation.y = -s * 0.25; ctx.add('headC', e); } },

  // ---------------------------------------------------------------- belts, gloves, neckwear
  buckle(ctx, p, kind, r, m = 'gold') { const y = p.y ?? 0.15, e = motif(kind, r, mat(ctx, m)); e.position.set(0, y, frontZ(0, y, LAYER.top + 0.012) + 0.006); ctx.add('hips', e); },
  beltDots(ctx, p, kind, r, m, n = 22, dy = 0) { const y = p.y ?? 0.15, R = FV.torsoRadiusAt(y) + LAYER.top + 0.016; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, e = motif(kind, r, mat(ctx, m)); e.position.set(Math.sin(a) * R, y + dy, Math.cos(a) * R * S().depthScale); e.rotation.y = a; ctx.add('hips', e); } },
  beltDrops(ctx, p, kind, r, m, n = 7, span = 1.8) { const y = p.y ?? 0.15; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * span, R = FV.torsoRadiusAt(y) + LAYER.top + 0.016, e = motif(kind, r, mat(ctx, m)); e.position.set(Math.sin(a) * R, y - 0.014 - r * 0.8, Math.cos(a) * R * S().depthScale); e.rotation.y = a; ctx.add('hips', e); } },
  beltPouch(ctx, p, x = 0.1, m) { const y = (p.y ?? 0.15) - 0.03, g = new T.Group(); g.add(mesh(FV.Surf.rbox(0.06, 0.065, 0.026, 0.009), mat(ctx, m))); const f = mesh(FV.Surf.rbox(0.063, 0.03, 0.03, 0.008), mat(ctx, m)); f.position.y = 0.02; g.add(f); const k = motif('pearl', 0.005, hw('gold')); k.position.set(0, 0.006, 0.017); g.add(k); g.position.set(x, y, frontZ(Math.abs(x), y, LAYER.top + 0.01) + 0.014); g.rotation.y = x * 6; ctx.add('hips', g); },
  cuffTrim(ctx, p, kind, m) { const A = S().arm, U = A.upperLen, up = p.long ? U * 0.45 : p.warmer ? 0 : U + A.foreLen - 0.055, on = up > U ? ['foreArm.', U - up] : ['upperArm.', -up], r = FV.Skin.armR(up) + 0.008; for (const [s] of SIDES) { if (kind === 'fur') ring(ctx, on[0] + s, on[1], r + 0.003, 0.013, mat(ctx, m), 1); else if (kind === 'frill') frill(ctx, on[0] + s, on[1] + 0.024, r + 0.014, 0.03, -0.012, 14, mat(ctx, m), 1); else if (kind === 'pearl') for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, e = motif('pearl', 0.0045, hw(m)); e.position.set(Math.sin(a) * (r + 0.002), on[1], Math.cos(a) * (r + 0.002)); ctx.add(on[0] + s, e); } else if (kind === 'bow') bow(ctx, on[0] + s, 0, on[1] - 0.004, r + 0.007, 0.7, mat(ctx, m)); } }
});

// ---------------------------------------------------------------- jewellery
/** Hanging charm earrings: post, optional chain, charm. tier: extra charms above it. */
B.earcharm = (ctx, p) => { const [kind, r, m] = p.motif; for (const s of [1, -1]) { if (p.single && s < 0) continue; const g = new T.Group(); g.position.set(s * (S().face.earX + 0.007), -0.028, 0.007); g.rotation.y = s * (p.stud ? 1.0 : 0.35); if (p.stud) g.position.x += s * 0.003; ctx.add('headC', g);
  const top = p.stud ? 0 : p.chain || 0.01; if (!p.stud) { g.add(mesh(new T.SphereGeometry(0.0038, 10, 8), ctx.m())); const c = mesh(new T.CylinderGeometry(0.0011, 0.0011, top, 6), ctx.m()); c.position.y = -top / 2; g.add(c); }
  const e = motif(kind, r, m ? mat(ctx, m) : ctx.m()); e.position.y = p.stud ? 0 : -top - r * 0.95; g.add(e);
  if (p.halo) g.add(Object.assign(mesh(new T.TorusGeometry(r * 1.45, 0.0014, 6, 32), ctx.m()), {})).children.at(-1).position.y = e.position.y;
  for (let i = 0; i < (p.tier || 0); i++) { const q = motif(p.tierKind || 'pearl', 0.0045, m ? mat(ctx, m) : ctx.m()); q.position.y = -top * (i + 1) / (p.tier + 1); g.add(q); } } };
/** Hoops along any outline; twist adds a rope finish, n nests them. */
B.hoopx = (ctx, p) => { const r = p.r || 0.022, f = OUTLINE[p.shape || 'coin']; for (const s of [1, -1]) for (let k = 0; k < (p.n || 1); k++) { const q = r * (1 - k * 0.27), P = Array.from({ length: 40 }, (_, i) => { const [x, y] = f(i / 40 * TAU); return new T.Vector3(0, (y - 1) * q, x * q); }), curve = new T.CatmullRomCurve3(P, true); const g = new T.Group(); g.add(mesh(new T.TubeGeometry(curve, 80, p.t || 0.002, 8, true), ctx.m()));
  if (p.dots) for (let i = 0; i < p.dots[2]; i++) { const e = motif(p.dots[0], p.dots[1], hw(p.dots[3])); e.position.copy(curve.getPointAt((i + 0.5) / p.dots[2])); g.add(e); }
  g.position.set(s * (S().face.earX + 0.005 + k * 0.001), -0.03, 0.004); g.rotation.y = s * 0.3; ctx.add('headC', g); } };

// ---------------------------------------------------------------- neckwear & legwear
/** kind: bandana | snood | ascot | jabot | bolo | ribbon | collar | shawl | ruff | wrap */
B.neckwear = (ctx, p) => { const O = LAYER.top + 0.008, r = S().neck.r, band = (t, off = 0.012, y = 0.004) => ring(ctx, 'neck', y, r + off, t, null, 0.95);
  const N = O + 0.008; // clears a high neckline underneath
  if (p.kind === 'bandana') { band(0.012, 0.024, -0.008); patch(ctx, null, 0.092, 0.495 - (p.len || 0.13), 0.498, N, { wf: v => Math.max(0.02, v), wave: 0.002 }); const k = mesh(new T.SphereGeometry(0.014, 14, 10), ctx.m()); k.position.set(0, 0, -r - 0.04); ctx.add('neck', k); }
  if (p.kind === 'snood') for (const [y, t, o] of [[-0.012, 0.026, 0.045], [0.026, 0.024, 0.034]]) { const q = band(t, o, y); q.rotation.x = Math.PI / 2 - 0.16; }
  if (p.kind === 'ascot') { band(0.013, 0.02, -0.004); patch(ctx, null, 0.046, u => 0.355 + 0.016 * u * u, 0.5, N, { wf: v => 0.34 + 0.66 * Math.sin(Math.PI * Math.min(1, 0.3 + 0.7 * (1 - v))) ** 0.7, puff: 0.02 }); patch(ctx, null, 0.03, u => 0.39 + 0.014 * u * u, 0.5, N + 0.006, { wf: v => 0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, 0.3 + 0.7 * (1 - v))), puff: 0.02 }); }
  if (p.kind === 'jabot') { band(0.0075, 0.012); D.jabot(FV.trimContext(ctx, 'frills', 'solid'), p, null, p.n || 4); }
  if (p.kind === 'bolo') { band(0.0028, 0.01); for (const s of [1, -1]) { ctx.add('hips', mesh(FV.Character.vtube([[s * 0.03, 0.485, frontZ(0.03, 0.46, O)], [s * 0.004, 0.42, frontZ(0, 0.42, O) + 0.002], [s * 0.012, 0.34, frontZ(0.012, 0.34, O) + 0.002], [s * 0.016, 0.27, frontZ(0.016, 0.27, O) + 0.002]], () => 0.0026, 30, 7), ctx.m())); const t = motif('drop', 0.01, hw('silver')); t.position.set(s * 0.016, 0.262, frontZ(0.016, 0.262, O) + 0.004); ctx.add('hips', t); } const e = motif(p.motif || 'star', 0.019, hw('silver')); e.position.set(0, 0.425, frontZ(0, 0.425, O) + 0.008); ctx.add('hips', e); }
  if (p.kind === 'ribbon') { band(0.006, 0.01); bow(ctx, 'hips', 0, 0.468, frontZ(0, 0.46, O) + 0.012, p.size || 1.3); for (const s of [1, -1]) plate(ctx, 0.015, p.len || 0.18, s * 0.016, 0.45 - (p.len || 0.18) / 2, O + 0.003, { t: 0.003, rot: s * 0.07 }); }
  if (p.kind === 'collar') { band(0.0075, 0.018, 0); for (const s of [1, -1]) { const y0 = u => 0.494 - 0.07 * Math.sqrt(Math.max(0, 1 - u * u)); patch(ctx, null, 0.05, y0, 0.496, N, { cx: s * 0.052 }); if (p.edge) for (let i = 0; i < 13; i++) { const u = -Math.cos((i + 0.5) / 13 * Math.PI), x = s * 0.052 + u * 0.05, y = y0(u), e = motif('pearl', 0.0044, pale(ctx.color) ? fab('pearl', champagne(ctx.color)) : hw(p.edge)); e.position.set(x, y, frontZ(Math.abs(x), Math.min(y, 0.47), N) + 0.001 - Math.max(0, y - 0.47) * 1.1); ctx.add('hips', e); } } }
  if (p.kind === 'shawl') { band(0.016, 0.03, -0.006); shell(ctx, 0.5, p.bot ?? 0.27, LAYER.outer + 0.004, { shape: (y, t) => 0.075 * t ** 1.2, hem: a => (p.bot ?? 0.27) + (0.07 * Math.abs(Math.sin(a))) }); if (p.fringe) for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, R = FV.torsoRadiusAt(0.27) + LAYER.outer + 0.074, f = mesh(new T.BoxGeometry(0.004, 0.05, 0.002), ctx.m()); f.position.set(Math.sin(a) * R, (p.bot ?? 0.27) + 0.07 * Math.abs(Math.sin(a)) - 0.022, Math.cos(a) * R * S().depthScale); f.rotation.y = a; ctx.add('hips', f); } }
  if (p.kind === 'ruff') for (const [y0, w, ph] of [[0.012, 0.09, 0], [0.032, 0.076, 1.6]]) { const g = new T.RingGeometry(r + 0.006, r + w, 180, 8), q = g.attributes.position; g.rotateX(-Math.PI / 2);
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), t = (Math.hypot(x, z) - r - 0.006) / (w - 0.006); q.setY(i, y0 + 0.013 * t * Math.sin(Math.atan2(x, z) * 26 + ph) - 0.012 * t * t); } g.computeVertexNormals(); ctx.add('neck', mesh(g, ctx.m(true))); } };
/** Stockings and socks to any height (v = metres above the ankle), with bands, stripes and bows. */
B.stockings = (ctx, p) => { const L = S().leg, end = L.upperLen + L.lowerLen, t0 = end - p.h * S().legK, off = p.off || 0.0035;
  for (const [s] of SIDES) { ctx.add('root', FV.Skin.sweep(ctx.rig, 'leg', s, t0, end + 0.004, v => FV.Skin.legR(v) + off + (p.slouch ? 0.006 * Math.abs(Math.sin(v * 70)) * smooth(t0, t0 + 0.05, v) : 0), ctx.m(true), { rim: 0.002, seg: 32, uvK: 2.6 }));
    const bandAt = (v, t, m, e = 0.0015) => ctx.add('root', FV.Skin.sweep(ctx.rig, 'leg', s, v - t, v + t, q => FV.Skin.legR(q) + off + e, m, { rim: 0.0015, seg: 32 }));
    if (p.top) bandAt(t0 + 0.022, 0.02, mat(ctx, p.top)); for (let i = 0; i < (p.stripes || 0); i++) bandAt(t0 + 0.03 + i * (p.gap || 0.024), (p.gap || 0.024) * 0.26, mat(ctx, p.stripeMat || 'matte:#f4f1ea'));
    if (p.bow) { const low = t0 > L.upperLen; bow(ctx, (low ? 'lowerLeg.' : 'upperLeg.') + s, 0, (low ? L.upperLen : 0) - t0 - 0.02, (p.back ? -1 : 1) * (FV.Skin.legR(t0) + off + 0.008), 0.8, mat(ctx, p.bow)).rotation.y = p.back ? Math.PI : 0; }
    if (p.lace) { const low = t0 > L.upperLen; frill(ctx, (low ? 'lowerLeg.' : 'upperLeg.') + s, (low ? L.upperLen : 0) - t0 + 0.012, FV.Skin.legR(t0) + off + 0.002, 0.024, 0.008, 18, mat(ctx, p.lace), 1); }
    if (p.seam) ctx.add('root', FV.Skin.sweep(ctx.rig, 'leg', s, t0, end, (v, th) => FV.Skin.legR(v) + (Math.sin(th) < -0.985 ? off + 0.0025 : -0.012), mat(ctx, 'matte:#1d1a1f'), { seg: 64 }));
    kit.sockFoot(ctx, s, true); } };
