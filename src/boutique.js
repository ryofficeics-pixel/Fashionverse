/* FASHIONVERSE — Atelier Rosé interior: a walkable boutique with mannequins wearing the featured collection,
 * a clothing rail, shoe wall, bag shelf, jewellery counter and a fitting room. Every display is built from the
 * real catalogue geometry (never stand-in art). Built lazily on first visit; displays refresh when the weekly
 * rotation changes. Tapping a display opens it in the Shop tab and tries it on (inventory is never touched). */
import * as THREE from 'three';
import { mergeGeometries } from 'three';
const T = THREE;
const P = (c, r = 0.8, x) => FV.Character.plain(c, r, x);
const M = (g, m, cast = true) => FV.Character.mesh(g, m, cast);
const ROOM = { x0: -6, x1: 6, z0: -5, z1: 5, h: 3.6 };

const label = (text, w = 2.4, h = 0.36, bg = '#7e2338', fg = '#fbf2e6') => FV.Arch.sign(text, w, h, bg, fg, 0.56);

function build() {
  const scene = new T.Scene();
  const A = FV.Arch, { surface } = FV.Surf, { at, box, PAL } = A;
  scene.background = new T.Color('#f3dfd8');
  scene.environment = FV.World.environment(FV.App.renderer); scene.environmentIntensity = 0.55;
  scene.add(new T.HemisphereLight('#fff3ea', '#c79a8a', 0.55));
  const key = new T.DirectionalLight('#ffe9d2', 2.1); key.position.set(2.5, 7, 4.5); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 20 });
  key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03; key.shadow.radius = 5; scene.add(key, key.target);
  for (const [x, z] of [[-1.6, -3.0], [1.6, -3.0]]) { const p = new T.PointLight('#ffd3ac', 4.5, 6, 1.7); p.position.set(x, 2.9, z); scene.add(p); }
  const S = new T.Group(); scene.add(S); // static set, merged per material below

  // shell: marble floor with a rose runner, panelled blush walls, cornice, entrance
  const trim = surface('plaster', '#fff8ef', 0.55), wallM = surface('plaster', '#f6d5cd', 0.93).clone(), brass = FV.Materials.hardware('gold'), W = ROOM.x1 - ROOM.x0, D = ROOM.z1 - ROOM.z0; wallM.normalScale.setScalar(0.4);
  const floor = M(FV.Surf.planeUV(new T.PlaneGeometry(W, D)), surface('tiles', '#fff3e8', 0.22, { clearcoat: 0.5, clearcoatRoughness: 0.15 }), false);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  S.add(at(box(2.1, 0.022, 7.3, surface('boucle', PAL.rose, 0.95), 0.01, 1, false), 0, 0.011, 1)); for (const x of [-0.96, 0.96]) S.add(at(box(0.05, 0.026, 7.3, surface('boucle', '#f3cf9a', 0.9), 0.01, 1, false), x, 0.012, 1));
  const walls = [], wall = (w, x, z, ry, skip) => {
    const g = new T.Group(); at(g, x, 0, z, ry); scene.add(g); walls.push(g); const m = M(FV.Surf.planeUV(new T.PlaneGeometry(w, ROOM.h)), wallM, false); m.receiveShadow = true; g.add(at(m, 0, ROOM.h / 2, 0));
    g.add(at(box(w, 0.2, 0.05, trim, 0.016, 2, false), 0, 0.1, 0.02), at(box(w, 0.06, 0.08, trim, 0.02, 2, false), 0, ROOM.h - 0.24, 0.03), at(box(w, 0.14, 0.14, trim, 0.05, 3, false), 0, ROOM.h - 0.07, 0.05));
    for (let i = 0, n = Math.round(w / 0.24); i < n; i++) g.add(at(box(0.1, 0.07, 0.06, trim, 0.012, 1, false), (i + 0.5) / n * w - w / 2, ROOM.h - 0.175, 0.045));
    const n = Math.round(w / 1.7); for (let i = 0; i < n; i++) { const px = (i + 0.5) / n * w - w / 2; if (skip && skip(px)) continue; g.add(at(A.panel(w / n - 0.26, 2.5, trim, 0.04, 0.022), px, 1.65, 0.008)); }
    return g;
  };
  const back = wall(W, 0, ROOM.z0, 0, x => Math.abs(x) < 2.6); wall(D, ROOM.x0, 0, Math.PI / 2, x => x < -2.6); wall(D, ROOM.x1, 0, -Math.PI / 2); const front = wall(W, 0, ROOM.z1, Math.PI, x => Math.abs(x) < 1.6);
  // three lit arched niches behind the mannequins
  for (const [x, c] of [[-1.6, '#9fc0b8'], [0, '#e58f94'], [1.6, '#9fc0b8']]) {
    const n = M(A.unitUV(new T.ShapeGeometry(A.archShape(1.2, 2.32, true), 28), 1, 1), surface('plaster', c, 0.9), false); n.receiveShadow = true; back.add(at(n, x, 0.02, 0.012));
    const fr = A.archShape(1.42, 2.44, true); fr.holes.push(new T.Path(A.archShape(1.2, 2.32, true).getPoints(24).reverse())); back.add(at(M(new T.ExtrudeGeometry(fr, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 28 }), trim, false), x, 0, 0.012));
  }
  for (const x of [-2.52, -0.8, 0.8, 2.52]) { const s = A.group(at(box(0.05, 0.16, 0.03, brass, 0.012, 2, false), 0, 0, 0.09), A.tube([[0, -0.02, 0.1], [0, -0.05, 0.16], [0, 0.03, 0.2]], 0.008, brass, 10, 6), at(M(FV.Surf.turned([[0, 0], [0.035, 0], [0.075, 0.07], [0.08, 0.14], [0.055, 0.16]], 24), P('#fff2cf', 0.3, { emissive: new T.Color('#ffdf9c'), emissiveIntensity: 1.1 }), false), 0, 0.03, 0.2)); back.add(at(s, x, 1.72, 0)); }
  const dg = A.door(1.7, 2.35, PAL.teal, { double: true, glazed: true, noStep: true }); front.add(at(dg, 0, 0, 0.01));
  const sign = A.sign('Atelier Rosé', 2.7, 0.36, '#7e2338'); sign.position.set(0, 3.08, 0.06); back.add(sign);
  // chandelier
  const ch = new T.Group(); ch.scale.setScalar(0.72); S.add(at(ch, 0, 3.2, 1.9)); ch.add(A.tube([[0, 0.56, 0], [0, 0.4, 0]], 0.012, brass, 4, 8), M(FV.Surf.turned([[0, -0.16], [0.03, -0.13], [0.05, -0.06], [0.02, 0], [0.06, 0.1], [0.03, 0.22], [0.045, 0.32], [0.015, 0.4], [0, 0.4]], 24), brass, false));
  const bulb = P('#fff2cf', 0.3, { emissive: new T.Color('#ffdf9c'), emissiveIntensity: 1.25 }), gem = FV.Materials.hardware('gem');
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, c = Math.cos(a), s = Math.sin(a), r = 0.52; ch.add(A.tube([[0, 0.05, 0], [c * r * 0.4, -0.12, s * r * 0.4], [c * r * 0.85, -0.08, s * r * 0.85], [c * r, 0.06, s * r]], 0.011, brass, 16, 6), at(M(FV.Surf.turned([[0, 0], [0.05, 0.012], [0.055, 0.025], [0, 0.02]], 18), brass, false), c * r, 0.06, s * r), at(M(FV.Surf.turned([[0, 0], [0.03, 0], [0.042, 0.05], [0.026, 0.1], [0, 0.135]], 16), bulb, false), c * r, 0.08, s * r)); for (let k = 0; k < 3; k++) { const g = M(new T.OctahedronGeometry(0.018 - k * 0.003), gem, false); g.scale.y = 1.5; ch.add(at(g, c * r, 0.02 - k * 0.045, s * r)); } }
  ch.traverse(o => { o.castShadow = false; });

  // mannequin podiums (back wall)
  const podM = surface('marble', '#fff6ee', 0.25, { clearcoat: 0.5, clearcoatRoughness: 0.2 });
  for (const x of [-1.6, 0, 1.6]) { const p = M(FV.Surf.turned([[0.52, 0], [0.515, 0.015], [0.495, 0.03], [0.495, 0.095], [0.485, 0.112], [0.46, 0.12], [0, 0.12]], 64, false), podM), r = M(new T.TorusGeometry(0.497, 0.008, 8, 72), brass, false); r.rotation.x = Math.PI / 2; p.receiveShadow = true; S.add(at(p, x, 0, -3.4), at(r, x, 0.06, -3.4)); }
  // clothing rail (left wall)
  const rx = ROOM.x0 + 0.7; S.add(A.tube([[rx, 0.02, -3.2], [rx, 1.82, -3.2], [rx, 1.95, -3.08], [rx, 1.95, 3.08], [rx, 1.82, 3.2], [rx, 0.02, 3.2]], 0.019, brass, 120, 12)); for (const z of [-3.2, 3.2]) S.add(at(M(FV.Surf.turned([[0, 0], [0.13, 0], [0.13, 0.015], [0.03, 0.035], [0.02, 0.07]], 28, false), brass), rx, 0, z)); S.add(at(box(0.66, 0.07, 6.1, podM, 0.02, 2), rx - 0.2, 0.035, 0));
  // shoe wall + bag shelf (right wall)
  const shelfM = surface('grain', '#f6e0cc', 0.5); S.add(at(box(0.04, 2.36, 6.3, surface('plaster', '#9fc0b8', 0.9), 0.015, 1, false), ROOM.x1 - 0.02, 1.36, 0));
  for (const y of [0.5, 1.05, 1.6, 2.15]) { const s = at(box(0.42, 0.036, 6.2, shelfM, 0.014, 2), ROOM.x1 - 0.24, y, 0); s.receiveShadow = true; S.add(s, at(box(0.014, 0.018, 6.18, brass, 0.006, 1, false), ROOM.x1 - 0.453, y, 0)); }
  for (const z of [-3.13, -1.6, 0, 1.6, 3.13]) S.add(at(box(0.4, 2.36, 0.035, shelfM, 0.012, 2), ROOM.x1 - 0.23, 1.36, z)); S.add(at(box(0.46, 0.09, 6.34, shelfM, 0.03, 3), ROOM.x1 - 0.23, 2.58, 0), at(box(0.44, 0.18, 6.3, shelfM, 0.03, 2), ROOM.x1 - 0.23, 0.09, 0));
  // jewellery counter (front right)
  const cw = surface('grain', PAL.teal, 0.45, { clearcoat: 0.4, clearcoatRoughness: 0.3 }); S.add(at(box(2.2, 0.84, 0.7, cw, 0.03, 3), 3.1, 0.47, 2.6), at(box(2.28, 0.08, 0.78, cw, 0.03, 2), 3.1, 0.04, 2.6), at(box(2.28, 0.04, 0.78, podM, 0.016, 3), 3.1, 0.905, 2.6));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S.add(at(A.panel(0.44, 0.56, brass, 0.016, 0.012), 3.1 + (i - 1.5) * 0.53, 0.48, 2.6 + s * 0.352));
  const glass = M(new T.BoxGeometry(2.2, 0.32, 0.7), new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.14, depthWrite: false }), false); glass.position.set(3.1, 1.085, 2.6); scene.add(glass);
  for (const x of [-1.095, 1.095]) for (const z of [-0.345, 0.345]) S.add(at(box(0.014, 0.32, 0.014, brass, 0.005, 1, false), 3.1 + x, 1.085, 2.6 + z)); for (const z of [-0.345, 0.345]) S.add(at(box(2.2, 0.014, 0.014, brass, 0.005, 1, false), 3.1, 1.245, 2.6 + z)); for (const x of [-1.095, 1.095]) S.add(at(box(0.014, 0.014, 0.69, brass, 0.005, 1, false), 3.1 + x, 1.245, 2.6));
  // fitting room (front left): velvet curtains on a brass rail, open side, arched mirror
  const velvet = surface('linen', '#9b2d3c', 0.8, { side: T.DoubleSide, sheen: 1, sheenRoughness: 0.4, sheenColor: new T.Color('#e58f94') }); // front curtain, then a tied pair at the open side
  S.add(at(A.curtain(1.72, 2.42, velvet, { folds: 13 }), -4.2, 0.03, 2.82), at(A.curtain(0.8, 2.42, velvet, { folds: 7, tie: 1 }), -3.38, 0.03, 3.2, Math.PI / 2), at(A.curtain(0.8, 2.42, velvet, { folds: 7, tie: -1 }), -3.38, 0.03, 4.5, Math.PI / 2));
  S.add(A.tube([[ROOM.x0, 2.48, 2.82], [-3.52, 2.48, 2.82], [-3.38, 2.48, 2.96], [-3.38, 2.48, ROOM.z1]], 0.018, brass, 60, 10), at(M(new T.CylinderGeometry(0.62, 0.62, 0.02, 56), surface('boucle', '#f3cfc4', 0.95), false), -4.7, 0.012, 3.85));
  const mf = A.archShape(1.0, 2.1, true, 0); mf.holes.push(new T.Path(A.archShape(0.86, 2.03, true).getPoints(24).reverse())); const mir = A.group(at(M(new T.ExtrudeGeometry(mf, { depth: 0.03, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 3, curveSegments: 28 }), brass, false), 0, 0, 0), at(M(A.unitUV(new T.ShapeGeometry(A.archShape(0.88, 2.04, true), 28), 0.88, 2.04), A.mirrorGlass(), false), 0, 0, 0.01)); S.add(at(mir, ROOM.x0 + 0.02, 0.18, 3.85, Math.PI / 2));
  S.add(at(FV.Decor.build({ id: 'pouf', color: '#e7b3a8' }), -5.45, 0, 4.6)); const fsign = A.sign('Fitting room', 1.3, 0.22, '#7e2338'); fsign.position.set(-4.2, 2.72, 2.84); S.add(fsign); S.add(at(A.sign('Fitting room', 1.3, 0.22, '#7e2338'), -4.2, 2.72, 2.8, Math.PI));
  // corner plants + bench
  for (const [x, z] of [[-5.45, -4.45], [5.45, -4.45]]) { const t = A.topiary(PAL.rose); t.scale.setScalar(1.15); S.add(at(t, x, 0, z)); }
  FV.Surf.batch(S); walls.forEach(g => FV.Surf.batch(g));

  const displays = new T.Group(); scene.add(displays);
  const signs = new T.Group(); scene.add(signs);
  const world = {
    scene, displays, room: ROOM, colliders: [
      { x0: ROOM.x0, x1: ROOM.x0 + 1.0, z0: -3.3, z1: 3.3 }, { x0: ROOM.x1 - 0.5, x1: ROOM.x1, z0: -3.2, z1: 3.2 },
      { x0: 2.0, x1: 4.2, z0: 2.25, z1: 2.95 }, { x0: -2.2, x1: 2.2, z0: -4.0, z1: -2.85 }, { x0: -5.0, x1: -3.3, z0: 2.7, z1: 2.95 }, { x: -2.6, z: 1.2, r: 0.35 }
    ],
    bounds: { x0: ROOM.x0 + 0.35, x1: ROOM.x1 - 0.35, z0: ROOM.z0 + 0.35, z1: ROOM.z1 - 0.3 },
    spawn: { x: 0, z: 3.9, heading: Math.PI },
    exitZone: { x0: -0.9, x1: 0.9, z0: 4.55, z1: 5 },
    fitZone: { x0: -5.6, x1: -3.6, z0: 3.0, z1: 4.8 },
    /** Hide walls and wall signs the camera is behind, so the room reads as a cut-away. */
    cull(cam) { for (const o of [...walls, ...signs.children]) o.visible = (cam.x - o.position.x) * Math.sin(o.rotation.y) + (cam.z - o.position.z) * Math.cos(o.rotation.y) > 0; },
    stamp: '',
    /** Rebuild displays if the weekly rotation changed (or on first visit). */
    refresh() {
      const C = FV.Catalog, stamp = C.featured().id + '|' + C.limitedNow().join(',') + '|' + ((C.season() || {}).id || '');
      if (stamp === world.stamp) return;
      world.stamp = stamp; fill(world, signs);
    }
  };
  return world;
}

