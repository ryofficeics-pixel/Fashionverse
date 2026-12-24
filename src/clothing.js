/* FASHIONVERSE — garment construction kit + the Dresser that equips garments onto the rig.
 * Garments are built from the LIVE body (FV.body), so every piece fits every supported body.
 * Builders only ADD meshes to bones/sockets; identity meshes are never modified (only hidden by
 * documented body-hide masks, e.g. shoes hide the feet). docs/FASHION_SYSTEM.md, CLOTHING_COMPATIBILITY.md */
import * as THREE from 'three';

const T = FV.LodThree;
const S = () => FV.body;
const MAT = () => FV.Materials;
const mesh = (g, m, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** z of the garment surface at the front, including bust shaping. */
const frontZ = (x, y, off) => { const r = (y < -0.07 ? FV.torsoRadiusAt(-0.07) : FV.torsoRadiusAt(y)) + off; return Math.sqrt(Math.max(0, r * r - x * x)) * S().depthScale + FV.torsoBump(x, y, 1, 1); };
/** Authored heights below the hips and sleeve lengths scale with the live leg / arm length. */
const legY = y => (y > -0.07 ? y : -0.07 + (y + 0.07) * S().legK);
const ridge = v => (0.5 + 0.5 * Math.sin(v)) ** 2;
/** How strongly a fabric creases (0 = skin tight / rigid). */
const CREASE = { satin: 1.1, silk: 1.1, denim: 1, cotton: 1, leather: 0.75, wool: 0.7, tweed: 0.6, knit: 0.55, rib: 0.35, patent: 0.4, velvet: 0.8, suede: 0.7, nylon: 0.9, metallic: 0.9, lace: 0.5, tulle: 0.8, fur: 0 };
const crease = ctx => (ctx.item && ctx.item.slot === 'legs' ? 0 : 1.7 * (CREASE[ctx.matKey] ?? 0.6));
const LAYER = { skin: 0.003, base: 0.007, top: 0.0155, bottom: 0.01, outer: 0.03 };
/** Radius a skirt or long hem has to clear: the hips, then the outside of both thighs. */
const baseR = y => (y < -0.07 ? Math.max(FV.torsoRadiusAt(-0.07), S().leg.x + FV.Skin.legR(S().leg.y - Math.max(y, -0.2)) + 0.004) : FV.torsoRadiusAt(y));

// ---------------------------------------------------------------- necklines (front max-y by |x|)
const NECK = {
  crew: x => 0.49 - 0.022 * Math.max(0, 1 - (x / 0.07) ** 2),
  v: x => 0.395 + 1.7 * x,
  deepv: x => 0.32 + 2.1 * x,
  scoop: x => 0.405 + 0.085 * (x / 0.095) ** 2,
  square: x => (x < 0.078 ? 0.41 : 1),
  sweetheart: x => (x < 0.075 ? 0.378 + 0.032 * Math.sin((x / 0.075) * Math.PI * 0.75) : 0.4 + (x - 0.075) * 1.2),
  boat: () => 0.475,
  halter: x => (x < 0.035 ? 1 : 0.49 - 2.4 * (x - 0.035)),
  cowl: x => 0.44 - 0.03 * Math.max(0, 1 - (x / 0.09) ** 2),
  one: (x, sx) => 0.42 + 0.3 * sx, // one-shoulder diagonal (signed x)
  high: () => 1
};
const BACK = { open: () => 0.255, low: () => 0.36, scoop: x => 0.41 + 0.07 * (x / 0.09) ** 2 };

/** Clip a lathe shell: neckline/back cut (max y) and hemline (min y by angle). Runs before bust shaping. */
function clip(geo, o) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); let y = p.getY(i);
    const ax = Math.abs(x), ang = Math.atan2(x, z);
    if (o.neck && (z > 0.0 || o.neck === 'one')) y = Math.min(y, NECK[o.neck](ax, x));
    if (o.back && z < 0) { const b = BACK[o.back](ax), side = o.neck ? Math.min(b, NECK[o.neck](Math.hypot(ax, z))) : b; y = Math.min(y, lerp(side, b, smooth(0, 0.06, -z))); }
    if (o.hem) y = Math.max(y, o.hem(ang));
    p.setY(i, y);
  }
}

// ---------------------------------------------------------------- core shapes
/** Lathe shell around the torso (hips space). o: legs (extend below hips), flare, pleats, wave{n,amp},
 *  shape(y,t)->extra radius, neck/back/hem clips, phiStart/phiLen (open fronts), quilt (puffer baffles),
 *  plain (no hem band/creases). Hems are turned (visible thickness + stitched band), edges are piped. */
function shell(ctx, yTop, yBot, off, o = {}) {
  const n = FV.Q(40, 20), SG = FV.Q(o.segs || 96, 40), H = yTop - yBot, D = S().depthScale, rad = [];
  for (let i = 0; i <= n; i++) {
    const y = yBot + H * (i / n), t = 1 - i / n; // t: 0 top → 1 hem
    const below = Math.max(0, -0.07 - y) / Math.max(0.01, -0.07 - yBot);
    let r = (o.legs ? baseR(y) : FV.torsoRadiusAt(y)) + off + (o.flare || 0) * below * below;
    if (o.shape) r += o.shape(y, t);
    if (o.quilt) r += o.quilt * Math.sqrt(Math.abs(Math.sin((y - yTop) / 0.075 * Math.PI)));
    if (ctx.under) r = Math.max(r, ctx.under(y) + 0.015);
    rad.push(Math.max(0.004, r));
  }
  if (o.legs && !o.taper) for (let i = n - 1; i >= 0; i--) if (yBot + H * (i / n) < -0.07) rad[i] = Math.max(rad[i], rad[i + 1]); // hems never tuck inward
  const R = y => { const f = clamp01((y - yBot) / H) * n, i = Math.min(n - 1, Math.floor(f)); return lerp(rad[i], rad[i + 1], f - i); };
  ctx.profile && ctx.profile(y => (y > yTop || y < yBot ? 0 : R(y)));
  const pts = [], band = H > 0.12 && !o.quilt && !o.plain ? 0.015 : 0;
  pts.push(new T.Vector2(R(yBot) - 0.005, yBot + 0.014), new T.Vector2(R(yBot) - 0.0035, yBot + 0.0012), new T.Vector2(R(yBot) - 0.0002, yBot - 0.0004));
  if (band) pts.push(new T.Vector2(R(yBot) + 0.0016, yBot + 0.0025), new T.Vector2(R(yBot + band) + 0.0016, yBot + band - 0.001), new T.Vector2(R(yBot + band), yBot + band + 0.0008));
  for (let i = 0; i <= n; i++) { const y = yBot + H * (i / n); if (y > yBot + band + 0.002) pts.push(new T.Vector2(rad[i], y)); }
  const geo = new T.LatheGeometry(pts, SG, o.phiStart || 0, o.phiLen || Math.PI * 2), p = geo.attributes.position, uv = geo.attributes.uv;
  const cr = o.quilt || (o.plain && !o.blend) ? 0 : crease(ctx), long = yBot < -0.16, k = o.pleats || (o.wave && o.wave.n), amp = o.wave ? o.wave.amp : 0.045;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z); let f = 1, d = 0;
    if (k) { const t = o.wave ? smooth(o.wave.from ?? yTop, yBot, y) : clamp01((yTop - 0.04 - y) / H), q = Math.sin(a * k); f += amp * t * (o.wave ? q + 0.25 * Math.sin(a * k * 2 + 1.1) : Math.sign(q) * Math.pow(Math.abs(q), 0.55)); }
    if (cr) {
      if (long) { const t = smooth(-0.05, yBot, y); d += k ? 0 : cr * t * (0.004 + (o.flare || 0) * 0.3) * ridge(a * 8 + 1.2 * Math.sin(a * 3)); d += 0.0028 * cr * gs(y, -0.03, 0.05) * ridge(y * 95 + Math.abs(a) * 3); }
      if (yTop > 0.3) d += cr * (0.0052 * (o.tuck ? smooth(0.17, 0.2, y) * gs(y, 0.215, 0.04) : gs(y, Math.max(yBot + 0.055, 0.1), 0.045)) * ridge(y * 92 + a * 2.4 + 1.4 * Math.sin(a * 2)) * (0.45 + 0.55 * Math.abs(Math.sin(a))) + 0.0036 * gs(y, 0.36, 0.07) * smooth(0.45, 0.9, Math.abs(Math.sin(a))) * ridge(y * 62 - Math.abs(a) * 5));
      
    }
    const r = Math.hypot(x, z) || 1, g = f + d / r; p.setX(i, x * g); p.setZ(i, z * g);
    uv.setXY(i, a / (Math.PI * 2) + 0.5, y / 0.62);
  }
  seamUV(uv, geo, SG, pts.length);
  if (o.neck || o.back || o.hem) clip(geo, o);
  geo.computeVertexNormals();
  FV.applyTorsoBump(geo, off, D);
  if (o.blend || o.legBlend) FV.Skin.blendTorso(ctx.rig, geo, D, o.blend || o.legBlend, !!o.legBlend);
  if (!o.phiLen) closeSeam(geo, SG, pts.length);
  const m = mesh(geo, o.mat || ctx.m(true)); m.scale.z = D; ctx.add('hips', m);
  // piping along the top edge / open fronts
  const at = (a, y, e) => { const r = R(y) + (e || 0), x = Math.sin(a) * r, z = Math.cos(a) * r * D; return new T.Vector3(x, y, z + FV.torsoBump(x, y, z, off)); };
  if (o.trim) {
    const pt = a => { let y = yTop; for (let i = 0; i < 3; i++) { const sx = Math.sin(a) * R(y), x = Math.abs(sx); y = yTop; if (o.neck && (Math.cos(a) > 0 || o.neck === 'one')) y = Math.min(y, NECK[o.neck](x, sx)); if (o.back && Math.cos(a) < 0) { const b = BACK[o.back](x), z = -Math.cos(a) * R(y); y = Math.min(y, lerp(o.neck ? Math.min(b, NECK[o.neck](R(y))) : b, b, smooth(0, 0.06, z))); } } return at(a, y, 0.0004); };
    const N = 120, a0 = o.phiStart || 0, sp = o.phiLen || Math.PI * 2, list = []; for (let i = 0; i < (o.phiLen ? N + 1 : N); i++) list.push(pt(a0 + sp * i / N));
    ctx.add('hips', mesh(new T.TubeGeometry(new T.CatmullRomCurve3(list, !o.phiLen, 'centripetal'), FV.Q(200, 60), o.trim, 6, !o.phiLen), o.mat || ctx.m(true)));
  }
  if (o.phiLen && !o.plain) for (const a of [o.phiStart + 0.004, o.phiStart + o.phiLen - 0.004]) { const l = []; for (let i = 0; i <= 24; i++) l.push(at(a, lerp(yBot, yTop, i / 24), 0.0003)); ctx.add('hips', mesh(new T.TubeGeometry(new T.CatmullRomCurve3(l), 60, 0.0038, 6), o.mat || ctx.m(true))); }
  return m;
}
const gs = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
/** atan2 wraps on the back seam; keep u monotonic along each lathe column. */
function seamUV(uv, geo, segs, rows) { for (let j = 0; j <= segs; j++) for (let i = 0; i < rows; i++) uv.setX(j * rows + i, j / segs); }
function closeSeam(geo, segs, rows) { const n = geo.attributes.normal, v = new T.Vector3(); for (let i = 0; i < rows; i++) { const a = i, b = segs * rows + i; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }

/** Open tube along -Y on a bone, y0 → y1. On limbs it becomes a skinned sweep that follows the joint. */
function tube(ctx, bone, y0, y1, r0, r1, material, segs = 24) {
  const len = Math.abs(y1 - y0); if (len < 0.002) return null;
  const K = FV.Skin, limb = /^(upper|fore|lower)(Arm|Leg)\.(L|R)$/.exec(bone);
  if (limb) {
    const arm = limb[2] === 'Arm', o = limb[1] === 'upper' ? 0 : arm ? S().arm.upperLen : S().leg.upperLen, a = o - Math.max(y0, y1), b = o - Math.min(y0, y1), ra = y0 > y1 ? r0 : r1, rb = y0 > y1 ? r1 : r0, body = arm ? K.armR : K.legR, c = crease(ctx) * 0.0022;
    const m = K.sweep(ctx.rig, arm ? 'arm' : 'leg', limb[3], a, b, (s, th) => Math.max(lerp(ra, rb, clamp01((s - a) / (b - a))), body(s) + 0.0025) + c * ridge(s * 85 + th * 2), material || ctx.m(true), { seg: segs, rim: 0.003 });
    ctx.add('root', m); return m;
  }
  const h = y1 < y0 ? y1 : y0, t = 0.0025, rb = y1 < y0 ? r1 : r0, rt = y1 < y0 ? r0 : r1; // thick rolled edges
  const prof = [[rb - t, h + 0.004], [rb, h], [lerp(rb, rt, 0.5), h + len / 2], [rt + t * 0.6, h + len - t], [rt, h + len], [rt - t * 1.6, h + len - t * 0.6], [rt - t * 1.4, h + len * 0.5]].map(([r, y]) => new T.Vector2(Math.max(0.001, r), y));
  const m = mesh(FV.Character.weld(new T.LatheGeometry(prof, 40)), material || ctx.m(true)); ctx.add(bone, m); return m;
}
function ring(ctx, bone, y, r, tubeR, material, depth = S().depthScale) {
  const m = mesh(new T.TorusGeometry(r, tubeR, 10, 64), material || ctx.m());
  m.rotation.x = Math.PI / 2; m.position.y = y; m.scale.y = depth; ctx.add(bone, m); return m;
}
/** Rounded plate w×h laid onto the front of the garment (pockets, plackets, panels). */
function plate(ctx, w, h, x, y, off, o = {}) {
  const t = o.t || 0.005, g = FV.Surf.rbox(w, h, t, Math.min(t * 0.48, 0.01), 2), long = h > 0.12 || w > 0.12;
  const geo = long ? new T.BoxGeometry(w, h, t, Math.max(1, Math.round(w / 0.02)), Math.max(1, Math.round(h / 0.02)), 1) : g; if (long) g.dispose();
  const p = geo.attributes.position, c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
  for (let i = 0; i < p.count; i++) { const X = p.getX(i) * c - p.getY(i) * s + x, Y = p.getX(i) * s + p.getY(i) * c + y; p.setXYZ(i, X, Y, frontZ(X, Y, off) + p.getZ(i) + t * 0.3); }
  flatUV(geo); geo.computeVertexNormals(); const m = mesh(geo, o.mat || ctx.m(true)); ctx.add('hips', m); return m;
}
/** Same texture scale and alignment as the garment underneath. */
function flatUV(g) { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.86 + 0.5, p.getY(i) / 0.62); }
/** Bevelled cloth shape from a polygon in the front plane, wrapped onto the garment (lapels, collar points). */
function cloth(ctx, poly, off, o = {}) {
  const sh = new T.Shape(poly.map(([x, y]) => new T.Vector2(x, y))), t = o.t || 0.004;
  const g = new T.ExtrudeGeometry(sh, { depth: t, bevelEnabled: true, bevelSize: 0.0018, bevelThickness: 0.0018, bevelSegments: 2, curveSegments: 6 }), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), roll = o.roll ? o.roll * clamp01((o.fold - Math.abs(x)) / 0.05) : 0; p.setZ(i, frontZ(x, Math.min(y, 0.47), off) + p.getZ(i) + 0.001 + roll - (y > 0.47 ? (y - 0.47) * 1.1 : 0)); }
  flatUV(g); g.computeVertexNormals(); const m = mesh(g, o.mat || ctx.m(true)); ctx.add('hips', m); return m;
}
/** Gathered frill (lathe band) hanging from y: radius r → r+flare over `drop`, with n waves. */
function frill(ctx, bone, y, r, drop, flare, n = 18, material, depth = S().depthScale) {
  const pts = []; n = Math.round(n);
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new T.Vector2(r + flare * t * t + 0.003, y - drop * (1 - t) * 0 - drop * t)); }
  pts.reverse();
  const g = new T.LatheGeometry(pts, 128), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), t = (y - p.getY(i)) / drop, f = 1 + (0.012 + 0.075 * t) * Math.sin(Math.atan2(x, z) * n);
    p.setX(i, x * f); p.setZ(i, z * f);
  }
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, p.getY(i) / 0.62);
  g.computeVertexNormals();
  const m = mesh(g, material || ctx.m(true)); m.scale.z = depth; ctx.add(bone, m); return m;
}

