/* FASHIONVERSE — boot, renderer, camera, modes (Studio / Plaza / Loft), input, NPC talk, photo mode. */
import * as THREE from 'three';
const T = THREE, Store = FV.Store;
const $ = s => document.querySelector(s);
const stage = $('#stage');
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- quality tiers (persisted separately from the save; never affects gameplay) ----------
const SETTINGS_KEY = 'fashionverse.settings';
const QUALITY = {
  low: { label: 'Battery', ratio: 1, shadows: false, shadowMap: 512, post: false, samples: 0 },
  medium: { label: 'Balanced', ratio: 1.5, shadows: true, shadowMap: 1024, post: true, samples: 2 },
  high: { label: 'High', ratio: 2, shadows: true, shadowMap: 2048, post: true, samples: 4 }
};
const settings = (() => { try { return Object.assign({ quality: isTouch ? 'medium' : 'high', light: 'neutral' }, JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}); } catch (e) { return { quality: isTouch ? 'medium' : 'high', light: 'neutral' }; } })();
if (!QUALITY[settings.quality]) settings.quality = 'medium';
const saveSettings = () => { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ } };

const renderer = new T.WebGLRenderer({ antialias: settings.quality === 'low', preserveDrawingBuffer: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(QUALITY[settings.quality].ratio, devicePixelRatio));
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
const post = FV.Post(renderer);
/** Draw the current scene through the quality tier's pipeline. */
function draw(hi) { const q = QUALITY[settings.quality]; post.render(current(), camera, { enabled: q.post, samples: hi ? Math.min(2, q.samples) : q.samples, dof: photo ? 15 : 0, focus: orbit.radius + 0.35 }); }
stage.prepend(renderer.domElement);

// The opening title (index.html) stays up while the world is built behind it; each step lets the page repaint.
const splash = window.Splash || { step() {}, done() {}, fail() {} };
const step = (k, msg) => { splash.step(k, msg); return new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); })); }); };
renderer.domElement.addEventListener('webglcontextlost', () => setTimeout(() => { if (renderer.getContext().isContextLost()) splash.fail('The graphics were interrupted. Your progress is saved.'); }, 3000));
await step(0.25, 'Threading the needles…');

// Critical models (hands) are fetched before the first rig build; garments load lazily.
await Promise.race([FV.Assets.preload(), new Promise(r => setTimeout(r, 4000))]);
const camera = new T.PerspectiveCamera(32, 1, 0.03, 120);
await step(0.35, 'Setting up the studio…');
const studio = FV.World.buildStudio(), env = FV.World.environment(renderer);
await step(0.45, 'Paving the plaza…');
const plaza = FV.World.buildPlaza();
await step(0.65, 'Furnishing the loft…');
const loft = FV.World.buildLoft();
for (const w of [studio, plaza, loft]) { w.scene.environment = env; w.scene.environmentIntensity = 0.6; }
studio.setPreset(FV.World.STUDIO_PRESETS[settings.light] ? settings.light : 'neutral');

/** Dynamic resolution: a device that cannot hold ~20 fps renders the live view smaller (never below 60 %), and
 * recovers when there is headroom. Photos are always rendered at full resolution. */
const auto = { on: true, scale: 1, slow: 0, fast: 0 };
function autoScale(ms) {
  if (!auto.on || document.hidden || ms > 3000) return;
  auto.slow = ms > 50 ? auto.slow + 1 : 0; auto.fast = ms < 28 ? auto.fast + 1 : 0;
  const s = auto.slow >= 4 ? Math.max(0.6, auto.scale - 0.2) : auto.fast >= 240 ? Math.min(1, auto.scale + 0.1) : auto.scale;
  if (auto.slow >= 4) auto.slow = 0; if (auto.fast >= 240) auto.fast = 0;
  if (s === auto.scale) return;
  auto.scale = s; renderer.setPixelRatio(Math.min(QUALITY[settings.quality].ratio, devicePixelRatio) * s); resize();
}
function applyQuality() {
  const q = QUALITY[settings.quality];
  auto.scale = 1; auto.slow = auto.fast = 0;
  renderer.setPixelRatio(Math.min(q.ratio, devicePixelRatio));
  renderer.shadowMap.enabled = q.shadows;
  for (const w of [studio, plaza, loft]) w.scene.traverse(o => {
    if (o.isDirectionalLight && o.castShadow) { if (o.shadow.mapSize.x !== q.shadowMap) { o.shadow.mapSize.set(q.shadowMap, q.shadowMap); o.shadow.map && o.shadow.map.dispose(); o.shadow.map = null; } }
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; });
  });
  resize();
}