// ---------- display builders ----------
let ref = null; // { rig, dresser, body }
function refRig() {
  if (ref) return ref;
  const keep = FV.body;
  const rig = FV.Character.build(FV.APPEARANCE.sanitize(Object.assign({}, FV.APPEARANCE.PRESETS[0].look, { hairStyle: 'bald' })));
  ref = { rig, body: FV.body, dresser: FV.Clothing.Dresser(rig) }; FV.body = keep;
  return ref;
}
/** Detach a single catalogue item from the reference rig as a standalone Group (world-space geometry kept). */
function itemModel(it, entry) {
  const R = refRig(), keep = FV.body; FV.body = R.body;
  try { R.dresser.sync({ [it.slot]: entry || FV.Store.entryFor(it) }); } finally { FV.body = keep; }
  R.rig.root.updateMatrixWorld(true);
  const w = R.dresser.worn[it.slot], g = new T.Group();
  if (w) { for (const m of w.meshes) { g.add(FV.Skin.freeze(m)); m.parent.remove(m); m.geometry.dispose(); } delete R.dresser.worn[it.slot]; }
  const box = new T.Box3().setFromObject(g), c = box.getCenter(new T.Vector3());
  for (const ch of g.children) ch.position.sub(new T.Vector3(c.x, box.min.y, c.z));
  g.userData.size = box.getSize(new T.Vector3());
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.userData.itemId = it.id; } });
  g.userData.itemId = it.id;
  return g;
}
const mannequinMat = () => P('#f4efea', 0.55);
function mannequin(look) {
  const keep = FV.body;
  const rig = FV.Character.build(FV.APPEARANCE.sanitize(Object.assign({}, FV.APPEARANCE.PRESETS[0].look, { hairStyle: 'bald', makeup: 0 })));
  const body = FV.body, mat = mannequinMat();
  rig.root.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = true; } });
  const eq = {}; look.forEach((id, k) => { const it = FV.itemById(id); if (it) eq[it.slot] = FV.Store.entryFor(it, { color: displayColor(it, k + look.length) }); });
  const dr = FV.Clothing.Dresser(rig); dr.sync(eq);
  for (const w of Object.values(dr.worn)) for (const m of w.meshes) m.traverse(o => { o.castShadow = false; }); // body silhouette casts; garments don't (halves shadow draws)
  FV.Anim.pose(rig, body, 0, 0, 0, 0, 'stand');
  FV.body = keep;
  rig.root.traverse(o => { if (o.isMesh) o.userData.itemId = o.userData.itemId || look[0]; });
  rig.root.userData.look = look;
  return rig;
}
/** Pick a full outfit for a mannequin from a collection: dress or top+bottom, shoes, plus one accessory. */
function outfitFrom(colId, n) {
  const pool = FV.ITEMS.filter(i => i.col.includes(colId));
  const pick = (slots, k) => { const l = pool.filter(i => slots.includes(i.slot)); return l.length ? l[k % l.length] : null; };
  const look = [];
  const dress = n % 2 === 1 ? pick(['dress'], n) : null;
  if (dress) look.push(dress); else { const t = pick(['top'], n), b = pick(['bottom'], n); if (t) look.push(t); if (b) look.push(b); }
  if (!look.length) { const d = pick(['dress'], n); if (d) look.push(d); }
  for (const s of [['shoes'], ['outer'], ['bag'], ['hat', 'eyes', 'neck']]) { const x = pick(s, n); if (x && (s[0] !== 'outer' || n === 0)) look.push(x); }
  return look.map(i => i.id);
}