// ---------------------------------------------------------------- sleeves & legs
/** Sleeves covering `cov` m of arm from the shoulder, one continuous skinned form from the neck base.
 *  style: fitted|puff|bell|bishop|flutter|cap; off: garment offset. */
function sleeves(ctx, cov, off, o = {}) {
  const A = S().arm, K = FV.Skin, U = A.upperLen, style = o.style || 'fitted', c = o.quilt ? 0 : crease(ctx);
  cov = Math.min(cov * S().armK, U + A.foreLen + 0.004); const short = cov <= U, end = cov;
  const puffEnd = Math.min(cov, 0.13);
  for (const s of ['L', 'R']) {
    const R = (v, th) => {
      let r = K.armR(v) + off * lerp(0.55, 1, smooth(-0.1, 0.03, v));
      if (short) r += (style === 'flutter' ? 0.036 : style === 'bell' ? 0.03 : 0.006) * smooth(0, end, v) + (style === 'flutter' ? 0.006 * smooth(0, end, v) * Math.sin(th * 7) : 0);
      else { const f = clamp01((v - U) / A.foreLen); r = Math.max(r, lerp(A.upperR2, A.foreR2, f) + off);
        if (style === 'bishop') r += 0.03 * Math.sin(Math.PI * smooth(U * 0.5, end + 0.03, v)) ** 0.8 * smooth(U * 0.4, end, v);
        if (style === 'bell') r += 0.05 * smooth(U * 0.8, end, v) ** 1.5; }
      if (style === 'puff') { const b = Math.sin(Math.PI * smooth(-0.045, puffEnd, v)); r += 0.034 * Math.pow(Math.max(0, b), 0.6) * (1 + 0.07 * Math.sin(th * 9)); }
      if (o.quilt) r += o.quilt * Math.sqrt(Math.abs(Math.sin(v / 0.06 * Math.PI)));
      if (c) r += c * (0.0052 * gs(v, U, 0.045) * ridge(v * 118 + 1.6 * Math.sin(th)) * (0.35 + 0.65 * Math.max(0, Math.sin(th))) + (short ? 0 : 0.0042 * gs(v, end - 0.03, 0.035) * ridge(v * 135 + th)) + 0.0034 * gs(v, 0.05, 0.045) * ridge(v * 80 + th * 2));
      return r;
    };
    ctx.add('root', K.sweep(ctx.rig, 'arm', s, o.offShoulder ? 0.035 : -K.ARM_IN, end, R, ctx.m(true), { off, rim: 0.0036, seg: style === 'puff' || style === 'flutter' ? 44 : 26 }));
    const band = (v, e, t) => ring(ctx, (v <= U ? 'upperArm.' : 'foreArm.') + s, v <= U ? -v : U - v, K.armR(v) + off + e, t, null, 1);
    if (style === 'puff' && cov <= 0.14) band(end, 0.003, 0.0055);
    if (o.offShoulder) frill(ctx, 'upperArm.' + s, -0.025, A.upperR + off, 0.04, 0.02, 12, null, 1);
    if (style === 'bishop') band(end, 0.004, 0.0075);
    if (!short && style === 'fitted' && !o.quilt) band(end - 0.03, 0.001, 0.0018); // cuff seam
  }
}

/** Trouser/short legs covering `cov` m from the hip joint. o: wide, flare (below knee), taper, cuff. */
function legs(ctx, cov, off, o = {}) {
  const L = S().leg, K = FV.Skin, U = L.upperLen, wide = o.wide || 0, c = crease(ctx), short = cov * S().legK <= U;
  const end = Math.min(cov * S().legK, U + L.lowerLen - 0.018), fl = o.flare || 0, tp = o.taper || 0, slim = !wide && !fl && !tp;
  const base = v => { const f = clamp01((v - U) / L.lowerLen), line = v < U ? lerp(L.upperR, L.upperR2, clamp01(v / U)) * K.hipK(v) : lerp(L.upperR2, slim ? L.lowerR2 : L.lowerR, f);
    return Math.max(K.legR(v) + 0.003, line + off + wide * (v < U ? clamp01(v / U) : 1 + 0.5 * f) + (short ? (fl + 0.005) * smooth(0, end, v) : fl * f ** 1.6 - tp * (tp > 0.03 ? smooth(0, 1, f) : f))); };
  for (const s of ['L', 'R']) {
    const R = (v, th) => base(v) + c * (0.0056 * gs(v, U + 0.01, 0.05) * ridge(v * 112 + 1.5 * Math.sin(th)) * (0.3 + 0.7 * Math.max(0, -Math.sin(th))) + (short ? 0 : (slim ? 0.0062 : 0.0032) * gs(v, end - 0.035, 0.036) * ridge(v * 128 + th * 1.0)) + 0.004 * gs(v, 0.05, 0.05) * ridge(v * 74 + th * 2))
      + (wide > 0.02 || fl > 0.02 ? c * 0.006 * smooth(U * 0.4, end, v) * ridge(th * 3 + 0.6) : 0);
    ctx.add('root', K.sweep(ctx.rig, 'leg', s, -0.05, end, R, ctx.m(true), { off, rim: 0.0036, seg: 32, uvK: ctx.item && ctx.item.slot === 'legs' ? 2.6 : 1 }));
    const sx = s === 'L' ? 1 : -1, bone = v => (v <= U ? 'upperLeg.' : 'lowerLeg.') + s, at = v => (v <= U ? -v : U - v);
    if (crease(ctx)) ring(ctx, bone(end - 0.022), at(end - 0.022), base(end - 0.022) + 0.0012, 0.0014, null, 1); // hem stitch line
    if (o.cuff) ring(ctx, bone(end), at(end) + 0.012, base(end) + 0.002, o.cuff, null, 1);
    if (o.cargo) { const g = new T.Group(); g.position.set(sx * (base(0.24) + 0.008), -0.24, 0); g.add(mesh(FV.Surf.rbox(0.02, 0.095, 0.08, 0.008), ctx.m())); const f = mesh(FV.Surf.rbox(0.024, 0.032, 0.086, 0.006), ctx.m()); f.position.y = 0.04; g.add(f); ctx.add('upperLeg.' + s, g); }
    if (o.stripe) ctx.add('root', K.sweep(ctx.rig, 'leg', s, -0.02, end, (v, th) => base(v) + (Math.cos(th) > 0.965 ? 0.0065 : -0.012), MAT().fabric('matte', o.stripe), { seg: 48 }));
  }
}

// ---------------------------------------------------------------- details
function straps(ctx, wide = false, y = 0.43, sides = [1, -1]) {
  const top = S().shoulder.y + 0.026 + 0.0385;
  for (const sx of sides) {
    const x = sx * (wide ? 0.083 : 0.078), pts = [[x, y - 0.01, frontZ(x, y - 0.01, LAYER.top)], [x * 0.98, y + 0.03, frontZ(x, y + 0.03, LAYER.top)], [x * 0.97, top - 0.022, 0.05], [x * 0.94, top, 0.012], [x * 0.94, top - 0.004, -0.024], [x * 0.96, top - 0.04, -0.056], [x, y - 0.01, -(Math.sqrt((FV.torsoRadiusAt(y) + LAYER.top) ** 2 - x * x) * S().depthScale)]];
    const g = FV.Character.vtube(pts, () => (wide ? 0.0045 : 0.0034), 30, 8), p = g.attributes.position; // flattened band
    if (wide) for (let i = 0; i <= 30; i++) for (let j = 0; j <= 8; j++) { const k = i * 9 + j, a = p.getX(k) - pts[2][0]; p.setX(k, p.getX(k) + Math.sign(Math.cos(j / 8 * Math.PI * 2)) * 0.011 * Math.abs(Math.cos(j / 8 * Math.PI * 2))); }
    g.computeVertexNormals(); ctx.add('hips', mesh(g, ctx.m(true)));
  }
}
function halterStrap(ctx) { const r = ring(ctx, 'neck', 0.01, S().neck.r + 0.006, 0.007, null, 0.95); r.rotation.x = Math.PI / 2 - 0.35; }
/** Shirt collar: a rolled stand around the neck plus two shaped points. */
function neckRoll(ctx, r = 0.0065, off = 0.012) { const m = ring(ctx, 'neck', 0.008, S().neck.r + off, r, ctx.m(true), 0.95); m.rotation.x = Math.PI / 2 - 0.22; return m; }
function pointCollar(ctx, y = 0.475, off = 0.013) {
  foldCollar(ctx);
  for (const sx of [1, -1]) cloth(ctx, [[0.003, y + 0.004], [0.026, y + 0.024], [0.05, y + 0.02], [0.062, y - 0.032], [0.052, y - 0.045]].map(([x, v]) => [sx * x, v]), off + 0.013, { t: 0.0045 });
}
/** Fold-down collar around the neck, open at the front. */
function foldCollar(ctx) {
  const n = S().neck.r, g = new T.LatheGeometry([[n + 0.011, -0.012], [n + 0.0125, 0.024], [n + 0.0165, 0.029], [n + 0.0225, 0.024], [n + 0.039, -0.016], [n + 0.0365, -0.0185], [n + 0.018, 0.018]].map(([r, y]) => new T.Vector2(r, y)), 64, 0.3, Math.PI * 2 - 0.6);
  const m = mesh(FV.Character.weld(g), ctx.m(true)); m.scale.z = 0.95; m.rotation.x = 0.16; ctx.add('neck', m); return m;
}
function peterPan(ctx, y = 0.478, material) {
  neckRoll(ctx, 0.005);
  for (const sx of [1, -1]) { const pts = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * (0.62 + 1.0 * i / 14); pts.push([sx * (0.034 + Math.cos(a) * -0.032), y - 0.012 + Math.sin(a) * 0.027]); } cloth(ctx, pts.concat([[sx * 0.055, y + 0.018], [sx * 0.012, y + 0.012]]), off0(ctx), { t: 0.004, mat: material }); }
}
const off0 = () => LAYER.top + 0.014;
function standCollar(ctx, h = 0.035) { tube(ctx, 'neck', 0.01 + h * 0.5, -0.02, S().neck.r + 0.01, S().neck.r + 0.016, ctx.m(true)); }
function buttons(ctx, ys, off, xs = [0], material) {
  const m = material || MAT().hardware('gold');
  for (const y of ys) for (const x of xs) { const b = mesh(FV.Surf.turned([[0, -0.0022], [0.0072, -0.0022], [0.0078, 0.0006], [0.0062, 0.002], [0.0048, 0.0008], [0, 0.0008]], 18, false), m); b.rotation.x = Math.PI / 2; b.position.set(x, y, frontZ(x, y, off) + 0.0015); ctx.add('hips', b); }
}
function bow(ctx, bone, x, y, z, size = 1, material) {
  const m = material || ctx.m(), g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(size);
  for (const sx of [1, -1]) { const lg = new T.SphereGeometry(0.018, 24, 16), p = lg.attributes.position; // pinched, gathered loop
    for (let i = 0; i < p.count; i++) { const u = clamp01((p.getX(i) * sx + 0.018) / 0.036), w = 0.25 + 0.95 * u ** 0.8; p.setXYZ(i, p.getX(i) * 1.3, p.getY(i) * w * (1 + 0.1 * Math.sin(p.getZ(i) * 700)), p.getZ(i) * 0.5 * w); }
    lg.computeVertexNormals(); const l = mesh(lg, m); l.position.x = sx * 0.024; l.rotation.z = sx * 0.2; g.add(l);
    const t = mesh(FV.Surf.rbox(0.011, 0.042, 0.004, 0.0018, 2), m); t.position.set(sx * 0.01, -0.024, 0); t.rotation.z = sx * 0.32; g.add(t); }
  g.add(mesh(new T.SphereGeometry(0.008, 10, 8), m));
  ctx.add(bone, g); return g;
}
function lacing(ctx, y0, y1, off) {
  const m = MAT().fabric('matte', '#1d1a1f');
  for (let y = y0; y < y1; y += 0.026) for (const sx of [1, -1]) {
    const l = mesh(new T.BoxGeometry(0.05, 0.0025, 0.002), m); l.position.set(0, y + 0.013, frontZ(0, y + 0.013, off) + 0.002); l.rotation.z = sx * 0.48; ctx.add('hips', l);
  }
}
function pocket(ctx, x, y, off, w = 0.05, h = 0.055) { plate(ctx, w, h, x, y, off, { t: 0.006 }); plate(ctx, w + 0.004, 0.011, x, y + h / 2 - 0.004, off, { t: 0.009 }); }
/** Tailored lapels cut as real notch / peak / shawl shapes and rolled onto the chest. */
function lapels(ctx, off, kind = 'notch', y = 0.39, len = 0.17) {
  const lo = y - len * 0.75, hi = 0.468; neckRoll(ctx, 0.011, 0.026);
  for (const sx of [1, -1]) {
    const P = kind === 'shawl' ? [[0.034, lo], [0.062, lo + 0.05], [0.086, lo + 0.12], [0.084, hi - 0.01], [0.052, hi + 0.022], [0.034, hi]]
      : [[0.034, lo], [0.07, lo + 0.075], [kind === 'peak' ? 0.106 : 0.096, kind === 'peak' ? hi - 0.028 : hi - 0.05], [0.074, hi - 0.044], [0.046, hi], [0.036, hi - 0.03]];
    cloth(ctx, P.map(([x, v]) => [sx * x, v]), off + 0.007, { t: 0.0055 });
    if (kind !== 'shawl') cloth(ctx, [[0.072, hi - 0.038], [0.094, hi - 0.03], [0.088, hi + 0.004], [0.052, hi + 0.03], [0.036, hi + 0.012]].map(([x, v]) => [sx * x, v]), off + 0.012, { t: 0.0055 });
  }
}
function hood(ctx) { // slouched hood pooled behind the neck, with a rolled opening
  const g = new T.SphereGeometry(0.115, 48, 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.05 * Math.sin(Math.atan2(x, -z) * 5 + y * 40); p.setXYZ(i, x * 0.98 * k, y * 0.56 * k + 0.03 * Math.max(0, z / 0.115) - 0.02 * Math.abs(x / 0.115), z * 0.52 * k); }
  const h = mesh(FV.Character.weld(g), ctx.m(true)); h.position.set(0, -0.005, -0.082); ctx.add('neck', h);
  const c = FV.Character.vtube([[0.03, -0.05, 0.062], [0.066, -0.012, 0.03], [0.08, 0.022, -0.03], [0.05, 0.038, -0.082], [0, 0.044, -0.1], [-0.05, 0.038, -0.082], [-0.08, 0.022, -0.03], [-0.066, -0.012, 0.03], [-0.03, -0.05, 0.062]], t => 0.013 + 0.006 * Math.sin(Math.PI * t), 60, 12); ctx.add('neck', mesh(c, ctx.m(true)));
}
function belt(ctx, y, off, color = '#3d2f2a', kind = 'leather', buckle = 'gold', width = 0.012) {
  const R = FV.torsoRadiusAt(y) + off + 0.004, w = width * 1.15, bd = mesh(new T.LatheGeometry([[-0.004, -w], [0.003, -w], [0.005, -w * 0.8], [0.005, w * 0.8], [0.003, w], [-0.004, w]].map(([r, v]) => new T.Vector2(R + r, v)), 80), MAT().fabric(kind, color, 'solid', true)); bd.position.y = y; bd.scale.z = S().depthScale; ctx.add('hips', bd);
  if (buckle) { const b = mesh(new T.TorusGeometry(0.0155, 0.003, 8, 32), MAT().hardware(buckle)); b.scale.set(1.25, 1, 1); b.position.set(0, y, frontZ(0, y, off + 0.006) + 0.004); ctx.add('hips', b); }
}