// ---------- player rig (rebuilt whenever appearance changes) ----------
let rig = null, dresser = null, body = null, rigDirty = false;
function rebuildRig() {
  const parent = rig && rig.root.parent, pos = rig ? rig.root.position.clone() : null, rotY = rig ? rig.root.rotation.y : 0;
  if (rig) { parent && parent.remove(rig.root); FV.Assets.disposeTree(rig.root); }
  rig = FV.Character.build(Store.state.appearance); body = FV.body;
  dresser = FV.Clothing.Dresser(rig); dresser.sync(Store.worn());
  if (parent) { parent.add(rig.root); rig.root.position.copy(pos); rig.root.rotation.y = rotY; }
  FV.App.rig = rig; FV.App.dresser = dresser;
  rigDirty = false;
}

// ---------- orbit camera ----------
let camR = 3.75; // distance actually used after collision
const orbit = { theta: 0.35, phi: 1.45, radius: 3.75, target: new T.Vector3(0, 0.87, 0), min: 0.6, max: 6 };
let camGoal = null; // smooth focus {radius, y, phi}
const pointers = new Map(); let pinch0 = 0, r0 = 0, downAt = null;
const cv = renderer.domElement;
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); r0 = orbit.radius; }
});
cv.addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId); if (!p) return;
  if (pointers.size === 1) { orbit.theta -= (e.clientX - p.x) * 0.008; orbit.phi = clamp(orbit.phi - (e.clientY - p.y) * 0.006, 0.35, 1.68); camGoal = null; }
  p.x = e.clientX; p.y = e.clientY;
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) { orbit.radius = clamp(r0 * pinch0 / d, orbit.min, orbit.max); camGoal = null; } }
});
const up = e => {
  if (downAt && pointers.size === 1 && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 6 && performance.now() - downAt.t < 500) tap(e);
  pointers.delete(e.pointerId); if (pointers.size < 2) pinch0 = 0; downAt = null;
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { pointers.delete(e.pointerId); downAt = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); orbit.radius = clamp(orbit.radius * (1 + Math.sign(e.deltaY) * 0.1), orbit.min, orbit.max); camGoal = null; }, { passive: false });

/** Camera focus presets used by the creator (face / body). */
function focus(kind) {
  if (mode !== 'studio') return;
  const s = body.scale;
  const faceY = (body.hipHeight + 0.50 + body.neck.len + body.head.centerY) * s + studio.groundY - 0.01;
  const V = {
    face: { radius: 1.12, y: faceY, phi: 1.53, theta: 0.2 },
    profile: { radius: 1.25, y: faceY, phi: 1.52, theta: Math.PI / 2 },
    outfit: { radius: 3.0, y: 0.88 * s, phi: 1.5, theta: 0.3 },
    back: { radius: 2.7, y: 0.9 * s, phi: 1.48, theta: Math.PI },
    shoes: { radius: 1.3, y: 0.18 * s, phi: 1.2, theta: 0.5 },
    full: { radius: 3.75, y: 0.87 * s, phi: 1.45, theta: 0.35 }
  };
  camGoal = Object.assign({}, V[kind] || V.full);
  // shortest way round to the requested yaw
  const d = Math.atan2(Math.sin(camGoal.theta - orbit.theta), Math.cos(camGoal.theta - orbit.theta)); camGoal.theta = orbit.theta + d;
}

// ---------- tap: loft furniture select/move ----------
const ray = new T.Raycaster(), ndc = new T.Vector2();
function tap(e) {
  if (mode !== 'loft' && mode !== 'boutique') return;
  const r = cv.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (mode === 'boutique') {
    const hit = ray.intersectObjects(boutique.displays.children, true).find(h => h.object.userData.itemId);
    if (hit) (hit.object.userData.look || [hit.object.userData.itemId]).forEach((id, i, a) => FV.UI.showItem(id, i < a.length - 1));
    return;
  }
  const hitF = ray.intersectObjects(loft.furniture.children, true)[0];
  if (hitF && hitF.object.userData.uid) { FV.UI.selectFurniture(hitF.object.userData.uid); return; }
  const sel = FV.UI.selUid && Store.loftItem(FV.UI.selUid);
  const hit = ray.intersectObject(loft.floor)[0];
  if (sel && hit) { const [x, z] = loft.clamp(sel, snap(hit.point.x), snap(hit.point.z)); Store.placeItem(sel.uid, x, z); }
}
const snap = v => Math.round(v * 4) / 4;

