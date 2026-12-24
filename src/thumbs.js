/* FASHIONVERSE — item thumbnails rendered from the real garment geometry (never placeholder art).
 * One hidden reference rig is dressed with a single item, its body hidden, and the item framed and rendered
 * into a small render target. Results are cached per id|colour|material|pattern as object URLs.
 * Work is queued and done at most `perFrame` per animation frame so browsing never stalls the game. */
import * as THREE from 'three';
const T = THREE;
const SIZE = 192;
const cache = new Map(), waiting = new Map(); // key -> url | [img...]
const queue = [];
let renderer = null, scene, cam, rig, dresser, body, bodyMeshes, rt, canvas, ctx2d, pixels, scheduled = false;

const keyOf = (id, e) => `${id}|${e.color}|${e.material}|${e.pattern || 'solid'}`;

function setup() {
  renderer = FV.App.renderer;
  scene = new T.Scene();
  scene.environment = FV.World.environment(renderer);
  scene.add(new T.HemisphereLight('#fff6ee', '#b9a08f', 0.45)); scene.environmentIntensity = 0.45;
  const key = new T.DirectionalLight('#fff1e0', 1.7); key.position.set(2, 3, 4); scene.add(key);
  const rim = new T.DirectionalLight('#dfe9ff', 0.8); rim.position.set(-3, 2, -3); scene.add(rim);
  cam = new T.PerspectiveCamera(24, 1, 0.01, 20);
  rt = new T.WebGLRenderTarget(SIZE, SIZE, { samples: 4, colorSpace: T.SRGBColorSpace });
  canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE; ctx2d = canvas.getContext('2d');
  pixels = new Uint8Array(SIZE * SIZE * 4);
  buildRig();
}
function buildRig() {
  const keep = FV.body;
  if (rig) { scene.remove(rig.root); FV.Assets.disposeTree(rig.root); }
  rig = FV.Character.build(FV.APPEARANCE.sanitize(Object.assign({}, FV.Store.state.appearance, { hairStyle: 'buzz' })));
  body = FV.body; FV.body = keep;
  bodyMeshes = []; rig.root.traverse(o => { if (o.isMesh) bodyMeshes.push(o); });
  dresser = FV.Clothing.Dresser(rig, { base: false });
  scene.add(rig.root);
}

function renderOne(job) {
  const keep = FV.body; FV.body = body;
  try { dresser.sync({ [job.slot]: job.entry }); } finally { FV.body = keep; }
  for (const m of bodyMeshes) m.visible = false;
  rig.root.updateMatrixWorld(true);
  const w = dresser.worn[job.slot], box = new T.Box3();
  if (w) for (const m of w.meshes) box.expandByObject(m);
  if (box.isEmpty()) return null;
  const c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3());
  const pair = job.slot === 'ears' && s.x > 0.12; // earrings: frame one of the pair
  if (pair) c.x = box.max.x - Math.min(0.008, s.z * 0.3);
  const r = pair ? Math.max(s.y, s.z) * 0.6 + 0.004 : Math.max(s.x, s.y, s.z * 0.8) * 0.5 + 0.004;
  const d = r / Math.tan(T.MathUtils.degToRad(cam.fov / 2)) * 1.12;
  const yaw = pair ? 0.85 : ['shoes', 'bag', 'eyes'].includes(job.slot) ? 0.55 : 0.32;
  cam.position.set(c.x + Math.sin(yaw) * d, c.y + d * 0.12, c.z + Math.cos(yaw) * d); cam.lookAt(c);
  const prevT = renderer.getRenderTarget(), prevShadow = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
  renderer.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, pixels);
  renderer.setRenderTarget(prevT); renderer.shadowMap.enabled = prevShadow;
  const img = ctx2d.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) img.data.set(pixels.subarray((SIZE - 1 - y) * SIZE * 4, (SIZE - y) * SIZE * 4), y * SIZE * 4); // flip Y
  ctx2d.putImageData(img, 0, 0);
  return canvas.toDataURL('image/webp', 0.85);
}

function pump() {
  scheduled = false;
  if (!FV.App || !FV.App.renderer) { schedule(); return; }
  if (!renderer) setup();
  const t0 = performance.now();
  while (queue.length && performance.now() - t0 < 12) {
    const job = queue.shift();
    if (cache.has(job.key)) continue;
    let url = null;
    try { url = renderOne(job); } catch (e) { console.warn('thumb failed', job.key, e); }
    if (job.pendingGlb()) { queue.push(job); break; } // model still downloading: retry later
    cache.set(job.key, url);
    for (const img of waiting.get(job.key) || []) apply(img, url);
    waiting.delete(job.key);
  }
  if (queue.length) schedule();
}
function schedule() { if (!scheduled) { scheduled = true; requestAnimationFrame(pump); } }
function apply(img, url) { if (url) { img.src = url; img.classList.add('ready'); } else img.classList.add('none'); }

/** <img> for an item. Rendered lazily when scrolled into view. */
function img(it, e, cls = 'thumb') {
  e = e || FV.Store.entryFor(it);
  const key = keyOf(it.id, e), el = document.createElement('img');
  el.className = cls; el.alt = ''; el.width = el.height = SIZE / 2; el.decoding = 'async'; el.draggable = false;
  if (cache.has(key)) { apply(el, cache.get(key)); return el; }
  const request = () => {
    if (cache.has(key)) { apply(el, cache.get(key)); return; }
    const list = waiting.get(key);
    if (list) { list.push(el); return; }
    waiting.set(key, [el]);
    const entry = Object.assign({}, e, { id: it.id });
    queue.push({ key, slot: it.slot, entry, pendingGlb: () => { const w = dresser && dresser.worn[it.slot]; return !!(w && w.pending && !FV.Assets.ready(w.pending) && !FV.Assets.failed(w.pending)); } });
    schedule();
  };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); request(); } }, { rootMargin: '200px' }); io.observe(el); }
  else request();
  return el;
}

FV.Thumbs = { img, stats: () => ({ cached: cache.size, queued: queue.length }), rebuild: () => { if (renderer) buildRig(); } };