// ---------------------------------------------------------------- heels & shoes (foot bone space)
const FOOT_Y = -0.044, TOE_Z = 0.185;
/** Foot pitch (rad, toes down) so the toe tip meets the ground for a given heel lift / platform. */
function heelPitch(lift, plat = 0) {
  if (lift <= 0) return 0;
  let lo = 0, hi = 1.2;
  for (let i = 0; i < 50; i++) { const a = (lo + hi) / 2; ((FOOT_Y - plat) * Math.cos(a) - TOE_Z * Math.sin(a) > -(0.04 + lift)) ? lo = a : hi = a; }
  return (lo + hi) / 2;
}
const TOES = {
  point: [[-0.035, 0.019], [-0.02, 0.025], [0.03, 0.026], [0.1, 0.033], [0.135, 0.031], [0.165, 0.018], [0.185, 0.002]],
  almond: [[-0.035, 0.02], [-0.02, 0.026], [0.03, 0.027], [0.1, 0.034], [0.14, 0.032], [0.172, 0.02], [0.186, 0.006]],
  round: [[-0.035, 0.021], [-0.02, 0.027], [0.03, 0.028], [0.1, 0.035], [0.14, 0.034], [0.168, 0.026], [0.184, 0.01]],
  square: [[-0.035, 0.021], [-0.02, 0.027], [0.03, 0.028], [0.1, 0.034], [0.15, 0.032], [0.178, 0.028], [0.186, 0.02]]
};
function halfW(toe, z) {
  const pts = TOES[toe] || TOES.round;
  if (z <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [z0, w0] = pts[i - 1], [z1, w1] = pts[i]; const t = (z - z0) / (z1 - z0); return w0 + (w1 - w0) * t * t * (3 - 2 * t); }
  return pts[pts.length - 1][1];
}
/** Shoe upper as a lofted U cross-section: open sides before `vamp`, closed toe box after. */
function shoeUpper(o) {
  const toe = o.toe || 'round', NZ = 26, NT = 18, z0 = -0.038, z1 = TOE_Z - 0.001;
  const H = z => z < 0 ? (o.counter ?? 0.044) - 0.008 * (z + 0.035) / 0.035 : z < o.vamp ? lerp(o.counter ?? 0.04, o.side ?? 0.024, z / o.vamp) : (o.box ?? 0.036) * (1 - (z - o.vamp) / (TOE_Z - o.vamp)) ** 1.2 + 0.004;
  const A = z => Math.PI * (0.55 + 0.45 * smooth(o.vamp - 0.04, o.vamp + 0.02, z));
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NZ; i++) {
    const z = z0 + (z1 - z0) * i / NZ, w = halfW(toe, z) + 0.002, h = H(z) * 1.16, a = A(z);
    for (let j = 0; j <= NT; j++) {
      const th = -a + 2 * a * j / NT;
      pos.push(w * Math.sin(th) * (Math.abs(th) > Math.PI / 2 ? 1.04 : 1), FOOT_Y - (o.plat || 0) * 0 + h * (1 - Math.cos(th)) / (1 - Math.cos(a)), z - (z < -0.02 ? 0.006 * (1 - Math.cos(th)) / 2 : 0));
      uv.push(j / NT, i / NZ);
    }
  }
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Sole plate (foot outline) of thickness `t` below FOOT_Y, optionally thicker at the toe (platform). */
function soleGeo(toe, t, frontT = t) {
  const sh = new T.Shape(), N = 24;
  for (let k = 0; k <= N; k++) { const z = -0.037 + (TOE_Z + 0.037) * k / N; const w = halfW(toe, z) + 0.004; k ? sh.lineTo(w, z) : sh.moveTo(w, z); }
  for (let k = N; k >= 0; k--) { const z = -0.037 + (TOE_Z + 0.037) * k / N; sh.lineTo(-(halfW(toe, z) + 0.004), z); }
  const g = new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: 4 });
  g.rotateX(Math.PI / 2); // shape y → z (forward), extrusion → -y
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); const th = lerp(t, frontT, smooth(0.0, 0.08, z)); p.setY(i, FOOT_Y + 0.001 + y * th); }
  g.computeVertexNormals();
  return g;
}
/** Heel column (stiletto/block/kitten) or wedge, vertical in WORLD space once the foot is pitched. */
function heelGeo(kind, lift, plat) {
  const a = heelPitch(lift, plat), G = -(0.04 + lift), d = new T.Vector3(0, -Math.cos(a), Math.sin(a));
  const yw = (y, z) => y * Math.cos(a) - z * Math.sin(a);
  if (kind === 'wedge') {
    const sh = new T.Shape(), top = FOOT_Y - 0.004;
    const zs = [-0.036, 0.0, 0.05, 0.1, 0.125];
    sh.moveTo(top, zs[0]);
    for (const z of zs) sh.lineTo(top, z);
    for (const z of zs.slice().reverse()) sh.lineTo((G + z * Math.sin(a)) / Math.cos(a), z + (z > 0.11 ? 0 : 0));
    const g = new T.ExtrudeGeometry(sh, { depth: 0.046, bevelEnabled: false });
    // shape (x=y_foot, y=z_foot) → mesh (y, z); extrude along x (width)
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const sx = p.getX(i), sy = p.getY(i), sz = p.getZ(i); p.setXYZ(i, sz - 0.023, sx, sy); }
    g.computeVertexNormals(); return g;
  }
  const S0 = new T.Vector3(0, FOOT_Y - 0.004, kind === 'block' ? -0.016 : -0.019);
  const L = yw(S0.y, S0.z) - G;
  const prof = kind === 'block' ? [[0, 0.016], [1, 0.013]] : kind === 'kitten' ? [[0, 0.009], [0.4, 0.005], [1, 0.0042]] : [[0, 0.0105], [0.25, 0.0062], [0.85, 0.0034], [1, 0.0036]];
  const seg = kind === 'block' ? 4 : 14, pos = [], idx = [];
  prof.forEach(([t, r], k) => { const c = S0.clone().addScaledVector(d, L * t); for (let s = 0; s < seg; s++) { const an = 2 * Math.PI * s / seg + (seg === 4 ? Math.PI / 4 : 0); pos.push(c.x + r * Math.cos(an) * (seg === 4 ? 1.4 : 1), c.y, c.z + r * 1.25 * Math.sin(an)); } });
  for (let k = 0; k < prof.length - 1; k++) for (let s = 0; s < seg; s++) { const a0 = k * seg + s, a1 = k * seg + (s + 1) % seg; idx.push(a0, a1, a0 + seg, a1, a1 + seg, a0 + seg); }
  const base = (prof.length - 1) * seg; for (let s = 1; s < seg - 1; s++) idx.push(base, base + s + 1, base + s);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}

/** Generic shoe. p: style (closed|sandal|mule|slide|mary|slingback), toe, vamp, heel {kind,lift}, plat, sole, counter, box,
 *  laces, bow, strap, buckle, boot (shaft height), shaftR, cuff (shearling), lug. */
/** Five-petal blossom facing +z. */
function blossom(r, m, heart = '#f0c987') {
  const g = new T.Group();
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, p = mesh(new T.SphereGeometry(r * 0.62, 12, 9), m); p.scale.set(0.8, 1, 0.42); p.position.set(Math.sin(a) * r * 0.62, Math.cos(a) * r * 0.62, 0); p.rotation.set(-0.35 * Math.cos(a), 0.35 * Math.sin(a), -a); g.add(p); }
  const c = mesh(new T.SphereGeometry(r * 0.3, 10, 8), MAT().fabric('matte', heart)); c.position.z = r * 0.16; g.add(c); return g;
}
/** Smooth sock foot: covers toes, heel and ankle. */
function sockFoot(ctx, s, hide) {
  if (hide) ctx.hide('feet'); const o = (r, y, z, a, b, c, rx = 0) => { const m = mesh(new T.SphereGeometry(r, 26, 18), ctx.m(true)); m.scale.set(a, b, c); m.position.set(0, y, z); m.rotation.x = rx; ctx.add('foot.' + s, m); };
  o(0.0365, -0.0145, 0.066, 0.98, 0.7, 2.45, 0.09); o(0.036, -0.012, -0.004, 0.9, 0.95, 1); o(0.0355, 0.004, 0.014, 0.93, 0.85, 1.15);
}
/** Diagonal cross-body strap: right shoulder → left hip, all the way round. */
function sash(ctx, end, t, mat) {
  const o = LAYER.top + 0.012, f = (x, y) => [x, y, frontZ(Math.abs(x), y, o)], b = (x, y) => { const p = f(x, y); return [x, y, -(p[2] - FV.torsoBump(x, y, 1, 1)) - 0.004]; };
  const y = k => lerp(0.44, end, k), X = k => lerp(-0.062, 0.128, k), ks = [0, 0.25, 0.5, 0.75], e = FV.torsoRadiusAt(end) + o + 0.004, pts = [[-0.076, 0.522, 0.0], ...ks.map(k => f(X(k), y(k))), [e, end - 0.012, 0], ...ks.slice().reverse().map(k => b(X(k), y(k)))];
  ctx.add('hips', mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q)), true, 'centripetal'), 120, t, 8, true), mat));
}
/** Fills the shoe opening: bare instep and ankle, or the soft ankle of a boot in the shoe's own material. */
function instep(ctx, boot) {
  for (const s of ['L', 'R']) { const m = mesh(new T.SphereGeometry(0.03, 24, 16), boot ? ctx.m(true) : FV.Character.skinMat(S().look.skin)); if (boot) { m.scale.set(1.14, 1.35, 1.35); m.position.set(0, 0.002, 0.012); } else { m.scale.set(0.8, 0.82, 1.7); m.position.set(0, -0.012, 0.022); } ctx.add('foot.' + s, m);
    if (!boot) { const f = mesh(new T.SphereGeometry(0.03, 24, 16), m.material); f.scale.set(0.82, 0.5, 2.0); f.position.set(0, -0.021, 0.058); f.rotation.x = 0.1; ctx.add('foot.' + s, f); } }
}
function shoe(ctx, p) {
  const lift = p.heel ? p.heel.lift : 0, plat = p.plat || 0, solT = p.sole || 0.006;
  ctx.lift(lift, plat);
  const soleM = p.soleColor ? MAT().fabric(p.lug ? 'rubber' : 'matte', p.soleColor) : ctx.m();
  const open = ['sandal', 'slide'].includes(p.style);
  if (!open) ctx.hide('feet');
  if (!open) instep(ctx, p.boot);
  for (const s of ['L', 'R']) {
    const bone = 'foot.' + s, mir = s === 'R' ? -1 : 1;
    const g = new T.Group(); g.scale.x = mir; // mirrored shoes (double-sided materials avoid winding issues)
    if (!open) {
      const up = shoeUpper({ toe: p.toe, vamp: p.vamp ?? (p.style === 'mule' ? 0.07 : 0.085), counter: p.style === 'mule' ? 0.004 : p.counter, side: p.side, box: p.box });
      g.add(mesh(up, ctx.m(true)));
    }
    g.add(mesh(soleGeo(p.toe, solT + (plat ? 0.004 : 0), solT + plat), soleM));
    if (p.heel && p.heel.kind) g.add(mesh(heelGeo(p.heel.kind, lift, plat), p.heel.kind === 'wedge' && p.wedgeColor ? MAT().fabric('straw', p.wedgeColor) : soleM));
    if (open) { // sandal straps over the instep (+ ankle strap)
      for (const [z, h] of [[0.116, 1.12], [0.06, 1.55]]) { const st = mesh(new T.TorusGeometry(0.0335, 0.0042, 8, 28, Math.PI), ctx.m(true)); st.position.set(0, FOOT_Y + 0.002, z); st.scale.set(1, h, p.style === 'slide' ? 3.4 : 2); g.add(st); }
      if (p.style === 'sandal') { const a = mesh(new T.TorusGeometry(0.031, 0.0035, 5, 22), ctx.m()); a.rotation.x = Math.PI / 2; a.position.set(0, 0.005, -0.005); g.add(a); }
    }
    if (p.style === 'mary' || p.strap) { const st = mesh(new T.TorusGeometry(0.03, 0.0035, 5, 16, Math.PI), ctx.m(true)); st.position.set(0, FOOT_Y + 0.008, 0.035); st.scale.set(1.05, 1.15, 1); g.add(st); }
    if (p.style === 'slingback') { const st = mesh(new T.TorusGeometry(0.024, 0.003, 5, 16, Math.PI), ctx.m(true)); st.rotation.set(Math.PI / 2 + 0.5, 0, Math.PI / 2); st.position.set(0, -0.012, -0.03); g.add(st); }
    if (p.laces) for (let i = 0; i < 4; i++) { const l = mesh(new T.BoxGeometry(0.026, 0.0025, 0.004), MAT().fabric('cotton', p.laces)); l.position.set(0, FOOT_Y + (p.box ?? 0.036) + 0.004 - i * 0.002, 0.035 + i * 0.018); l.rotation.x = 0.15; g.add(l); }
    if (p.bow) { const b = bow(ctx, bone, 0, FOOT_Y + (p.box ?? 0.03) + 0.002, 0.1, 0.55); b.parent.remove(b); g.add(b); }
    if (p.buckle) { const b = mesh(new T.BoxGeometry(0.018, 0.012, 0.003), MAT().hardware(p.buckle)); b.position.set(0, FOOT_Y + (p.box ?? 0.034) - 0.004, 0.09); b.rotation.x = -0.5; g.add(b); }
    if (p.style === 'loafer') { const b = mesh(new T.BoxGeometry(0.05, 0.006, 0.02), ctx.m()); b.position.set(0, FOOT_Y + (p.box ?? 0.036) - 0.002, 0.075); b.rotation.x = -0.35; g.add(b); }
    ctx.add(bone, g);
    if (p.boot) { // shaft on the lower leg
      const L = S().leg, h = p.boot * S().legK, r0 = lerp(L.lowerR2, L.lowerR, Math.min(1, h / L.lowerLen)) + (p.shaftR || 0.012);
      tube(ctx, 'lowerLeg.' + s, -L.lowerLen + h, -L.lowerLen - 0.004, r0, L.lowerR2 + 0.003 + (p.shaftR || 0) * 0.3, ctx.m(true));
      if (p.cuff) ring(ctx, 'lowerLeg.' + s, -L.lowerLen + h, r0 + 0.004, p.cuff, MAT().fabric('fur', '#efe6d8'), 1);
      if (p.slouch) for (let k = 1; k < 4; k++) ring(ctx, 'lowerLeg.' + s, -L.lowerLen + h * k / 4, lerp(L.lowerR2, L.lowerR, h * k / 4 / L.lowerLen) + 0.014, 0.004, null, 1);
    }
  }
}