// ---------- modes ----------
const player = { x: 0, z: 6, heading: Math.PI, speed: 0, phase: 0, zoneLatch: '' };
let mode = 'studio', npcs = [], talkingTo = null, photo = false, poseId = 'stand';
let boutique = null; // built lazily on first visit
const worlds = { plaza, loft };
const MODES = ['studio', 'plaza', 'loft', 'boutique'];
function setMode(m, from) {
  if (mode === 'boutique' && m !== 'boutique') Store.clearPreview(); // try-ons never leave the shop
  if (m === 'boutique' && !boutique) { boutique = worlds.boutique = FV.Boutique.build(); }
  if (m === 'boutique') boutique.refresh();
  mode = m; closeTalk();
  for (const k of MODES) { document.body.classList.toggle(k, k === m); $('#mode-' + k).setAttribute('aria-pressed', String(k === m)); }
  const hint = $('#hint');
  if (m === 'studio') {
    studio.scene.add(rig.root); rig.root.position.set(0, studio.groundY, 0); rig.root.rotation.y = 0;
    Object.assign(orbit, { theta: 0.35, phi: 1.45, radius: 3.75, min: 0.6, max: 6 }); orbit.target.set(0, 0.87 * body.scale, 0); camGoal = null;
    hint.textContent = 'Drag to rotate · Scroll / pinch to zoom';
  } else {
    const w = worlds[m], sp = m === 'plaza' && from === 'loft' ? plaza.fromLoft : m === 'plaza' && from === 'boutique' ? plaza.fromShop : w.spawn;
    w.scene.add(rig.root);
    Object.assign(player, { x: sp.x, z: sp.z, heading: sp.heading, speed: 0, zoneLatch: '' });
    Object.assign(orbit, m === 'plaza' ? { theta: sp.heading + Math.PI, phi: 1.2, radius: 5.5, min: 2.2, max: 11 } : m === 'boutique' ? { theta: sp.heading + Math.PI, phi: 1.25, radius: 4.2, min: 1.6, max: 8 } : { theta: 0.5, phi: 0.95, radius: 7.5, min: 2.5, max: 11 });
    camGoal = null;
    hint.textContent = m === 'plaza' ? 'WASD / arrows to walk · Shift to run · Drag to look · Visit Atelier Rosé, Your Loft, and chat with locals'
      : 'Walk around · Tap furniture to select · Tap the floor to move it · Pink door = back to the plaza';
    if (m === 'loft') { loft.sync(Store.state.loft, FV.UI.selUid); FV.UI.setTab('home'); }
    if (m === 'boutique') { hint.textContent = 'Walk the boutique · Tap any display to try it on · Fitting room on the left · Door behind you = plaza'; FV.UI.setTab('boutique'); FV.UI.setCollapsed(false); }
    if (window.innerWidth <= 820 && m === 'plaza') FV.UI.setCollapsed(true);
  }
  resize();
}
for (const k of MODES) $('#mode-' + k).addEventListener('click', () => setMode(k));

// ---------- input ----------
const keys = new Set();
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  keys.add(e.code);
  if (mode !== 'studio' && e.code.startsWith('Arrow')) e.preventDefault();
  if (e.code === 'KeyE' && nearNpc && !talkingTo) openTalk(nearNpc);
  if (e.code === 'Escape') { if (photo) setPhoto(false); else closeTalk(); }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const joy = { x: 0, y: 0, id: null };
const joyEl = $('#joy'), knob = joyEl.querySelector('i');
function joyMove(e) {
  const r = joyEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
  let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  joy.x = dx; joy.y = dy; knob.style.transform = `translate(${dx * R * 0.6}px,${dy * R * 0.6}px)`;
}
joyEl.addEventListener('pointerdown', e => { joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); });
joyEl.addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMove(e); });
const joyEnd = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; } };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
const ext = { x: 0, y: 0 };

