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

function label(text, w = 2.4, h = 0.36, bg = '#1d1a1f', fg = '#f6efe8') {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = fg; g.font = `italic ${Math.round(c.height * 0.52)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, c.height / 2 + 2);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return M(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t }), false);
}

function build() {
  const scene = new T.Scene();
  scene.background = new T.Color('#efe2dc');
  scene.environment = FV.World.environment(FV.App.renderer); scene.environmentIntensity = 0.55;
  scene.add(new T.HemisphereLight('#fff3ea', '#b49a8d', 0.6));
  const key = new T.DirectionalLight('#fff1e2', 1.7); key.position.set(2, 7, 4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 20 });
  key.shadow.bias = -0.001; key.shadow.normalBias = 0.03; scene.add(key, key.target);
  for (const [x, z] of [[-1.6, -3.2], [1.6, -3.2]]) { const p = new T.PointLight('#ffd8c0', 5, 6, 1.8); p.position.set(x, 3.0, z); scene.add(p); }

  // shell: polished floor, blush walls, cornice, entrance
  const floor = M(new T.PlaneGeometry(ROOM.x1 - ROOM.x0, ROOM.z1 - ROOM.z0), P('#efe6df', 0.28), false);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const runner = M(new T.PlaneGeometry(2.2, 7.4), P('#d4506b', 0.95), false); runner.rotation.x = -Math.PI / 2; runner.position.set(0, 0.004, 1); runner.receiveShadow = true; scene.add(runner);
  const wallM = P('#f1d9d6', 0.92);
  for (const [w, x, z, ry] of [[12, 0, ROOM.z0, 0], [10, ROOM.x0, 0, Math.PI / 2], [10, ROOM.x1, 0, -Math.PI / 2], [12, 0, ROOM.z1, Math.PI]]) {
    const m = M(new T.PlaneGeometry(w, ROOM.h), wallM, false); m.position.set(x, ROOM.h / 2, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m);
  }
  const trim = P('#fbf6f1', 0.5);
  for (const [w, x, z, ry] of [[12, 0, ROOM.z0 + 0.03, 0], [10, ROOM.x0 + 0.03, 0, Math.PI / 2], [10, ROOM.x1 - 0.03, 0, -Math.PI / 2]]) {
    const b = M(new T.BoxGeometry(w, 0.12, 0.04), trim, false); b.position.set(x, 0.06, z); b.rotation.y = ry; scene.add(b);
    const c = M(new T.BoxGeometry(w, 0.1, 0.06), trim, false); c.position.set(x, ROOM.h - 0.05, z); c.rotation.y = ry; scene.add(c);
  }
  const door = M(new T.PlaneGeometry(1.8, 2.6), P('#2f6f73', 0.45), false); door.position.set(0, 1.3, ROOM.z1 - 0.01); door.rotation.y = Math.PI; scene.add(door);
  const sign = label('Atelier Rosé', 3.2, 0.5); sign.position.set(0, 3.05, ROOM.z0 + 0.02); scene.add(sign);

  // mannequin podiums (back wall)
  const podM = P('#fbf7f2', 0.35);
  for (const x of [-1.6, 0, 1.6]) { const p = M(new T.CylinderGeometry(0.48, 0.52, 0.12, 48), podM); p.position.set(x, 0.06, -3.4); p.receiveShadow = true; scene.add(p); }
  // clothing rail (left wall)
  const brass = FV.Materials.hardware('gold');
  const rail = M(new T.CylinderGeometry(0.018, 0.018, 6.4, 12), brass); rail.rotation.x = Math.PI / 2; rail.position.set(ROOM.x0 + 0.7, 1.95, 0); scene.add(rail);
  for (const z of [-3.2, 3.2]) { const post = M(new T.CylinderGeometry(0.018, 0.018, 1.95, 12), brass); post.position.set(ROOM.x0 + 0.7, 0.975, z); scene.add(post); }
  // shoe wall + bag shelf (right wall)
  const shelfM = P('#fbf7f2', 0.45);
  for (const y of [0.5, 1.05, 1.6, 2.15]) { const s = M(new T.BoxGeometry(0.42, 0.035, 6.2), shelfM); s.position.set(ROOM.x1 - 0.24, y, 0); s.receiveShadow = true; scene.add(s); }
  // jewellery counter (front right)
  const counter = M(new T.BoxGeometry(2.2, 0.92, 0.7), P('#fbf6f1', 0.4)); counter.position.set(3.1, 0.46, 2.6); scene.add(counter);
  const glass = M(new T.BoxGeometry(2.2, 0.32, 0.7), new T.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.18, depthWrite: false }), false); glass.position.set(3.1, 1.08, 2.6); scene.add(glass);
  // fitting room (front left): curtain booth + mirror
  const curtainM = P('#9b2d3c', 0.85, { side: T.DoubleSide });
  const curtain = new T.Group(); scene.add(curtain); curtain.position.set(-4.4, 0, 3.6);
  const cg = new T.PlaneGeometry(1.6, 2.4, 24, 1), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 18) * 0.035); cg.computeVertexNormals();
  const cur = M(cg, curtainM); cur.position.set(0.2, 1.3, -0.8); curtain.add(cur);
  const booth = M(new T.BoxGeometry(0.06, 2.6, 1.6), P('#fbf6f1', 0.5)); booth.position.set(1.0, 1.3, 0); curtain.add(booth);
  const mirror = M(new T.PlaneGeometry(0.9, 1.9), new T.MeshStandardMaterial({ color: '#dfe8ec', roughness: 0.02, metalness: 1, envMapIntensity: 1.2 }), false);
  mirror.position.set(ROOM.x0 + 0.02, 1.15, 3.6); mirror.rotation.y = Math.PI / 2; scene.add(mirror);
  const fsign = label('Fitting room', 1.6, 0.26, '#fbf6f1', '#1d1a1f'); fsign.position.set(ROOM.x0 + 0.03, 2.4, 3.6); fsign.rotation.y = Math.PI / 2; scene.add(fsign);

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
  if (w) { for (const m of w.meshes) g.attach(m); delete R.dresser.worn[it.slot]; }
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
  const D = world.displays, C = FV.Catalog; dispose(D); dispose(signs);
  const fc = C.featured(), season = C.season(), lim = C.limitedNow();
  // mannequins: featured collection
  [-1.6, 0, 1.6].forEach((x, n) => { const r = mannequin(outfitFrom(fc.id, n)); r.root.position.set(x, 0.12, -3.4); D.add(r.root); });
  const s1 = label(`Featured · ${fc.name}`, 3.0, 0.34); s1.position.set(0, 2.55, ROOM.z0 + 0.03); signs.add(s1);
  // rail: new arrivals + season (tops, dresses, outerwear) hung from the rail
  const railIds = [...(season ? season.items : []), ...FV.ITEMS.filter(i => i.drop === 'v3').map(i => i.id)]
    .map(id => FV.itemById(id)).filter(i => i && ['top', 'dress', 'outer'].includes(i.slot));
  [...new Set(railIds)].slice(0, 7).forEach((it, k) => {
    const g = itemModel(it), h = g.userData.size.y;
    g.position.set(ROOM.x0 + 0.7, 1.9 - h, -2.8 + k * 0.9); g.rotation.y = Math.PI / 2; D.add(g);
    const hook = M(new T.TorusGeometry(0.03, 0.004, 6, 16, Math.PI * 1.4), FV.Materials.hardware('gold'), false); hook.position.set(ROOM.x0 + 0.7, 1.93, -2.8 + k * 0.9); hook.rotation.y = Math.PI / 2; D.add(hook);
  });
  const s2 = label(season ? `New · ${season.name}` : 'New arrivals', 2.2, 0.3, '#fbf6f1', '#1d1a1f'); s2.position.set(ROOM.x0 + 0.02, 2.55, 0); s2.rotation.y = Math.PI / 2; signs.add(s2);
  // shoe wall (3 upper shelves) + bag shelf (lowest)
  const shoes = FV.ITEMS.filter(i => i.slot === 'shoes'), bags = FV.ITEMS.filter(i => i.slot === 'bag');
  const off = C.week() % 4;
  [1.05, 1.6, 2.15].forEach((y, row) => [0, 1, 2, 3].forEach(k => {
    const it = shoes[(off + row * 4 + k) % shoes.length]; if (lim.includes(it.id) && row) return;
    const g = itemModel(it); g.scale.setScalar(Math.min(1.15, 0.5 / Math.max(0.01, g.userData.size.y))); g.position.set(ROOM.x1 - 0.24, y + 0.018, -2.4 + k * 1.6); g.rotation.y = -Math.PI / 2 + 0.5; D.add(g);
  }));
  [0, 1, 2, 3].forEach(k => { const it = bags[(off * 3 + k) % bags.length]; const g = itemModel(it); g.position.set(ROOM.x1 - 0.26, 0.518, -2.4 + k * 1.6); g.rotation.y = -Math.PI / 2; D.add(g); });
  const s3 = label('Shoes & bags', 2.0, 0.3, '#fbf6f1', '#1d1a1f'); s3.position.set(ROOM.x1 - 0.02, 2.7, 0); s3.rotation.y = -Math.PI / 2; signs.add(s3);
  // jewellery counter: limited pieces first, then jewellery + eyewear
  const jew = [...lim.map(id => FV.itemById(id)).filter(i => ['ears', 'neck', 'wrist', 'ring', 'eyes', 'hairacc', 'hat'].includes(i.slot)),
    ...FV.ITEMS.filter(i => ['neck', 'ears', 'wrist', 'eyes'].includes(i.slot))].filter((v, i, a) => a.indexOf(v) === i);
  jew.slice((off * 2) % 6, (off * 2) % 6 + 5).forEach((it, k) => {
    const g = itemModel(it), s = g.userData.size, sc = Math.min(2.2, 0.16 / Math.max(s.x, s.y, s.z, 0.01));
    g.scale.setScalar(sc); g.position.set(2.3 + k * 0.4, 0.93, 2.6); g.rotation.y = 0.3; D.add(g);
  });
  const s4 = label('Jewellery', 1.2, 0.22, '#1d1a1f'); s4.position.set(3.1, 1.32, 2.96); s4.rotation.y = Math.PI; signs.add(s4);
  // limited spotlight plinth near the entrance
  const limIt = FV.itemById(lim[0]);
  if (limIt) {
    const plinth = M(new T.CylinderGeometry(0.3, 0.32, 0.9, 32), P('#1d1a1f', 0.35)); plinth.position.set(-2.6, 0.45, 1.2); D.add(plinth);
    const g = itemModel(limIt), s = g.userData.size, sc = Math.min(1, 0.7 / Math.max(s.x, s.y, s.z, 0.01));
    g.scale.setScalar(sc); g.position.set(-2.6, 0.9, 1.2); g.rotation.y = 0.4; D.add(g);
    const s5 = label(`Limited · ${limIt.name}`, 1.6, 0.22, '#b8862e'); s5.position.set(-2.6, 0.62, 1.53); s5.rotation.y = 0; D.add(s5);
  }
  bake(D);
}

FV.Boutique = { build };