// ---------------------------------------------------------------- eyewear
const LENS = {
  oval: t => [Math.cos(t) * 1.15, Math.sin(t) * 0.82],
  round: t => [Math.cos(t), Math.sin(t)],
  cateye: t => { const x = Math.cos(t) * 1.2, y = Math.sin(t) * 0.75; return [x, y + (x > 0.3 && y > 0 ? 0.35 * (x - 0.3) : 0)]; },
  aviator: t => { const x = Math.cos(t) * 1.15, y = Math.sin(t); return [x, y > 0 ? y * 0.7 : y * 1.05 - 0.15 * Math.max(0, -x)]; },
  rect: t => { const c = Math.cos(t), s = Math.sin(t), k = 1 / Math.max(Math.abs(c) / 1.25, Math.abs(s) / 0.72); return [c * k * 0.96, s * k * 0.96]; },
  square: t => { const c = Math.cos(t), s = Math.sin(t), k = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.85; return [c * k * 1.05, s * k * 0.95]; },
  heart: t => { const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); return [x / 15, y / 15 + 0.1]; },
  hex: t => { const k = Math.cos(Math.PI / 6) / Math.cos(((t % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6); return [Math.cos(t) * k * 1.08, Math.sin(t) * k]; },
  tiny: t => [Math.cos(t) * 1.25, Math.sin(t) * 0.55]
};
function glasses(ctx, p) {
  const F = S().face, g = new T.Group(), frame = ctx.m(), sz = (p.size || 0.024) * 1.22;
  const lens = p.dark ? FV.Character.plain(p.tint || '#1b1b22', 0.08, { metalness: 0.3, transparent: true, opacity: 0.82 }) : FV.Character.plain('#e8f2f6', 0.05, { transparent: true, opacity: 0.16, depthWrite: false });
  if (p.shield) {
    const geo = new T.CylinderGeometry(0.13, 0.13, 0.05, 40, 1, true, -0.85, 1.7);
    const sh = mesh(geo, lens, false); sh.position.set(0, F.eyeY + 0.002, FV.Character.headSurfaceZ(0, F.eyeY) - 0.105); g.add(sh);
    const top = mesh(new T.CylinderGeometry(0.131, 0.131, 0.004, 40, 1, true, -0.85, 1.7), frame); top.position.copy(sh.position); top.position.y += 0.025; g.add(top);
  } else for (const sx of [1, -1]) {
    const x = sx * F.eyeX, z = FV.Character.headSurfaceZ(x, F.eyeY) + 0.0185, f = LENS[p.shape] || LENS.oval;
    const pts = [], shp = new T.Shape();
    for (let i = 0; i < 48; i++) { let [lx, ly] = f(i / 48 * Math.PI * 2); lx *= sx; pts.push(new T.Vector3(lx * sz, ly * sz, 0)); i ? shp.lineTo(lx * sz, ly * sz) : shp.moveTo(lx * sz, ly * sz); }
    const lg = new T.Group(); lg.position.set(x, F.eyeY, z); lg.rotation.y = sx * 0.12; g.add(lg);
    if (!p.rimless) lg.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 64, p.frameT || 0.0028, 6, true), frame));
    if (p.browline) { const b = mesh(new T.BoxGeometry(sz * 2.2, sz * 0.35, 0.005), frame); b.position.y = sz * 0.55; lg.add(b); }
    lg.add(mesh(new T.ShapeGeometry(shp), lens, false));
    const ex = F.earX + 0.007; g.add(mesh(FV.Character.vtube([[x + sx * sz * 0.98, F.eyeY + sz * 0.25, z - 0.004], [sx * (ex - 0.003), F.eyeY + sz * 0.25, z * 0.45], [sx * ex, F.eyeY + 0.004, -0.004], [sx * (ex - 0.004), F.eyeY - 0.018, -0.024]], () => 0.0021, 30, 7), frame));
  }
  if (!p.shield) { const br = mesh(new T.TorusGeometry(0.012, 0.0025, 4, 10, Math.PI), frame); br.position.set(0, F.eyeY + 0.006, FV.Character.headSurfaceZ(0, F.eyeY) + 0.012); g.add(br); }
  ctx.add('headC', g);
}