// ---------- NPC talk ----------
let nearNpc = null;
const talkBtn = $('#talkBtn'), dlg = $('#dialog');
talkBtn.addEventListener('click', () => nearNpc && openTalk(nearNpc));
function openTalk(n) {
  talkingTo = n; n.talking = true;
  $('#dlgName').textContent = n.name;
  const ready = Store.npcReady(n.name);
  $('#dlgText').textContent = ready ? `${n.hello} (Looking for: ${n.wants})` : `Love seeing you again! Come back in a bit with a fresh ${n.wants} look.`;
  $('#dlgShow').disabled = !ready;
  dlg.hidden = false; talkBtn.hidden = true;
}
function closeTalk() { if (talkingTo) talkingTo.talking = false; talkingTo = null; dlg.hidden = true; }
$('#dlgShow').addEventListener('click', () => {
  const n = talkingTo; if (!n) return;
  const j = FV.NPC.judge(n, Store.state.equipped);
  if (j.pass && Store.npcReward(n.name, j.reward)) {
    $('#dlgText').textContent = `Obsessed with the ${j.hits.slice(0, 2).join(' + ')}! Here, +${j.reward} coins.`;
    $('#dlgShow').disabled = true; celebrate();
  } else if (j.hits.length === 1) $('#dlgText').textContent = `The ${j.hits[0]} works! Add one more ${n.wants} piece and I'm sold.`;
  else $('#dlgText').textContent = `Hmm, not really ${n.wants}. Try the Boutique or your Wardrobe — look for "${n.wants}" pieces.`;
});
$('#dlgBye').addEventListener('click', closeTalk);

