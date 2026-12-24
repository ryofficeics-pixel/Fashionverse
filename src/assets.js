/* FASHIONVERSE — asset loading (GLB) with caching, shared geometry and material contracts.
 * Models are authored by tools/blender/build_assets.py. Material NAMES inside a GLB are a contract:
 *   skin · nail · fabric · metal · sole · lining  (docs/ASSET_PIPELINE.md)
 * Geometry is loaded once and shared by every instance; instances only get new materials. */
import * as THREE from 'three';
import { GLTFLoader } from 'three';

const MODELS = {
  hand: { url: 'assets/models/hand.glb', source: 'tools/blender/build_assets.py#build_hand', license: 'MIT (original)', preload: true },
  bag_quilted: { url: 'assets/models/bag_quilted.glb', source: 'tools/blender/build_assets.py#build_bag', license: 'MIT (original)' },
  pump_stiletto: { url: 'assets/models/pump_stiletto.glb', source: 'tools/blender/build_assets.py#build_pump', license: 'MIT (original)' }
};

const loader = new GLTFLoader();
const cache = new Map(); // key -> { promise, scene, error }
const stats = { requested: 0, loaded: 0, failed: 0, bytes: 0 };

/** Models without texture coordinates get a simple wrap (metres), which weave and anisotropic satin need. */
function wrapUV(g) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + p.getZ(i)) / 0.62; uv[i * 2 + 1] = p.getY(i) / 0.62; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function load(key) {
  const def = MODELS[key];
  if (!def) return Promise.reject(new Error('Unknown model ' + key));
  let c = cache.get(key);
  if (c) return c.promise;
  c = { scene: null, error: null };
  stats.requested++;
  // FV.MODEL_URLS (optional) lets a host that cannot serve .glb files supply data: URLs instead (see tools/inline_models.mjs)
  c.promise = loader.loadAsync((FV.MODEL_URLS && FV.MODEL_URLS[key]) || def.url).then(g => {
    g.scene.traverse(o => { if (o.isMesh) { if (!o.geometry.attributes.uv) wrapUV(o.geometry); o.geometry.userData.shared = true; o.castShadow = true; o.receiveShadow = true; } });
    c.scene = g.scene; stats.loaded++;
    return g.scene;
  }).catch(e => { c.error = e; stats.failed++; console.warn('FASHIONVERSE: model unavailable, using procedural fallback:', key, e.message); return null; });
  cache.set(key, c);
  return c.promise;
}
/** Template scene if already loaded (sync), else null. */
const get = key => (cache.get(key) || {}).scene || null;
const ready = key => !!get(key);
const failed = key => !!(cache.get(key) || {}).error;

/** Clone a loaded model, remapping materials by name via `mats` ({ fabric: Material, ... }). */
function instance(key, mats) {
  const tpl = get(key); if (!tpl) return null;
  const root = tpl.clone(true);
  root.traverse(o => {
    if (!o.isMesh) return;
    const remap = m => (m && mats[m.name.replace(/\.\d+$/, '')]) || m;
    o.material = Array.isArray(o.material) ? o.material.map(remap) : remap(o.material);
  });
  return root;
}

function preload() { return Promise.all(Object.keys(MODELS).filter(k => MODELS[k].preload).map(load)); }

/** Dispose an object tree's own geometry, never shared (cached) geometry. */
function disposeTree(obj) {
  if (obj.userData.skeleton) obj.userData.skeleton.dispose();
  obj.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
}

FV.Assets = { MODELS, load, get, ready, failed, instance, preload, disposeTree, stats };