// ---------------------------------------------------------------- builders
const sheer = ctx => !!(FV.MATERIALS[ctx.matKey] || {}).opacity;
/** Opaque satin in the garment colour: bodice/underlayer for sheer and tulle pieces. */
const lining = ctx => MAT().fabric('satin', ctx.color, 'solid', true);
const B = {
  // ---- TOPS: one parametric builder covers tees, tanks, blouses, shirts, knits, corsets, hoodies…
  top(ctx, p) {
    const off = LAYER.top + (p.fit || 0), neck = p.neck || 'crew';
    let yTop = p.strapless ? 0.405 : p.sleeve || neck === 'turtle' || neck === 'mock' || p.collar ? (p.offShoulder ? 0.49 : 0.503) : (p.yTop || 0.44);
    if (neck === 'halter') yTop = 0.47;
    const hem = legY(p.hem ?? -0.03);
    // short tops are worn tucked in; longer, ribbed or detailed hems hang over the waistband
    const plain = !(p.babydoll || p.rib || p.tie || p.peplum || p.ruffleHem || p.quilt || p.hood || p.hemFn || p.drape), tuck = p.tuck || (plain && hem < 0.1 && hem > -0.06);
    const over = tuck ? y => -(off - 0.0045) * smooth(0.19, 0.15, y) + 0.005 * gs(y, 0.2, 0.022) : hem < 0.13 ? y => 0.009 * smooth(0.2, 0.13, y) : null;
    const babydoll = p.babydoll ? (y, t) => p.babydoll * smooth(0.33, hem, y) : null;
    shell(ctx, yTop, hem, off, { neck: ['crew', 'turtle', 'mock', 'high'].includes(neck) ? null : neck, back: p.back, blend: p.sleeve && !p.strapless ? off : 0, tuck, plain: tuck, shape: (y, t) => (babydoll ? babydoll(y, t) : 0) + (over ? over(y) : 0), wave: p.drape ? { n: 10, amp: 0.03, from: 0.3 } : null, quilt: p.quilt, hem: p.hemFn, legs: hem < -0.07, trim: p.inner ? 0 : neck === 'crew' ? 0.0052 : 0.0034 });
    if (p.strapless) ring(ctx, 'hips', 0.405, FV.torsoRadiusAt(0.405) + off + 0.002, 0.006);
    else if (neck === 'halter') halterStrap(ctx);
    else if (!p.sleeve) straps(ctx, p.straps === 'wide', Math.min(yTop, 0.43), neck === 'one' ? [1] : undefined);
    if (p.sleeve) sleeves(ctx, p.sleeve, off + 0.002 + (p.fit || 0) * 0.6, { style: p.sleeveStyle, offShoulder: p.offShoulder, quilt: p.quilt });
    if (neck === 'turtle') { tube(ctx, 'neck', 0.07, -0.03, S().neck.r + 0.014, S().neck.r + 0.02, ctx.m(true)); ring(ctx, 'neck', 0.068, S().neck.r + 0.014, 0.008, null, 1); }
    if (neck === 'mock') standCollar(ctx, 0.03);
    if (neck === 'cowl') for (let i = 0; i < 3; i++) ring(ctx, 'hips', 0.45 - i * 0.022, 0.085 + i * 0.006, 0.006).rotation.x = Math.PI / 2 + 0.6;
    if (p.collar === 'point') pointCollar(ctx);
    if (p.collar === 'peter') peterPan(ctx, 0.478, p.collarColor ? MAT().fabric('cotton', p.collarColor, 'solid', true) : null);
    if (p.collar === 'sailor') { const c = mesh(new T.BoxGeometry(0.2, 0.15, 0.004), p.collarColor ? MAT().fabric('cotton', p.collarColor, 'solid', true) : ctx.m(true)); c.position.set(0, 0.42, -frontZ(0, 0.42, off) - 0.004); c.rotation.x = -0.15; ctx.add('hips', c); pointCollar(ctx); }
    if (p.collar === 'ruffle') frill(ctx, 'neck', 0.0, S().neck.r + 0.012, 0.03, 0.025, 16, null, 0.95);
    if (p.collar === 'bow') bow(ctx, 'hips', 0, 0.46, frontZ(0, 0.46, off) + 0.012, 1.3);
    if (p.hood) hood(ctx);
    if (p.buttons) buttons(ctx, Array.from({ length: p.buttons }, (_, i) => 0.44 - i * (0.44 - Math.max(hem, tuck ? 0.13 : 0.02)) / p.buttons), off, [0], p.btnMat ? MAT().hardware(p.btnMat) : null);
    if (p.placket) { const b = p.placket === 'short' ? 0.33 : Math.max(hem, tuck ? 0.17 : 0); plate(ctx, 0.024, 0.45 - b, 0, (0.45 + b) / 2, off, { t: 0.005 }); }
    if (p.pocket) pocket(ctx, 0.06, 0.33, off, 0.045, 0.05);
    if (p.kangaroo) { cloth(ctx, [[-0.082, 0.028], [0.082, 0.028], [0.082, 0.06], [0.056, 0.112], [-0.056, 0.112], [-0.082, 0.06]], off + 0.004, { t: 0.005 }); for (const sx of [1, -1]) ctx.add('hips', mesh(FV.Character.vtube([[sx * 0.022, 0.455, frontZ(0.022, 0.455, off) + 0.008], [sx * 0.026, 0.4, frontZ(0.026, 0.4, off) + 0.006], [sx * 0.024, 0.33, frontZ(0.024, 0.33, off) + 0.006]], () => 0.0034, 14, 7), MAT().fabric('cotton', '#f4f1ea'))); }
    if (p.lacing) lacing(ctx, 0.12, 0.38, off);
    if (p.bow) bow(ctx, 'hips', 0, p.bow, frontZ(0, p.bow, off) + 0.01, 1);
    if (p.peplum) frill(ctx, 'hips', 0.16, FV.torsoRadiusAt(0.16) + off, 0.09, 0.04, 14);
    if (p.ruffleHem) frill(ctx, 'hips', hem + 0.02, FV.torsoRadiusAt(hem + 0.02) + off + 0.002, 0.05, 0.03, 18);
    if (p.rib) ring(ctx, 'hips', hem + 0.01, FV.torsoRadiusAt(hem + 0.01) + off + 0.002, 0.009);
    if (p.cuffRib) for (const s of ['L', 'R']) ring(ctx, 'foreArm.' + s, -S().arm.foreLen + 0.02, S().arm.foreR2 + off + 0.006, 0.008, null, 1);
    if (p.tie) for (const sx of [1, -1]) { const t = mesh(FV.Surf.rbox(0.03, 0.07, 0.008, 0.0038), ctx.m()); t.position.set(sx * 0.022, hem - 0.02, frontZ(0, hem, off) + 0.01); t.rotation.z = sx * 0.35; ctx.add('hips', t); }
    if (p.zip) { plate(ctx, 0.007, 0.42, 0, 0.25, off, { t: 0.004, mat: MAT().hardware('silver') }); }
    if (p.belt) belt(ctx, p.belt, off, p.beltColor, 'leather', p.buckle ?? 'gold');
    if (p.cutout) { const pts = Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * 6.283) * 0.03, 0.2 + Math.sin(i / 28 * 6.283) * 0.03]); cloth(ctx, pts, off, { t: 0.0005, mat: FV.Character.skinMat(S().look.skin) }); ctx.add('hips', mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, frontZ(x, y, off) + 0.003)), true), 48, 0.0032, 6, true), ctx.m())); }
    if (p.panel) { plate(ctx, 0.17, 0.2, 0, 0.3, off, { mat: MAT().fabric(p.panel[1] || 'satin', p.panel[0]) }); }
  },

  // ---- BOTTOMS
  pants(ctx, p) {
    const off = Math.max(0.0085, LAYER.bottom + (p.fit || 0)), top = p.waist ?? 0.13;
    shell(ctx, top, -0.1, off + 0.001, { legBlend: off });
    legs(ctx, p.cov ?? 0.8, off, p);
    ring(ctx, 'hips', top, FV.torsoRadiusAt(top) + off + 0.004, p.paperbag ? 0.004 : 0.0065);
    if (p.paperbag) frill(ctx, 'hips', top + 0.03, FV.torsoRadiusAt(top) + off + 0.004, 0.035, 0.01, 22);
    if (p.belt) belt(ctx, top - 0.012, off + 0.003, p.beltColor, 'leather', p.buckle ?? 'gold');
    if (p.pleat) for (const sx of [1, -1]) { plate(ctx, 0.004, 0.16, sx * 0.055, top - 0.09, off + 0.001, { t: 0.004 }); }
    if (p.fly || ctx.matKey === 'denim') { // stitched fly, front pocket openings, belt loops
      const st = MAT().fabric('matte', ctx.matKey === 'denim' ? '#c98d4a' : '#' + new T.Color(ctx.color).multiplyScalar(0.6).getHexString()), o2 = off + 0.0035;
      const line = pts => ctx.add('hips', mesh(FV.Character.vtube(pts.map(([x, y]) => [x, y, frontZ(x, y, o2) + 0.0006]), () => 0.0011, 24, 5), st, false));
      line([[0.018, top - 0.012], [0.018, top - 0.07], [0.012, top - 0.09], [0, top - 0.1]]);
      for (const sx of [1, -1]) { line([[sx * 0.058, top - 0.014], [sx * 0.066, top - 0.045], [sx * 0.092, top - 0.062], [sx * 0.115, top - 0.064]]); plate(ctx, 0.009, 0.034, sx * 0.062, top - 0.004, off + 0.005, { t: 0.004 }); }
    }
    if (p.fly) buttons(ctx, [top - 0.015], off + 0.004, [0], MAT().hardware(p.fly));
  },
  skirt(ctx, p) {
    const off = LAYER.bottom + (p.fit || 0), top = p.waist ?? 0.14, len = top - legY(top - p.len), kind = p.kind || 'a';
    ctx.skirt && ctx.skirt();
    const o = { legs: true, flare: p.flare || 0, pleats: p.pleats, segs: p.pleats ? Math.max(96, Math.round(p.pleats) * 10) : kind === 'slit' ? 300 : 120, taper: kind === 'bubble' };
    if (kind === 'pencil') o.shape = (y) => -0.025 * smooth(-0.1, top - len, y);
    if (kind === 'mermaid') o.shape = (y) => -0.022 * smooth(-0.1, top - len * 0.7, y) + 0.09 * smooth(top - len * 0.7, top - len, y) ** 1.6;
    if (kind === 'bubble') o.shape = (y) => { const u = (top - y) / len; return 0.062 * Math.sin(Math.PI * clamp01(u) ** 1.25) ** 0.8 + 0.006; };
    if (kind === 'wrap' || kind === 'asym') o.hem = a => top - len + (kind === 'wrap' ? 0.1 : 0.18) * smooth(-1.2, 1.4, a) * (kind === 'wrap' ? Math.max(0, Math.cos(a)) : 1);
    if (kind === 'highlow') o.hem = a => top - len + 0.2 * Math.max(0, Math.cos(a)) ** 2;
    if (kind === 'slit') o.hem = a => top - len + (Math.abs(a - 0.6) < 0.07 ? len * 0.55 * (1 - Math.abs(a - 0.6) / 0.07) : 0);
    if (kind === 'circle') o.wave = { n: 9, amp: 0.06, from: top - 0.08 };
    if (kind === 'tiered') {
      const n = p.tiers || 3, h = len / n;
      for (let i = 0; i < n; i++) shell(ctx, top - i * h + (i ? 0.01 : 0), top - (i + 1) * h, off + i * 0.006, { legs: true, flare: (p.flare || 0.05) * (i + 1) / n, wave: { n: 14 + i * 4, amp: 0.035, from: top - i * h } });
    } else if (kind === 'tulle') {
      for (let i = 0; i < 3; i++) shell(ctx, top, top - len + i * 0.02, off + i * 0.012, { legs: true, flare: (p.flare || 0.16) * (1 - i * 0.2), wave: { n: 11 + i * 3, amp: 0.04, from: top - 0.06 }, mat: i ? ctx.m(true) : lining(ctx) });
    } else shell(ctx, top, top - len, off, o);
    if (sheer(ctx) && kind !== 'tulle') shell(ctx, top, top - Math.min(len, 0.42), off - 0.002, { legs: true, flare: (p.flare || 0) * 0.6, mat: lining(ctx), plain: true }); // modesty slip under sheer fabric
    ring(ctx, 'hips', top, FV.torsoRadiusAt(top) + off + 0.003, 0.0065);
    if (p.ruffleHem) frill(ctx, 'hips', top - len + 0.03, baseR(top - len) + off + (p.flare || 0) + 0.004, 0.05, 0.03, 20, null);
    if (p.buttons) buttons(ctx, Array.from({ length: p.buttons }, (_, i) => top - 0.03 - i * 0.05), off + 0.004);
    if (p.belt) belt(ctx, top - 0.01, off, p.beltColor, 'leather', p.buckle ?? 'gold');
    if (p.bow) bow(ctx, 'hips', 0.06, top - 0.01, frontZ(0.06, top, off) + 0.01, 1);
  },

  // ---- DRESSES: bodice (top) + skirt
  dress(ctx, p) {
    const waist = p.waist ?? 0.13;
    B.top(sheer(ctx) ? Object.assign({}, ctx, { m: () => lining(ctx) }) : ctx, Object.assign({}, p, { hem: waist - 0.02, tuck: true, rib: false, belt: null, buttons: null, ruffleHem: false, peplum: false, babydoll: null }));
    if (p.column) B.skirt(ctx, { len: p.len, waist: waist + 0.01, kind: 'pencil', fit: (p.fit || 0) + 0.004 });
    else B.skirt(ctx, { len: p.len, waist: waist + 0.01, kind: p.kind || 'a', flare: p.flare, pleats: p.pleats, tiers: p.tiers, ruffleHem: p.ruffleHem, fit: (p.fit || 0) + 0.004 });
    if (p.belt) belt(ctx, waist, LAYER.top + 0.004, p.beltColor, 'leather', p.buckle ?? 'gold');
    if (p.sash) ring(ctx, 'hips', waist + 0.02, FV.torsoRadiusAt(waist + 0.02) + LAYER.top + 0.006, 0.016, MAT().fabric('satin', p.sash));
    if (p.buttons) buttons(ctx, Array.from({ length: p.buttons }, (_, i) => 0.43 - i * 0.06), LAYER.top);
  },

  // ---- OUTERWEAR
  jacket(ctx, p) {
    const off = LAYER.outer + (p.puff || 0), yBot = legY(-0.05 - (p.len ?? 0.1)), gap = p.closed ? 0 : (p.gap ?? 0.26);
    ctx.skirt && ctx.skirt();
    shell(ctx, 0.47, yBot, off, { blend: p.vest ? 0 : off, trim: 0.0045, legs: yBot < -0.07, flare: p.flare || 0, phiStart: gap, phiLen: Math.PI * 2 - gap * 2, quilt: p.quilt, neck: p.vneck ? 'v' : undefined });
    if (!p.vest) sleeves(ctx, p.sleeve ?? 0.52, 0.026 + (p.puff || 0) * 1.5, { style: p.sleeveStyle, quilt: p.quilt });
    else for (const s of ['L', 'R']) ctx.add('root', FV.Skin.sweep(ctx.rig, 'arm', s, -FV.Skin.ARM_IN, 0.004, v => FV.Skin.armR(v) + off * 0.62, ctx.m(true), { rim: 0.005 }));
    if (p.band) { ring(ctx, 'hips', yBot, baseR(yBot) + off, 0.014); if (!p.vest) for (const s of ['L', 'R']) ring(ctx, 'foreArm.' + s, -S().arm.foreLen * 0.95, S().arm.foreR2 + 0.03, 0.01, null, 1); }
    if (p.lapels) lapels(ctx, off, p.lapels);
    if (p.collar === 'stand') standCollar(ctx, 0.05);
    if (p.collar === 'point') pointCollar(ctx, 0.47, off);
    if (p.collar === 'fur') ring(ctx, 'hips', 0.465, 0.1, 0.03, MAT().fabric('fur', p.furColor || '#efe6d8'));
    if (p.hood) hood(ctx);
    if (p.belt) belt(ctx, 0.17, off, p.beltColor || null, p.beltColor ? 'leather' : 'cotton', p.buckle ?? null, 0.014);
    if (p.buttons) { const rows = p.double ? [-0.045, 0.045] : [gap > 0.2 ? 0.05 : 0]; buttons(ctx, Array.from({ length: p.buttons }, (_, i) => 0.33 - i * 0.07), off + 0.002, rows, MAT().hardware(p.btn || 'gold')); }
    if (p.pockets) for (const sx of [1, -1]) pocket(ctx, sx * 0.085, 0.05, off, 0.06, 0.04);
    if (p.zip) { plate(ctx, 0.007, 0.46, 0.046, 0.2, off, { t: 0.005, rot: 0.06, mat: MAT().hardware('silver') }); }
    if (p.cape) { const c = shell(ctx, 0.47, 0.12, off + 0.03, { flare: 0, shape: (y, t) => 0.14 * t ** 1.3 }); c.position.y = 0; }
    if (p.fringe) for (let i = -6; i <= 6; i++) { const f = mesh(new T.BoxGeometry(0.004, 0.06, 0.002), ctx.m()); const a = i * 0.18; f.position.set(Math.sin(a) * 0.17, yBot - 0.02, Math.cos(a) * 0.12); ctx.add('hips', f); }
  },

  // ---- SHOES
  shoe,
  glbshoe(ctx, p) { // Blender-authored shoe with procedural fallback
    if (!ctx.glb(p.model, 'foot.L', { mirror: 'foot.R' })) return B.shoe(ctx, p.fallback);
    ctx.lift(p.lift, 0); ctx.hide('feet'); if (/heel|flat|pump/.test(p.model)) instep(ctx);
  },

  // ---- HEADWEAR (hat socket follows hair volume)
  beret(ctx) { const b = mesh(new T.SphereGeometry(0.14, 32, 16), ctx.m()); b.scale.set(1.08, 0.36, 1.08); b.position.set(-0.012, 0.115, -0.01); b.rotation.z = 0.22; ctx.add('hat', b);
    const st = mesh(new T.CylinderGeometry(0.004, 0.006, 0.02, 8), ctx.m()); st.position.set(-0.03, 0.165, -0.01); ctx.add('hat', st); },
  bucket(ctx) { const g = new T.Group(); g.position.y = 0.072; g.rotation.x = -0.08; g.add(mesh(FV.Surf.turned([[0.136, -0.045], [0.122, 0], [0.112, 0.044], [0.105, 0.055], [0.09, 0.059], [0, 0.06]], 56), ctx.m()));
    const brim = mesh(new T.CylinderGeometry(0.137, 0.2, 0.045, 36, 1, true), ctx.m(true)); brim.position.y = -0.062; g.add(brim); ctx.add('hat', g); },
  cap(ctx, p) {
    const crown = mesh(new T.SphereGeometry(0.138, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), ctx.m(true)); crown.scale.set(0.96, 0.78, 1.02); crown.position.y = 0.035; crown.rotation.x = -0.12; ctx.add('hat', crown);
    const v = mesh(new T.CylinderGeometry(0.1, 0.1, 0.007, 24, 1, false, -Math.PI / 2.4, Math.PI / 1.2), ctx.m()); v.scale.set(0.9, 1, 0.9); v.position.set(0, 0.04, 0.07); v.rotation.x = 0.12; if (p.back) v.rotation.y = Math.PI; ctx.add('hat', v);
    const b = mesh(new T.SphereGeometry(0.008, 8, 6), ctx.m()); b.position.set(0, 0.145, -0.01); ctx.add('hat', b);
  },
  beanie(ctx, p) {
    const c = mesh(new T.SphereGeometry(0.138, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), ctx.m(true)); c.scale.set(0.97, p.slouch ? 1.2 : 1.0, 1.02); c.position.y = 0.02; c.rotation.x = p.slouch ? -0.35 : -0.15; ctx.add('hat', c);
    const r = mesh(new T.TorusGeometry(0.128, 0.017, 8, 40), ctx.m()); r.rotation.x = Math.PI / 2 - 0.15; r.position.set(0, 0.03, 0.005); r.scale.set(0.97, 1.02, 1); ctx.add('hat', r);
    if (p.pom) { const pm = mesh(new T.IcosahedronGeometry(0.035, 2), FV.Materials.fabric('fur', p.pom === true ? '#f4f1ea' : p.pom)); pm.position.set(0, 0.17 + (p.slouch ? 0.02 : 0), -0.02); ctx.add('hat', pm); }
  },
  brimhat(ctx, p) { // fedora / sun hat / cowboy / cloche / top hat / boater / pillbox
    const g = new T.Group(); g.position.y = p.y ?? 0.07; g.rotation.x = p.tilt ?? -0.06; ctx.add('hat', g);
    const h = p.crown ?? 0.1, r0 = p.r0 ?? 0.13, r1 = p.r1 ?? 0.115;
    const crown = mesh(FV.Surf.turned([[r0, -h / 2], [lerp(r0, r1, 0.5), 0], [r1 + 0.001, h / 2 - 0.016], [r1 - 0.003, h / 2 - 0.005], [r1 - 0.014, h / 2], [r1 * 0.5, h / 2 - (p.dent ? 0.006 : 0)], [0, h / 2 - (p.dent ? 0.012 : 0)]], 56), ctx.m()); crown.position.y = h / 2 - 0.02; if (p.pinch) crown.scale.set(1, 1, 0.92); g.add(crown);
    if (p.dent) { const d = mesh(new T.TorusGeometry(r1 * 0.55, 0.012, 6, 24), ctx.m()); d.rotation.x = Math.PI / 2; d.position.y = h - 0.02; g.add(d); }
    if (p.brim) {
      const pts = [new T.Vector2(r0 - 0.002, 0.001), new T.Vector2(r0 + p.brim * 0.6, -0.002), new T.Vector2(r0 + p.brim, (p.curl || 0))];
      const brim = mesh(new T.LatheGeometry(pts, 48), ctx.m(true)); brim.position.y = -0.02; if (p.cowboy) brim.scale.set(1, 1, 0.78); g.add(brim);
      if (p.cowboy) { brim.geometry = brimCurl(brim.geometry); }
    }
    if (p.band) { const b = mesh(new T.CylinderGeometry(r0 + 0.002, r0 + 0.002, 0.018, 36, 1, true), FV.Materials.fabric('satin', p.band)); b.position.y = -0.008; g.add(b); }
    if (p.veil) { const v = mesh(new T.SphereGeometry(0.16, 24, 10, -1.2, 2.4, 0.5, 0.9), FV.Materials.fabric('tulle', '#1d1a1f')); v.position.set(0, -0.06, 0.02); g.add(v); }
    if (p.flower) { const f = blossom(0.042, FV.Materials.fabric('silk', p.flower)); f.rotation.y = Math.atan2(0.8, 0.5); f.position.set(r0 * 0.88, 0.01, r0 * 0.56); g.add(f); }
  },
  newsboy(ctx) { const c = mesh(new T.SphereGeometry(0.15, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), ctx.m(true)); c.scale.set(1.02, 0.55, 1.08); c.position.set(0, 0.055, 0.012); c.rotation.x = 0.12; ctx.add('hat', c);
    const v = mesh(new T.CylinderGeometry(0.09, 0.09, 0.006, 24, 1, false, -Math.PI / 2.6, Math.PI / 1.3), ctx.m()); v.scale.set(0.95, 1, 0.75); v.position.set(0, 0.04, 0.095); v.rotation.x = 0.2; ctx.add('hat', v);
    const b = mesh(new T.SphereGeometry(0.01, 8, 6), ctx.m()); b.position.set(0, 0.14, 0.03); ctx.add('hat', b); },
  visor(ctx) { const v = mesh(new T.CylinderGeometry(0.1, 0.1, 0.006, 24, 1, false, -Math.PI / 2.4, Math.PI / 1.2), ctx.m()); v.scale.set(0.95, 1, 1); v.position.set(0, 0.045, 0.08); v.rotation.x = 0.15; ctx.add('hat', v);
    const b = mesh(new T.TorusGeometry(0.128, 0.012, 6, 40, Math.PI * 1.1), ctx.m()); b.rotation.set(Math.PI / 2 - 0.2, 0, -0.05 * Math.PI - Math.PI * 0.0); b.rotation.z = -Math.PI * 0.05; b.scale.set(0.97, 1.03, 1); b.position.y = 0.05; b.rotation.y = 0; ctx.add('hat', b); },
  earmuffs(ctx) { const F = S().face; for (const sx of [1, -1]) { const m = mesh(new T.SphereGeometry(0.04, 16, 12), FV.Materials.fabric('fur', ctx.color)); m.scale.set(0.6, 1, 1); m.position.set(sx * (F.earX + 0.012), -0.01, -0.008); ctx.add('headC', m); }
    const band = mesh(new T.TorusGeometry(0.13, 0.006, 6, 40, Math.PI), ctx.m()); band.position.y = 0.0; band.rotation.y = Math.PI / 2; band.rotation.z = 0; band.rotation.set(0, 0, 0); band.rotation.y = 0; band.scale.set(0.95, 1.08, 1); ctx.add('hat', band); band.rotation.y = 0; band.rotation.x = 0; band.rotation.z = 0; band.position.set(0, 0.0, -0.01); },
  headscarf(ctx) { const c = mesh(new T.SphereGeometry(0.137, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), ctx.m(true)); c.scale.set(0.98, 1.0, 1.04); c.position.y = 0.01; c.rotation.x = -0.45; ctx.add('hat', c);
    const k = mesh(new T.SphereGeometry(0.025, 10, 8), ctx.m()); k.position.set(0, -0.06, -0.12); ctx.add('hat', k);
    for (const sx of [1, -1]) { const t = mesh(new T.BoxGeometry(0.035, 0.08, 0.005), ctx.m(true)); t.position.set(sx * 0.02, -0.1, -0.125); t.rotation.z = sx * 0.3; ctx.add('hat', t); } },
  halo(ctx, p) { const r = mesh(new T.TorusGeometry(0.17, 0.004, 6, 64), ctx.m()); r.rotation.x = Math.PI / 2 - 0.35; r.position.set(0, 0.06, -0.05); ctx.add('hat', r);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const s = mesh(new T.OctahedronGeometry(0.012), FV.Materials.hardware(p.gem ? 'gem' : 'silver')); s.position.set(Math.cos(a) * 0.17, 0.06 + Math.sin(a) * 0.17 * Math.sin(0.35), -0.05 + Math.sin(a) * 0.17 * Math.cos(0.35) * 0 ); s.position.set(Math.cos(a) * 0.17, 0.06 - Math.sin(a) * 0.17 * Math.sin(0.35) * -1, -0.05 + Math.sin(a) * 0.17 * Math.cos(0.35)); ctx.add('hat', s); } },

  // ---- HAIR ACCESSORIES (worn with any hairstyle, combine with hats)
  hairbow(ctx, p) { bow(ctx, 'hat', 0, p.y ?? 0.04, p.z ?? -0.13, p.size || 1.6); },
  clawclip(ctx) { const g = new T.Group(); g.position.set(0, 0.0, -0.135); for (let i = -2; i <= 2; i++) { const t = mesh(new T.TorusGeometry(0.022, 0.004, 5, 10, Math.PI), ctx.m()); t.position.x = i * 0.01; t.rotation.y = Math.PI / 2; g.add(t); } ctx.add('hat', g); },
  headband(ctx, p) { const b = mesh(new T.TorusGeometry(0.133, p.padded ? 0.014 : 0.006, 8, 48, Math.PI), ctx.m()); b.rotation.set(0, Math.PI / 2, 0); b.rotation.set(-0.12, 0, 0); b.scale.set(1, 1.05, 0.97); b.position.y = 0.0; ctx.add('hat', b);
    if (p.ears) for (const sx of [1, -1]) { const e = mesh(new T.ConeGeometry(0.03, 0.06, 4), ctx.m()); e.position.set(sx * 0.07, 0.12, 0.03); e.rotation.z = -sx * 0.25; ctx.add('hat', e); }
    if (p.pearls) for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.4; const s = mesh(new T.SphereGeometry(0.008, 10, 8), FV.Materials.hardware('pearl')); s.position.set(Math.sin(a) * 0.135, Math.cos(a) * 0.14 * 0.95, 0.04 * Math.cos(a)); ctx.add('hat', s); } },
  pins(ctx, p) { for (let i = 0; i < (p.n || 3); i++) { if (p.butterfly) { const b = new T.Group(); for (const sx of [1, -1]) for (const [y, k] of [[0.005, 1], [-0.007, 0.72]]) { const w = mesh(new T.SphereGeometry(0.0115 * k, 14, 10), ctx.m()); w.scale.set(1, 0.9, 0.24); w.position.set(sx * 0.0105 * k, y, 0.003); w.rotation.set(0, -sx * 0.5, sx * 0.5 * Math.sign(y)); b.add(w); } b.add(mesh(new T.CapsuleGeometry(0.002, 0.014, 4, 8), FV.Materials.hardware('silver'))); b.position.set(0.075 + i * 0.012, 0.06 - i * 0.022, 0.06 - i * 0.012).setLength(0.143); b.rotation.set(-0.15, 0.9 + i * 0.12, 0.3); ctx.add('hat', b); continue; }
    const s = mesh(p.star ? new T.OctahedronGeometry(0.01) : new T.SphereGeometry(0.008, 10, 8), p.butterfly ? ctx.m() : FV.Materials.hardware(p.mat || 'pearl')); if (p.butterfly) { s.scale.set(2.4, 1.6, 0.5); } s.position.set(0.075 + i * 0.012, 0.06 - i * 0.022, 0.06 - i * 0.012).setLength(0.146); ctx.add('hat', s); } },
  crown(ctx, p) { const g = new T.Group(); g.position.set(0, p.flowers ? 0.11 : 0.082, p.flowers ? 0 : 0.012); ctx.add('hat', g);
    if (p.flowers) { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const f = blossom(i % 3 ? 0.027 : 0.022, FV.Materials.fabric('silk', i % 3 ? ctx.color : '#f7e3ea')); f.rotation.y = Math.PI / 2 - a; f.position.set(Math.cos(a) * 0.12, -0.02 + 0.01 * Math.sin(a * 3), Math.sin(a) * 0.12); g.add(f); } g.rotation.x = -0.25; return; }
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.6; const s = mesh(new T.ConeGeometry(0.008, 0.035 + (i === 3 ? 0.02 : 0), 4), FV.Materials.hardware('silver')); s.position.set(Math.sin(a) * 0.11, 0.0 + (i === 3 ? 0.01 : 0), Math.cos(a) * 0.1); g.add(s);
      const gm = mesh(new T.OctahedronGeometry(0.007), FV.Materials.hardware('gem')); gm.position.copy(s.position); gm.position.y -= 0.012; g.add(gm); }
    g.rotation.x = -0.3; },

  glasses,

  // ---- JEWELLERY
  hoops(ctx, p) { for (const sx of [1, -1]) { const h = mesh(new T.TorusGeometry(p.r || 0.019, p.t || 0.0028, 8, 28), ctx.m()); h.position.set(sx * (S().face.earX + 0.004), -0.05 - (p.r || 0.019) + 0.019, 0.004); h.rotation.y = Math.PI / 2; ctx.add('headC', h); } },
  studs(ctx, p) { for (const sx of [1, -1]) { const h = mesh(p.star ? new T.OctahedronGeometry(0.008) : new T.SphereGeometry(p.r || 0.0075, 12, 10), ctx.m()); h.position.set(sx * (S().face.earX + 0.008), -0.026, 0.006); ctx.add('headC', h); } },
  drops(ctx, p) { for (const sx of [1, -1]) { const g = new T.Group(); g.position.set(sx * (S().face.earX + 0.006), -0.03, 0.006); ctx.add('headC', g);
    const n = p.n || 3; for (let i = 0; i < n; i++) { const d = mesh(i === n - 1 ? new T.OctahedronGeometry(p.end || 0.008) : new T.SphereGeometry(0.0035, 8, 6), i === n - 1 && p.gem ? FV.Materials.hardware('gem') : ctx.m()); d.position.y = -i * (p.step || 0.012); if (i === n - 1) d.scale.y = 1.6; g.add(d); }
    if (p.chandelier) for (const dx of [-0.008, 0.008]) { const d = mesh(new T.OctahedronGeometry(0.005), FV.Materials.hardware('gem')); d.position.set(0, -0.028, dx); g.add(d); }
    if (p.tassel) { const t = mesh(new T.ConeGeometry(0.008, 0.045, 10), ctx.m()); t.position.y = -0.03; g.add(t); } } },
  cuff(ctx) { const c = mesh(new T.TorusGeometry(0.012, 0.0025, 6, 20, Math.PI * 1.4), ctx.m()); c.position.set(S().face.earX + 0.006, 0.0, -0.004); c.rotation.y = Math.PI / 2; ctx.add('headC', c); },
  necklace(ctx, p) { // chain/strand/choker/collar draped on the chest; optional pendant
    const n = Math.max(1, p.layers || 1), off = ctx.covered && ctx.covered() ? LAYER.top + 0.009 : 0.0035;
    const at = (a, k, drop) => { const w = 0.063 + k * 0.007, c = Math.cos(a), x = Math.sin(a) * w, y = 0.505 - (c > 0 ? (0.03 + drop * 0.055 + k * 0.012) * c ** 1.25 : 0), r = FV.torsoRadiusAt(y) + off, z = Math.sqrt(Math.max(0, r * r - x * x)) * S().depthScale + 0.002; return new T.Vector3(x, y, c >= 0 ? z + FV.torsoBump(x, y, 1, 1) : lerp(z, -z, smooth(0, 0.6, -c))); };
    for (let k = 0; k < n; k++) {
      const drop = (p.drop ?? 0.62) + k * 0.25;
      if (p.choker) { ring(ctx, 'neck', 0.026 - k * 0.013, S().neck.r + 0.003, p.choker, null, 0.95); continue; }
      if (p.links) { for (let i = 0; i < 44; i++) { const q = at(i / 44 * Math.PI * 2, k, drop), l = mesh(new T.TorusGeometry(p.links, p.links * 0.26, 6, 14), ctx.m()); l.position.copy(q); l.lookAt(q.x * 2, q.y, q.z * 2); l.scale.x = 1.35; l.rotateX(i % 2 ? 0.9 : 0); ctx.add('hips', l); } continue; }
      if (p.beads) { for (let i = 0; i < 46; i++) { const b = mesh(new T.SphereGeometry(p.beads * (p.grad ? 0.75 + p.grad * Math.max(0, Math.cos(i / 46 * Math.PI * 2)) ** 2 : 1), 12, 9), ctx.m()); b.position.copy(at(i / 46 * Math.PI * 2, k, drop)); ctx.add('hips', b); } continue; }
      ctx.add('hips', mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => at(i / 48 * Math.PI * 2, k, drop)), true), 120, p.t || 0.002, 7, true), ctx.m()));
    }
    if (p.collar) ctx.add('hips', mesh(FV.Character.vtube(Array.from({ length: 17 }, (_, i) => at((i / 16 - 0.5) * 2.9, 1.2, 0.45)), t => 0.004 + 0.0105 * Math.sin(Math.PI * t) ** 0.8, 60, 12, 0.6), ctx.m()));
    if (p.pendant) { const g = p.pendant === 'heart' ? heartGeo(0.012) : p.pendant === 'locket' ? new T.CylinderGeometry(0.012, 0.012, 0.005, 28) : new T.OctahedronGeometry(0.011);
      const pd = mesh(g, p.gem ? FV.Materials.hardware('gem') : ctx.m()); if (p.pendant === 'locket') pd.rotation.x = Math.PI / 2; else pd.scale.y = 1.3; pd.position.copy(at(0, n - 1, (p.drop ?? 0.62) + (n - 1) * 0.25)); pd.position.y -= 0.013; pd.position.z += 0.006; ctx.add('hips', pd); }
    const D0 = (p.drop ?? 0.62) + (n - 1) * 0.25;
    if (p.motif) { const [kind, r, mat, tail = 0] = p.motif, q = p.choker ? new T.Vector3(0, 0.026, (S().neck.r + 0.006) * 0.95) : at(0, n - 1, D0), g = FV.Motifs.motif(kind, r, mat ? FV.Materials.hardware(mat) : ctx.m()); // tail: lariat length below the chain
      if (tail) ctx.add('hips', mesh(FV.Character.vtube([[0, q.y, q.z], [0, q.y - tail / 2, frontZ(0, q.y - tail / 2, off) + 0.004], [0, q.y - tail, frontZ(0, q.y - tail, off) + 0.004]], () => 0.0016, 12, 6), ctx.m()));
      g.position.set(0, q.y - tail - r * 0.9, (tail ? frontZ(0, q.y - tail, off) : q.z) + r * 0.3 + 0.003); ctx.add(p.choker ? 'neck' : 'hips', g); }
    if (p.drops) { const [kind, r, m, mat, span = 1.2] = p.drops; for (let i = 0; i < m; i++) { const u = m > 1 ? i / (m - 1) - 0.5 : 0, g = FV.Motifs.motif(kind, r * (1 - 0.7 * Math.abs(u)), mat ? FV.Materials.hardware(mat) : ctx.m()), q = at(u * span, n - 1, D0); g.position.set(q.x, q.y - r * 0.8, q.z + r * 0.3 + 0.002); g.rotation.y = u * span * 0.8; ctx.add('hips', g); } }
    if (p.tennis) for (let i = 0; i < 40; i++) { const s = mesh(new T.OctahedronGeometry(0.0045), FV.Materials.hardware('gem')); s.position.copy(at(i / 40 * Math.PI * 2, 0, p.drop ?? 0.62)); ctx.add('hips', s); }
  },
  bracelet(ctx, p) { const A = S().arm; const side = p.side || 'R';
    const RR = A.foreR2 + 0.009, around = (g, a, y, r = RR) => { g.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.rotation.y = Math.PI / 2 - a; ctx.add('foreArm.' + side, g); };
    if (p.spiral) { const t = p.spiral; ctx.add('foreArm.' + side, mesh(FV.Character.vtube(Array.from({ length: t * 10 + 1 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [Math.cos(a) * (RR + i * 0.00025), -A.foreLen + 0.016 + i * 0.0012, Math.sin(a) * (RR + i * 0.00025)]; }), () => 0.0028, t * 28, 8), ctx.m())); }
    if (p.links) for (let i = 0; i < 16; i++) { const l = mesh(new T.TorusGeometry(p.links, p.links * 0.3, 6, 14), ctx.m()), g = new T.Group(); l.scale.x = 1.3; l.rotation.x = i % 2 ? 1 : 0; g.add(l); around(g, i / 16 * Math.PI * 2, -A.foreLen + 0.022); }
    if (p.motif) { const [kind, r, m = 1, mat] = p.motif; for (let i = 0; i < m; i++) around(FV.Motifs.motif(kind, r, mat ? FV.Materials.hardware(mat) : ctx.m()), m === 1 ? (side === 'L' ? 0.5 : Math.PI - 0.5) : i / m * Math.PI * 2, -A.foreLen + 0.022, RR + 0.004); }
    for (let i = 0; i < (p.links || p.spiral ? 0 : p.n || 1); i++) {
      if (p.beads) { for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; const b = mesh(p.gem ? new T.OctahedronGeometry(p.beads) : new T.SphereGeometry(p.beads, 8, 6), p.gem ? FV.Materials.hardware('gem') : ctx.m()); b.position.set(Math.cos(a) * (A.foreR2 + 0.008), -A.foreLen + 0.025 + i * 0.015, Math.sin(a) * (A.foreR2 + 0.008)); ctx.add('foreArm.' + side, b); } continue; }
      ring(ctx, 'foreArm.' + side, -A.foreLen + 0.02 + i * 0.016, A.foreR2 + 0.008 + i * 0.001 + (p.w ? 0.004 : 0), p.w || 0.004, null, 1);
    }
    if (p.charms) for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const c = mesh(k % 2 ? heartGeo(0.006) : new T.OctahedronGeometry(0.005), ctx.m()); c.position.set(Math.cos(a) * (A.foreR2 + 0.012), -A.foreLen + 0.008, Math.sin(a) * (A.foreR2 + 0.012)); ctx.add('foreArm.' + side, c); } },
  watch(ctx, p) { const A = S().arm, y = -A.foreLen + 0.03;
    ring(ctx, 'foreArm.L', y, A.foreR2 + 0.005, 0.0045, p.strap === 'metal' ? ctx.m() : FV.Character.plain(p.strap || '#1d1a1f', 0.5), 1);
    if (p.face) { const [kind, r] = p.face, g = new T.Group(), dl = mesh(FV.Motifs.slab(kind, r * 0.8, r * 0.8, 0.002), FV.Character.plain(p.dial || '#f7f3ec', 0.3)); g.add(mesh(FV.Motifs.slab(kind, r, r, 0.006), ctx.m())); dl.position.z = 0.0032; g.add(dl); g.position.set(A.foreR2 + 0.009, y, 0); g.rotation.y = Math.PI / 2; ctx.add('foreArm.L', g); return; }
    const face = mesh(new T.CylinderGeometry(p.big ? 0.018 : 0.014, p.big ? 0.018 : 0.014, 0.006, 24), ctx.m()); face.rotation.z = Math.PI / 2; face.position.set(A.foreR2 + 0.007, y, 0); ctx.add('foreArm.L', face);
    const dial = mesh(new T.CircleGeometry(p.big ? 0.015 : 0.0115, 24), FV.Character.plain(p.dial || '#f7f3ec', 0.3)); dial.rotation.y = Math.PI / 2; dial.position.set(A.foreR2 + 0.0105, y, 0); ctx.add('foreArm.L', dial); },
  rings(ctx, p) { // on the hand (GLB hand finger positions; scaled with wrist)
    const k = S().arm.foreR2 / 0.026, side = p.side || 'L';
    if (p.motif) { const [kind, r, mat] = p.motif, g = FV.Motifs.motif(kind, r, mat ? FV.Materials.hardware(mat) : ctx.m()); g.position.set(0.0045 * k, -0.096 * k, -0.0058 * k * 1.05); g.rotation.y = Math.PI / 2; g.scale.setScalar(k); ctx.add('hand.' + side, g); }
    const spots = p.spots ? p.spots.map(i => [-0.0058 + i * 0.0116, 0]) : p.stack ? [[-0.0058, 0], [0.0058, 0], [0.0175, 0]] : [[-0.0058, 0]];
    for (const [z] of spots) {
      const r = mesh(new T.TorusGeometry(0.0078, p.t || 0.0017, 6, 20), ctx.m()); r.position.set(-0.0045 * k, -0.096 * k, z * k * 1.05); r.rotation.x = Math.PI / 2; r.scale.set(k, k, k * (p.band || 1)); ctx.add('hand.' + side, r);
      if (p.gem) { const g = mesh(new T.OctahedronGeometry(0.0055), FV.Materials.hardware('gem')); g.position.set(0.004 * k, -0.096 * k, z * k * 1.05); g.scale.setScalar(k); ctx.add('hand.' + side, g); }
    } },

  // ---- SCARVES / TIES / BELTS / GLOVES / LEGWEAR
  scarf(ctx, p) {
    const t = p.chunky ? 0.026 : p.skinny ? 0.008 : 0.014;
    if (!p.stole) ring(ctx, 'neck', 0.0, S().neck.r + t + 0.01, t, null, 0.95);
    if (p.stole) { const z = frontZ(0, 0.4, 0.03), h = [[0.075, 0.39, z], [0.15, 0.435, 0.055], [0.178, 0.47, -0.005], [0.12, 0.485, -0.08]]; ctx.add('hips', mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0.365, z + 0.012], ...h, [0, 0.475, -0.105], ...h.slice().reverse().map(([x, y, q]) => [-x, y, q])].map(q => new T.Vector3(...q)), true), 90, 0.036, 16, true), ctx.m())); return; }
    const knot = mesh(new T.SphereGeometry(p.chunky ? t * 1.1 : t * 1.5, 14, 10), ctx.m()); knot.position.set(0.02, -0.01, S().neck.r + t + 0.02); ctx.add('neck', knot);
    for (const [x, rz, len] of [[0.03, 0.18, p.chunky ? 0.3 : p.skinny ? 0.4 : 0.13], [0.0, -0.08, p.chunky ? 0.26 : p.skinny ? 0.35 : 0.1]]) {
      plate(ctx, p.chunky ? 0.07 : p.skinny ? 0.025 : 0.04, len, x, 0.465 - len / 2, LAYER.outer + (rz > 0 ? 0.004 : 0.012), { t: p.chunky ? 0.016 : 0.006, rot: rz });
    }
  },
  tie(ctx, p) {
    const off = LAYER.top + 0.004, knotY = 0.47;
    if (p.bowtie) { bow(ctx, 'hips', 0, knotY, frontZ(0, knotY, off) + 0.012, 0.9); return; }
    const k = mesh(new T.CylinderGeometry(0.011, 0.007, 0.02, 4), ctx.m()); k.position.set(0, knotY, frontZ(0, knotY, off) + 0.008); ctx.add('hips', k);
    const len = 0.3, top = knotY - 0.008; plate(ctx, 0.036, len, 0, top - len / 2, off + 0.004, { t: 0.006 }); cloth(ctx, [[-0.018, top - len + 0.002], [0, top - len - 0.02], [0.018, top - len + 0.002]], off + 0.004, { t: 0.004 });
  },
  belt(ctx, p) { belt(ctx, p.y ?? 0.15, LAYER.top + 0.006, ctx.color, ctx.matKey, p.buckle === undefined ? 'gold' : p.buckle, p.w || 0.01);
    if (p.chain) for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = FV.torsoRadiusAt(p.y ?? 0.1) + 0.02; const l = mesh(new T.TorusGeometry(0.005, 0.0015, 4, 8), ctx.m()); l.position.set(Math.sin(a) * r, (p.y ?? 0.1) - Math.max(0, Math.cos(a)) * 0.02, Math.cos(a) * r * S().depthScale); l.rotation.y = a + (i % 2) * Math.PI / 2; ctx.add('hips', l); }
    if (p.corset) { const y = p.y ?? 0.17; shell(ctx, y + 0.06, y - 0.05, LAYER.top + 0.008, { phiStart: 0.15, phiLen: Math.PI * 2 - 0.3 }); lacing(ctx, y - 0.05, y + 0.05, LAYER.top + 0.012); } },
  gloves(ctx, p) {
    const A = S().arm;
    if (p.warmer) { // knit arm warmers: hands stay bare, ribbed tubes from wrist to above the elbow
      for (const s of ['L', 'R']) {
        tube(ctx, 'foreArm.' + s, 0.02, -A.foreLen + 0.01, A.foreR + 0.012, A.foreR2 + 0.01);
        tube(ctx, 'upperArm.' + s, -A.upperLen * 0.72, -A.upperLen, lerp(A.upperR, A.upperR2, 0.72) + 0.012, A.upperR2 + 0.012);
        for (let k = 1; k < 6; k++) ring(ctx, 'foreArm.' + s, -A.foreLen * k / 6, lerp(A.foreR, A.foreR2, k / 6) + 0.013, 0.004, null, 1);
      }
      return;
    }
    ctx.glb('hand', 'hand.L', { mirror: 'hand.R', scale: S().arm.foreR2 / 0.026 * 1.06, mats: { skin: ctx.m(), nail: ctx.m() } }) && ctx.hide('hands');
    const end = A.upperLen + A.foreLen; // one sleeve from cuff to hand, narrowing into the glove's wrist
    for (const s of ['L', 'R']) ctx.add('root', FV.Skin.sweep(ctx.rig, 'arm', s, p.long ? A.upperLen * 0.45 : end - 0.055, end + 0.012, (v, th) => FV.Skin.armR(v) * (1 - 0.3 * Math.abs(Math.cos(th)) * FV.Skin.smooth(-0.06, 0, v - end)) + 0.0045, ctx.m(), { off: 0.0045, seg: 22 }));
  },
  legwear(ctx, p) { // tights / socks / leg warmers (under bottoms; shoes cover the feet)
    const L = S().leg, off = LAYER.skin;
    if (p.tights) { shell(ctx, 0.12, -0.1, off + 0.001); legs(ctx, (L.upperLen + L.lowerLen - 0.004) / S().legK, off * 0.8, {}); for (const s of ['L', 'R']) { sockFoot(ctx, s, !p.tights); } return; }
    for (const s of ['L', 'R']) {
      const h = (p.h || 0.12) * S().legK, top = -L.lowerLen + h;
      tube(ctx, 'lowerLeg.' + s, top, -L.lowerLen + 0.005, lerp(L.lowerR2, L.lowerR, h / L.lowerLen) + (p.bulk || 0.004), L.lowerR2 + (p.bulk || 0.004));
      if (p.bulk) for (let k = 1; k < 5; k++) ring(ctx, 'lowerLeg.' + s, top - (h - 0.02) * k / 5, lerp(L.lowerR2, L.lowerR, (h - (h - 0.02) * k / 5) / L.lowerLen) + p.bulk + 0.002, 0.005, null, 1);
      if (p.frill) frill(ctx, 'lowerLeg.' + s, top + 0.005, lerp(L.lowerR2, L.lowerR, h / L.lowerLen) + 0.006, 0.025, 0.018, 12, null, 1);
      sockFoot(ctx, s, !p.tights);
    }
  },

  // ---- BAGS
  tote(ctx, p) { const g = new T.Group(); g.position.set(0, -0.2, 0.0);
    g.add(mesh(FV.Surf.rbox(0.06, p.h || 0.25, p.w || 0.27, 0.016), ctx.m()));
    const h = mesh(new T.TorusGeometry(0.06, 0.006, 6, 18, Math.PI), ctx.m()); h.rotation.y = Math.PI / 2; h.position.y = (p.h || 0.25) / 2 - 0.005; h.scale.set(1, 1.3, 1); g.add(h);
    if (p.basket) for (let i = 0; i < 6; i++) { const r = mesh(new T.BoxGeometry(0.052, 0.006, (p.w || 0.27) + 0.002), FV.Materials.fabric('straw', '#b98a4e')); r.position.y = -(p.h || 0.25) / 2 + 0.02 + i * 0.04; g.add(r); }
    if (p.heart) { g.children[0].visible = false; const hb = mesh(heartGeo(0.09, 0.05), ctx.m()); hb.rotation.y = Math.PI / 2; hb.position.y = -0.02; g.add(hb); }
    ctx.add('hand.R', g); },
  crossbody(ctx, p) {
    sash(ctx, 0.08, 0.0046, p.chain ? FV.Materials.hardware('gold') : ctx.m());
    const w = p.w || 0.15, h = p.h || 0.11;
    const bag = mesh(p.round ? new T.CylinderGeometry(h / 2, h / 2, 0.045, 28) : FV.Surf.rbox(w, h, 0.05, 0.014), ctx.m()); if (p.round) bag.rotation.x = Math.PI / 2; bag.position.set(0.16, 0.02, 0.085); bag.rotation.y = 0.55; if (p.round) bag.rotation.set(Math.PI / 2, 0, -0.55); ctx.add('hips', bag);
    if (!p.round) { const flap = mesh(FV.Surf.rbox(w + 0.004, h * 0.55, 0.01, 0.0045), ctx.m()); flap.position.set(0.172, 0.02 + h * 0.23, 0.104); flap.rotation.y = 0.55; ctx.add('hips', flap); }
    if (p.saddle) { bag.scale.set(1, 1, 1); const s = mesh(new T.CylinderGeometry(h * 0.6, h * 0.6, 0.047, 24, 1, false, Math.PI / 2, Math.PI), ctx.m()); s.rotation.set(Math.PI / 2, 0, 0); s.position.set(0.16, 0.02 - h / 2, 0.085); s.rotation.z = 0; ctx.add('hips', s); }
  },
  shoulderbag(ctx, p) { // baguette / hobo / bucket — tucked under the left arm
    const g = new T.Group(); g.position.set(0.0, -0.17, 0.02); ctx.add('upperArm.L', g);
    const w = p.w || 0.2, h = p.h || 0.09;
    const body = p.bucket ? new T.CylinderGeometry(0.06, 0.055, h, 24) : p.hobo ? new T.SphereGeometry(0.09, 20, 14) : new T.CapsuleGeometry(h / 2, w - h, 6, 16);
    const b = mesh(body, ctx.m()); if (p.hobo) b.scale.set(0.45, 0.7, 1.15); else if (!p.bucket) { b.rotation.x = Math.PI / 2; b.scale.set(0.42, 1, 1); } b.position.x = S().arm.upperR + 0.035; g.add(b);
    const X = S().arm.upperR + 0.035; g.add(mesh(FV.Character.vtube([[X, 0.0, 0.065], [X * 0.92, 0.1, 0.062], [X * 0.55, 0.205, 0.05], [-0.01, 0.25, 0], [X * 0.55, 0.205, -0.05], [X * 0.92, 0.1, -0.062], [X, 0.0, -0.065]], () => 0.0055, 50, 8), ctx.m())); // strap over the shoulder
    if (p.buckle) { const k = mesh(new T.BoxGeometry(0.004, 0.02, 0.03), FV.Materials.hardware(p.buckle)); k.position.set(S().arm.upperR + 0.035 + 0.03, 0, 0); g.add(k); }
  },
  clutch(ctx, p) { const g = new T.Group(); g.position.set(0.0, -0.08, 0.035); g.rotation.x = -0.2; ctx.add('hand.L', g);
    const b = mesh(new T.CapsuleGeometry(0.035, 0.12, 6, 16), ctx.m()); b.rotation.x = Math.PI / 2; b.scale.set(0.45, 1, 1); g.add(b);
    const c = mesh(new T.BoxGeometry(0.02, 0.012, 0.03), FV.Materials.hardware(p.metal || 'gold')); c.position.set(0.017, 0.012, 0.0); g.add(c); },
  backpack(ctx, p) { const w = p.mini ? 0.17 : 0.24, h = p.mini ? 0.2 : 0.3; const g = new T.Group(); g.position.set(0, 0.3 - (p.mini ? 0.02 : 0.06), -(FV.torsoRadiusAt(0.3) * S().depthScale + 0.06)); ctx.add('hips', g);
    const b = mesh(new T.CapsuleGeometry(w / 2.4, h - w / 1.2, 6, 16), ctx.m()); b.scale.set(1, 1, 0.5); g.add(b);
    const pk = mesh(FV.Surf.rbox(w * 0.7, h * 0.3, 0.035, 0.012), ctx.m()); pk.position.set(0, -h * 0.2, w * 0.17); g.add(pk);
    for (const sx of [1, -1]) { const x = sx * 0.088, f = y => frontZ(Math.abs(x), y, 0.026); ctx.add('hips', mesh(FV.Character.vtube([[sx * 0.15, 0.2, -0.05], [sx * 0.158, 0.23, 0.02], [sx * 0.12, 0.28, frontZ(0.12, 0.28, 0.03)], [x, 0.36, f(0.36)], [x, 0.44, f(0.44) + 0.004], [x * 0.97, 0.512, 0.045], [x * 0.95, 0.53, 0], [x * 0.95, 0.505, -0.05], [x * 0.9, 0.42, -0.115]], () => 0.0095, 70, 10, 0.7), ctx.m())); } },
  beltbag(ctx, p) { const y = p.chest ? 0.3 : 0.12; const b = mesh(new T.CapsuleGeometry(0.035, 0.1, 6, 16), ctx.m()); b.rotation.z = Math.PI / 2 + (p.chest ? 0.5 : 0); b.scale.set(1, 1, 0.6); b.position.set(0.02, y, frontZ(0, y, LAYER.outer) + 0.03); ctx.add('hips', b);
    if (p.chest) sash(ctx, 0.17, 0.006, ctx.m()); else ring(ctx, 'hips', y, FV.torsoRadiusAt(y) + LAYER.outer + 0.004, 0.005); },
  glbbag(ctx, p) { if (!ctx.glb(p.model, 'hand.R', { metal: p.metal })) B.tote(ctx, p.fallback || {}); },
  boxbag(ctx, p) { const g = new T.Group(); g.position.set(0, -0.2, 0); ctx.add('hand.R', g);
    g.add(mesh(FV.Surf.rbox(0.07, 0.12, 0.18, 0.014), ctx.m()));
    const h = mesh(new T.TorusGeometry(0.045, 0.007, 6, 18, Math.PI), ctx.m()); h.rotation.y = Math.PI / 2; h.position.y = 0.06; g.add(h);
    const c = mesh(new T.BoxGeometry(0.004, 0.02, 0.03), FV.Materials.hardware(p.metal || 'gold')); c.position.set(0.037, 0.03, 0); g.add(c); },
  duffle(ctx) { const g = new T.Group(); g.position.set(0, -0.22, 0.0); ctx.add('hand.R', g); const b = mesh(new T.CapsuleGeometry(0.08, 0.22, 6, 16), ctx.m()); b.rotation.x = Math.PI / 2; g.add(b);
    const h = mesh(new T.TorusGeometry(0.05, 0.007, 6, 18, Math.PI), ctx.m()); h.rotation.y = Math.PI / 2; h.position.y = 0.08; g.add(h); },
  lanyard(ctx) { const p = mesh(FV.Surf.rbox(0.055, 0.1, 0.012, 0.005), ctx.m()); p.position.set(0, 0.29, frontZ(0, 0.29, LAYER.outer) + 0.01); ctx.add('hips', p);
    const f = (x, y) => [x, y, frontZ(Math.abs(x), y, LAYER.outer) + 0.004]; ctx.add('hips', mesh(FV.Character.vtube([[-0.062, 0.508, 0.012], f(-0.05, 0.455), f(-0.03, 0.4), f(-0.008, 0.342), f(0.008, 0.342), f(0.03, 0.4), f(0.05, 0.455), [0.062, 0.508, 0.012]], () => 0.0026, 60, 7), ctx.m())); }
};