// ---------- photo mode ----------
function setPhoto(on) {
  photo = on; document.body.classList.toggle('photo', on); closeTalk();
  if (!on) poseId = 'stand';
  FV.UI.renderPoses && FV.UI.renderPoses(poseId);
  resize();
}
$('#photoBtn').addEventListener('click', () => setPhoto(!photo));
$('#photoExit').addEventListener('click', () => setPhoto(false));
/** Render the current view at `scale`× resolution (HQ photo) and return a data URL. Restores the renderer after. */
function capture(scale = 1, type = 'image/png', q) {
  const pr = renderer.getPixelRatio(), maxPr = Math.min(4, renderer.capabilities.maxTextureSize / Math.max(stage.clientWidth, stage.clientHeight));
  renderer.setPixelRatio(Math.min(maxPr, Math.max(pr, devicePixelRatio) * scale));
  renderer.setSize(stage.clientWidth, stage.clientHeight, false);
  const live = renderer.shadowMap.autoUpdate; if (scale > 1) renderer.shadowMap.autoUpdate = false; // photo of the frame on screen: reuse its shadows
  draw(scale > 1); // a 2× photo needs fewer edge samples
  const url = renderer.domElement.toDataURL(type, q); renderer.shadowMap.autoUpdate = live;
  renderer.setPixelRatio(pr); resize();
  return url;
}
/** Small JPEG of the character for before/after comparison. */
async function snapshot() {
  const url = capture(1, 'image/jpeg', 0.82);
  const img = new Image(); img.src = url; await img.decode();
  const c = document.createElement('canvas'), w = 360, hgt = Math.round(w * img.height / img.width); c.width = w; c.height = hgt;
  c.getContext('2d').drawImage(img, 0, 0, w, hgt); return c.toDataURL('image/jpeg', 0.85);
}
$('#photoSave').addEventListener('click', async () => {
  const url = capture(settings.quality === 'low' ? 1 : 2);
  const name = `fashionverse-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
  $('#shotImg').src = url; $('#shot').hidden = false; // preview: long-press / right-click to save anywhere
  let saved = false;
  try {
    if (window.claude && window.claude.use) { // hosted on claude.ai: use the platform download capability
      const d = await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 1500))]);
      if (d) {
        const bin = atob(url.split(',')[1]), bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        await d.save({ filename: name, data: new Blob([bytes], { type: 'image/png' }) }); saved = true;
      }
    }
  } catch (e) { /* declined: preview stays open */ }
  if (!saved && !(window.claude && window.claude.use)) {
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); saved = true;
  }
  FV.UI.toast(saved ? 'Photo saved' : 'Long-press or right-click the photo to save it');
});
$('#shotClose').addEventListener('click', () => { $('#shot').hidden = true; });

let hop = 0;
function celebrate() { hop = 1; }

// ---------- movement (plaza + loft) ----------
const fwd = new T.Vector3(), right = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
function inRect(r) { return player.x > r.x0 && player.x < r.x1 && player.z > r.z0 && player.z < r.z1; }
function updateWalk(w, dt, now) {
  let ix = 0, iy = 0;
  if (!talkingTo) {
    if (keys.has('KeyW') || keys.has('ArrowUp')) iy += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) iy -= 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
    ix += joy.x + ext.x; iy += -joy.y + ext.y;
  }
  const mag = Math.min(1, Math.hypot(ix, iy));
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(joy.x, joy.y) > 0.92 ? 1 : 0;
  const target = mag > 0.05 ? (mode === 'plaza' ? 2.0 + run * 1.8 : 1.6 + run * 0.6) * mag : 0;
  player.speed += (target - player.speed) * Math.min(1, dt * 8);
  if (mag > 0.05) {
    camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); right.crossVectors(fwd, UP);
    const want = Math.atan2(right.x * ix + fwd.x * iy, right.z * ix + fwd.z * iy);
    let d = want - player.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
    player.heading += d * Math.min(1, dt * 10);
  }
  player.x += Math.sin(player.heading) * player.speed * dt;
  player.z += Math.cos(player.heading) * player.speed * dt;
  player.x = clamp(player.x, w.bounds.x0, w.bounds.x1); player.z = clamp(player.z, w.bounds.z0, w.bounds.z1);
  [player.x, player.z] = FV.World.collide(w.colliders, player.x, player.z, 0.3);
  player.phase += dt * player.speed * 3.4;
  rig.root.position.set(player.x, 0, player.z); rig.root.rotation.y = player.heading;

  // zones (latched so they fire once per entry)
  let zone = '';
  if (mode === 'plaza') {
    plaza.animate(now / 1000);
    for (const c of plaza.coins) {
      if (!c.visible) { if (now > c.userData.respawn) c.visible = true; continue; }
      c.rotation.y += dt * 2.2; c.position.y = 0.7 + Math.sin(now / 400 + c.userData.i) * 0.08;
      if (Math.hypot(c.position.x - player.x, c.position.z - player.z) < 0.65) { c.visible = false; c.userData.respawn = now + 30000; Store.addCoins(5, 'pickup'); FV.UI.toast('+5 coins'); }
    }
    if (inRect(plaza.shopZone)) zone = 'shop'; else if (inRect(plaza.loftZone)) zone = 'loft';
  } else if (mode === 'boutique') { if (inRect(boutique.exitZone)) zone = 'shopexit'; else if (inRect(boutique.fitZone)) zone = 'fitting'; }
  else if (inRect(loft.exitZone)) zone = 'exit';
  if (zone && zone !== player.zoneLatch) {
    if (zone === 'shop') { setMode('boutique'); FV.UI.toast('Welcome to Atelier Rosé'); return { walk: 0, run: 0 }; }
    if (zone === 'shopexit') { setMode('plaza', 'boutique'); return { walk: 0, run: 0 }; }
    if (zone === 'fitting') { FV.UI.setTab('boutique'); FV.UI.setCollapsed(false); FV.UI.toast(Object.keys(Store.preview).length ? 'Fitting room — style your try-ons in the Shop panel' : 'Fitting room — tap a display or use Try on'); }
    if (zone === 'loft') { setMode('loft'); FV.UI.toast('Home sweet loft'); return { walk: 0, run: 0 }; }
    if (zone === 'exit') { setMode('plaza', 'loft'); return { walk: 0, run: 0 }; }
  }
  player.zoneLatch = zone;

  orbit.target.set(player.x, 1.2, player.z);
  if (mode === 'plaza' && player.speed > 0.3 && pointers.size === 0) {
    let d = (player.heading + Math.PI) - orbit.theta; d = Math.atan2(Math.sin(d), Math.cos(d));
    orbit.theta += d * Math.min(1, dt * 1.2);
  }
  return { walk: Math.min(1, player.speed / 2), run: player.speed > 2.6 ? 1 : 0 };
}

function current() { return mode === 'studio' ? studio.scene : worlds[mode].scene; }

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); autoScale(raw * 1000); last = now;
  const t = now / 1000;
  if (rigDirty) rebuildRig();
  let walk = 0, run = 0;
  if (mode !== 'studio') { // sub-steps keep walking speed the same at any frame rate
    const n = Math.max(1, Math.ceil(Math.min(raw, 0.4) / 0.05)), m = mode;
    for (let i = 0; i < n && mode === m; i++) ({ walk, run } = updateWalk(worlds[m], Math.min(raw, 0.4) / n, now));
  }
  if (mode === 'plaza') {
    FV.NPC.update(npcs, plaza, dt, t, player);
    nearNpc = null;
    for (const n of npcs) if (Math.hypot(n.x - player.x, n.z - player.z) < 1.8) { nearNpc = n; break; }
    if (talkingTo && Math.hypot(talkingTo.x - player.x, talkingTo.z - player.z) > 3) closeTalk();
    talkBtn.hidden = !nearNpc || !!talkingTo || photo;
    if (nearNpc && !talkingTo) talkBtn.textContent = `${isTouch ? 'Talk' : 'E · Talk'} to ${nearNpc.name}`;
  } else { talkBtn.hidden = true; nearNpc = null; }
  FV.Anim.pose(rig, body, t, walk, run, player.phase, mode === 'studio' || photo ? poseId : null);
  const ground = mode === 'studio' ? studio.groundY : 0;
  if (hop > 0) { hop = Math.max(0, hop - dt * 2.2); rig.root.position.y = ground + Math.sin((1 - hop) * Math.PI) * 0.08; }
  else rig.root.position.y = ground;
  dresser.update(now);

  if (camGoal) {
    const k = Math.min(1, dt * 5);
    orbit.radius += (camGoal.radius - orbit.radius) * k; orbit.phi += (camGoal.phi - orbit.phi) * k;
    orbit.target.y += (camGoal.y - orbit.target.y) * k;
    if (camGoal.theta != null) orbit.theta += (camGoal.theta - orbit.theta) * k;
  }
  const sinP = Math.sin(orbit.phi), O = orbit.target, along = (r, e = 0) => [O.x + r * sinP * Math.sin(orbit.theta + e), O.y + r * Math.cos(orbit.phi), O.z + r * sinP * Math.cos(orbit.theta + e)];
  let free = orbit.radius; // plaza: pull the camera in front of houses and tree crowns
  if (mode === 'plaza') for (let r = 1; r < orbit.radius; r += 0.2) if (plaza.blocked(...along(r))) { free = Math.max(1.4, r - 0.35); break; }
  camR = mode !== 'plaza' || free < camR ? free : camR + (free - camR) * Math.min(1, dt * 4);
  camera.position.set(...along(camR)); if (mode === 'loft') loft.cull(camera.position); else if (mode === 'boutique') boutique.cull(camera.position);
  camera.lookAt(orbit.target);
  renderer.toneMappingExposure = mode === 'studio' ? studio.exposure : 1;
  const sm = renderer.shadowMap; sm.autoUpdate = auto.scale > 0.61; if (!sm.autoUpdate && (FV.App.frames & 1)) sm.needsUpdate = true; // slowest devices: shadows at half rate
  draw();
  if (++FV.App.frames === 2) splash.done();
  requestAnimationFrame(frame);
}

function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 42 : 32; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
new ResizeObserver(resize).observe(stage);

Store.on(reason => {
  if (reason === 'look' || reason === 'reset') rigDirty = true;
  if (reason === 'loft' || reason === 'reset') loft.sync(Store.state.loft, FV.UI.selUid);
  if (!rigDirty && dresser) dresser.sync(Store.worn());
  if (reason === 'reset' && mode !== 'studio') setMode('studio');
});

FV.App = {
  frames: 0, modes: MODES, setMode, resize, celebrate, focus, setPhoto, snapshot, capture, studio, QUALITY,
  get settings() { return settings; },
  setLight(k) { if (!FV.World.STUDIO_PRESETS[k]) return; studio.setPreset(k); settings.light = k; saveSettings(); },
  setQuality(k) { if (!QUALITY[k]) return; settings.quality = k; saveSettings(); applyQuality(); },
  setPose(p) { poseId = p; },
  get mode() { return mode; }, get photo() { return photo; }, get npcs() { return npcs; }, get talkingTo() { return talkingTo; },
  player, plaza, loft, get boutique() { return boutique; }, rig: null, dresser: null, input: ext, renderer, camera, auto, post, orbit, openTalk,
  refreshLoft() { loft.sync(Store.state.loft, FV.UI.selUid); },
  teleport(x, z, heading) { Object.assign(player, { x, z }); if (heading !== undefined) player.heading = heading; }
};
await step(0.72, 'Dressing your character…');
rebuildRig();
applyQuality();
await step(0.8, 'Inviting the neighbours…');
npcs = FV.NPC.spawn(plaza);
loft.sync(Store.state.loft, null);
FV.UI.init();
setMode('studio');
await step(0.95, 'Raising the curtain…');
if (!Store.state.created) { FV.UI.setTab('look'); FV.UI.toast('Welcome! Design your character'); }
requestAnimationFrame(frame);