/** Colourway that reads against the white mannequin: skip near-white options, rotate by k for variety. */
function displayColor(it, k) {
  const c = it.colorways, lum = h => { const n = parseInt(h.slice(1), 16); return (0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255; };
  const ok = c.filter(h => lum(h) < 0.78); const pool = ok.length ? ok : c; return pool[k % pool.length];
}
/** Static batching: bake every display mesh into world space and merge by material (one draw call per material).
 *  Invisible box proxies keep each display tappable. Cuts the interior from ~900 to well under 100 draw calls. */
const pickMat = new T.MeshBasicMaterial({ visible: false });
/** Mirrored instances (left shoe/hand) invert triangle winding when baked; swap two vertices per triangle to fix it. */
function flipWinding(g) {
  for (const a of Object.values(g.attributes)) { const n = a.itemSize, arr = a.array; for (let t = 0; t < a.count; t += 3) for (let k = 0; k < n; k++) { const i1 = (t + 1) * n + k, i2 = (t + 2) * n + k, v = arr[i1]; arr[i1] = arr[i2]; arr[i2] = v; } }
}
function bake(D) {
  D.updateMatrixWorld(true);
  const groups = new Map(), proxies = [], loose = [];
  for (const child of D.children) {
    const box = new T.Box3().setFromObject(child);
    const look = child.userData.look || (child.userData.itemId ? [child.userData.itemId] : null);
    if (look && !box.isEmpty()) {
      const s = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
      const p = new T.Mesh(new T.BoxGeometry(Math.max(s.x, 0.08), Math.max(s.y, 0.08), Math.max(s.z, 0.08)), pickMat); p.position.copy(c); p.userData.look = look; p.userData.itemId = look[0]; proxies.push(p);
    }
    const sk = []; child.traverse(m => { if (m.isSkinnedMesh && m.visible) sk.push(m); });
    for (const m of sk) { const f = FV.Skin.freeze(m); f.applyMatrix4(child.matrixWorld.clone().invert()); child.add(f); f.updateMatrixWorld(true); m.parent.remove(m); m.geometry.dispose(); }
    child.traverse(m => {
      if (!m.isMesh || !m.visible) return;
      if (m.material.transparent) { loose.push(m); return; }
      const k = m.material.uuid + '|' + m.castShadow;
      (groups.get(k) || groups.set(k, []).get(k)).push(m);
    });
  }
  const out = [];
  for (const list of groups.values()) {
    const geos = list.map(m => { let g = m.geometry.clone().applyMatrix4(m.matrixWorld); if (g.index) g = g.toNonIndexed(); if (m.matrixWorld.determinant() < 0) flipWinding(g); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; });
    const merged = mergeGeometries(geos, false); geos.forEach(g => g.dispose());
    if (!merged) { loose.push(...list); continue; }
    const mm = M(merged, list[0].material, list[0].castShadow); mm.receiveShadow = true; mm.matrixAutoUpdate = false; out.push(mm);
  }
  for (const m of loose) { D.attach(m); }
  const old = D.children.filter(c => !loose.includes(c));
  for (const c of old) { D.remove(c); FV.Assets.disposeTree(c); }
  D.add(...out, ...proxies);
}

function dispose(group) { for (const c of group.children.slice()) { group.remove(c); FV.Assets.disposeTree(c); } }

function fill(world, signs) {
  const D = world.displays, C = FV.Catalog; FV.lod = 0.55; dispose(D); dispose(signs);
  const fc = C.featured(), season = C.season(), lim = C.limitedNow();
  // mannequins: featured collection
  [-1.6, 0, 1.6].forEach((x, n) => { const r = mannequin(outfitFrom(fc.id, n)); r.root.position.set(x, 0.12, -3.4); D.add(r.root); });
  const s1 = label(`Featured · ${fc.name}`, 2.3, 0.22); s1.position.set(0, 2.68, ROOM.z0 + 0.14); signs.add(s1);
  // rail: new arrivals + season (tops, dresses, outerwear) hung from the rail
  const railIds = [...(season ? season.items : []), ...FV.ITEMS.filter(i => i.drop === C.NEW_DROP).map(i => i.id)]
    .map(id => FV.itemById(id)).filter(i => i && ['top', 'dress', 'outer'].includes(i.slot));
  [...new Set(railIds)].slice(0, 7).forEach((it, k) => {
    const g = itemModel(it), h = g.userData.size.y;
    g.position.set(ROOM.x0 + 0.7, 1.9 - h, -2.8 + k * 0.9); g.rotation.y = Math.PI / 2; D.add(g);
    const hook = M(new T.TorusGeometry(0.03, 0.004, 6, 16, Math.PI * 1.4), FV.Materials.hardware('gold'), false); hook.position.set(ROOM.x0 + 0.7, 1.93, -2.8 + k * 0.9); hook.rotation.y = Math.PI / 2; D.add(hook);
  });
  const s2 = label(season ? `New · ${season.name}` : 'New arrivals', 2.2, 0.3, '#fbf2e6', '#5a2233'); s2.position.set(ROOM.x0 + 0.06, 2.6, 0); s2.rotation.y = Math.PI / 2; signs.add(s2);
  // shoe wall (3 upper shelves) + bag shelf (lowest)
  const shoes = FV.ITEMS.filter(i => i.slot === 'shoes'), bags = FV.ITEMS.filter(i => i.slot === 'bag');
  const off = C.week() % 4;
  [1.05, 1.6, 2.15].forEach((y, row) => [0, 1, 2, 3].forEach(k => {
    const it = shoes[(off + row * 4 + k) % shoes.length]; if (lim.includes(it.id) && row) return;
    const g = itemModel(it); g.scale.setScalar(Math.min(1.15, 0.5 / Math.max(0.01, g.userData.size.y))); g.position.set(ROOM.x1 - 0.24, y + 0.018, -2.4 + k * 1.6); g.rotation.y = -Math.PI / 2 + 0.5; D.add(g);
  }));
  [0, 1, 2, 3].forEach(k => { const it = bags[(off * 3 + k) % bags.length]; const g = itemModel(it); g.position.set(ROOM.x1 - 0.26, 0.518, -2.4 + k * 1.6); g.rotation.y = -Math.PI / 2; D.add(g); });
  const s3 = label('Shoes & bags', 2.0, 0.3, '#fbf2e6', '#5a2233'); s3.position.set(ROOM.x1 - 0.08, 2.84, 0); s3.rotation.y = -Math.PI / 2; signs.add(s3);
  // jewellery counter: limited pieces first, then jewellery + eyewear
  const jew = [...lim.map(id => FV.itemById(id)).filter(i => ['ears', 'neck', 'wrist', 'ring', 'eyes', 'hairacc', 'hat'].includes(i.slot)),
    ...FV.ITEMS.filter(i => ['neck', 'ears', 'wrist', 'eyes'].includes(i.slot))].filter((v, i, a) => a.indexOf(v) === i);
  jew.slice((off * 2) % 6, (off * 2) % 6 + 5).forEach((it, k) => {
    const g = itemModel(it), s = g.userData.size, sc = Math.min(2.2, 0.16 / Math.max(s.x, s.y, s.z, 0.01));
    g.scale.setScalar(sc); g.position.set(2.3 + k * 0.4, 0.93, 2.6); g.rotation.y = 0.3; D.add(g);
  });
  const s4 = label('Jewellery', 1.0, 0.17); s4.position.set(3.1, 1.36, 2.6); s4.rotation.y = Math.PI; D.add(s4);
  // limited spotlight plinth near the entrance
  const limIt = FV.itemById(lim[0]);
  if (limIt) {
    const plinth = M(FV.Surf.turned([[0.32, 0], [0.32, 0.08], [0.27, 0.12], [0.235, 0.16], [0.235, 0.72], [0.25, 0.79], [0.3, 0.83], [0.3, 0.88], [0.27, 0.9], [0, 0.9]], 48, false), FV.Surf.surface('marble', '#7e4a5e', 0.3, { clearcoat: 0.5, clearcoatRoughness: 0.2 })); plinth.position.set(-2.6, 0, 1.2); D.add(plinth);
    const g = itemModel(limIt), s = g.userData.size, sc = Math.min(1, 0.7 / Math.max(s.x, s.y, s.z, 0.01));
    g.scale.setScalar(sc); g.position.set(-2.6, 0.9, 1.2); g.rotation.y = 0.4; D.add(g);
    const s5 = label(`Limited · ${limIt.name}`, 1.2, 0.17, '#b8862e'); s5.position.set(-2.6, 0.5, 1.5); s5.rotation.y = 0; D.add(s5);
  }
  bake(D); FV.lod = 1;
}

FV.Boutique = { build };