function heartGeo(r, depth = 0.004) {
  const s = new T.Shape(); s.moveTo(0, -r); s.bezierCurveTo(-r * 1.7, r * 0.2, -r * 0.7, r * 1.4, 0, r * 0.5); s.bezierCurveTo(r * 0.7, r * 1.4, r * 1.7, r * 0.2, 0, -r);
  const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: depth * 0.5, bevelThickness: depth * 0.5, bevelSegments: 2, curveSegments: 8 }); g.center(); return g;
}
function brimCurl(g) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const r = Math.hypot(x, z); p.setY(i, p.getY(i) + Math.max(0, r - 0.15) * 0.9 * (Math.abs(x) / (r || 1)) ** 2); } g.computeVertexNormals(); return g; }

// ---------------------------------------------------------------- dresser
/** Keeps worn garments in sync with Store state. One Dresser per rig. */
function Dresser(rig, opts = {}) {
  const worn = {}; // slot -> { key, meshes[], profiles[], lift, hides[] }
  const UNDER = ['legs', 'top', 'bottom', 'dress'];
  let lastEq = {};
  const keyOf = e => `${e.id}|${e.color}|${e.material}|${e.pattern || 'solid'}`;
  function remove(slot) {
    const w = worn[slot]; if (!w) return;
    for (const m of w.meshes) { m.parent && m.parent.remove(m); FV.Assets.disposeTree(m); }
    delete worn[slot];
  }
  // neutral base layer, shown only where nothing covers the torso or hips
  const base = {};
  function baseLayer() {
    if (opts.base === false) return;
    const need = { top: !worn.top && !worn.dress, bottom: !worn.bottom && !worn.dress };
    for (const k of ['top', 'bottom']) {
      if (need[k] && !base[k]) {
        const list = [], ctx = { rig, matKey: 'rib', item: null, color: '#f1e6dc', m: d => FV.Materials.fabric('rib', '#f1e6dc', 'solid', d), add(b, o) { rig.bones[b].add(o); list.push(o); } };
        if (k === 'top') { shell(ctx, 0.405, 0.2, 0.006, { neck: 'scoop', trim: 0.003 }); straps(ctx, true, 0.4); }
        else { shell(ctx, 0.085, -0.1, 0.006, { trim: 0.0035 }); legs(ctx, 0.12, 0.005); }
        base[k] = FV.Skin.flatten(rig, list, m => { m.userData.baseLayer = true; if (!m.material.transparent) m.renderOrder = -2; });
      }
      for (const m of base[k] || []) m.visible = need[k];
    }
  }
  function applyMasks() {
    baseLayer();
    const hide = new Set(Object.values(worn).flatMap(w => w.hides));
    for (const [part, list] of Object.entries(rig.parts || {})) for (const o of list) o.visible = !hide.has(part);
    let lift = 0, plat = 0; for (const w of Object.values(worn)) if (w.lift) { lift = w.lift; plat = w.plat; }
    rig.lift = lift; rig.pitch = heelPitch(lift, plat);
  }
  function equip(slot, e) {
    const it = FV.itemById(e.id), b = B[it.builder];
    if (!b) { console.error('No builder', it.builder); return; }
    const meshes = [], profiles = [], hides = [];
    const rec = { key: keyOf(e), meshes, profiles, hides, lift: 0, plat: 0, pending: null };
    let skirtOn = false;
    const ctx = {
      rig, skirt: () => { skirtOn = true; }, // pieces hanging below the hips follow the thighs
      color: e.color, matKey: e.material, item: it,
      profile: f => profiles.push(f),
      under: slot === 'outer' ? y => Math.max(0, ...['top', 'bottom', 'dress'].flatMap(u => worn[u] ? worn[u].profiles.map(f => f(y)) : [])) : null,
      m: double => FV.Materials.fabric(e.material, e.color, e.pattern, double),
      add(bone, obj) { if (bone === 'hat') { const k = slot === 'hat' ? 1.1 : 1.05; obj.scale.multiplyScalar(k); obj.position.multiplyScalar(k); } // clears the layered hair
        (rig.bones[bone] || rig.bones.hips).add(obj); if (skirtOn && bone === 'hips') obj.traverse(o => { o.userData.skirt = true; }); obj.userData.slot = slot; meshes.push(obj); },
      covered: () => ['top', 'dress'].some(u => worn[u] && (q => !q.strapless && (q.sleeve || q.collar) && [undefined, 'crew', 'turtle', 'mock', 'high'].includes(q.neck))(FV.itemById(worn[u].key.split('|')[0]).params)),
      hide: part => hides.push(part),
      lift: (l, p) => { rec.lift = l; rec.plat = p || 0; },
      /** Place a GLB model on a bone (optionally mirrored to a second bone). Returns false if not loaded yet. */
      glb(key, bone, o = {}) {
        if (!FV.Assets.ready(key)) { if (!FV.Assets.failed(key)) { rec.pending = key; FV.Assets.load(key).then(() => { if (worn[slot] === rec) { remove(slot); this_.sync(lastEq); } }); } return false; }
        const mats = o.mats || { fabric: ctx.m(true), metal: FV.Materials.hardware(o.metal || 'gold'), sole: FV.Materials.fabric('matte', '#1a1413'), lining: FV.Materials.fabric('matte', '#e9dcd0'), skin: ctx.m(), nail: ctx.m() };
        for (const [b, sx] of [[bone, 1], [o.mirror, -1]]) {
          if (!b) continue;
          const inst = FV.Assets.instance(key, mats); inst.scale.set(sx * (o.scale || 1), o.scale || 1, o.scale || 1);
          inst.traverse(x => { x.userData.glb = true; }); ctx.add(b, inst);
        }
        return true;
      }
    };
    b(ctx, it.params);
    for (const [name, ...args] of it.params.deco || []) DECO[name](FV.trimContext(ctx, name, e.pattern), it.params, ...args); // extra trims (src/atelier.js)
    rec.meshes = FV.Skin.flatten(rig, [...new Set(meshes)], m => { m.userData.slot = slot; if (!m.material.transparent) m.renderOrder = -3; });
    worn[slot] = rec;
  }
  const this_ = {
    sync(eq) {
      lastEq = eq;
      let underChanged = false;
      for (const slot of Object.keys(worn)) if (!eq[slot] || worn[slot].key !== keyOf(eq[slot])) { if (UNDER.includes(slot) && (!eq[slot] || worn[slot].key.split('|')[0] !== eq[slot].id)) underChanged = true; remove(slot); }
      for (const u of UNDER) if (eq[u] && !worn[u]) underChanged = true;
      if (underChanged) { remove('outer'); remove('neck'); } // re-fit outerwear over the new layers
      for (const slot of UNDER) if (eq[slot] && !worn[slot]) equip(slot, eq[slot]);
      for (const [slot, e] of Object.entries(eq)) if (!worn[slot]) equip(slot, e);
      applyMasks();
    },
    worn,
    /** Smallest gap (m) between garment shells and the body across the torso; negative = poke-through. */
    fit() {
      let min = Infinity;
      for (const w of Object.values(worn)) for (const f of w.profiles) for (let y = -0.1; y <= 0.48; y += 0.01) { const r = f(y); if (r > 0) min = Math.min(min, r - FV.torsoRadiusAt(y)); }
      return min;
    },
    update() { /* garments are skinned to the rig; nothing to animate per frame */ }
  };
  return this_;
}

const DECO = {}; // named trims, filled by src/atelier.js
FV.Clothing = { builders: B, deco: DECO, Dresser, LAYER, heelPitch, NECK, LENS,
  kit: { mesh, lerp, smooth, frontZ, legY, baseR, shell, tube, ring, plate, cloth, frill, bow, buttons, belt, blossom, sash, lining, sockFoot, FOOT_Y } };
