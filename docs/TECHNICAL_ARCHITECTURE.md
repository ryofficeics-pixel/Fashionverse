# Technical Architecture

## Stack
HTML5 · CSS3 · vanilla JS ES modules · Three.js r187 (vendored bundle, MIT) · localStorage. No build step for game code; no runtime CDN; no backend.

## Decision: ES modules + local static server (v3)
- r158 UMD lacked GLTFLoader/RoomEnvironment and modern PBR fixes. r187 ships modules only.
- `vendor/three/three.bundle.min.js` = esbuild bundle of `three` + GLTFLoader + RoomEnvironment + BufferGeometryUtils, mapped with an import map (`"three"`).
- Cost: `file://` no longer works (browsers block module imports there). Run `node tests/server.js` (zero-dependency) or any static server; GitHub Pages works unchanged.
- `window.FV` registry kept (`src/fv.js`) so modules stay decoupled; `src/boot.js` imports in init order.

## Files
```
index.html            markup + CSS + opening title (`window.Splash`: step / done / fail), painted before any module loads
src/spec.js           base body proportions (data)
src/appearance.js     creator schema, palettes, starting looks, deriveBody(), torsoBump()
src/fv.js             FV registry
src/surfaces.js       procedural surfaces, rounded shapes, static batching, mesh detail (FV.lod)
src/architecture.js   reusable scenery parts (houses, windows, trees, lamps, fountain, signs)
src/skin.js           bakes body and garments to skinned meshes
src/post.js           image pipeline (contact shading, bloom, photo depth of field, tone mapping)
src/boot.js           module entry, init order
src/assets.js         GLB registry, lazy loader, cache, instancing, disposal
src/materials.js      PBR material library, patterns, normal maps (cached)
src/catalog.js        items, categories, collections, seasons, themes (data)
src/thumbs.js         runtime 3D thumbnails (render target, cached, lazy)
src/boutique.js       Atelier Rosé interior scene (lazy)
src/decor.js          furniture catalog + builders
src/store.js          state, persistence, economy (no Three.js)
src/character.js      builds rig + body from spec
src/clothing.js       garment builders, equip onto rig
src/world.js          studio (+ light presets), plaza, loft; IBL; collisions
src/npc.js            shared poses/animation + plaza residents
src/ui.js             DOM panels
src/main.js           boot, renderer, loop, mode switching
tests/smoke.js        Playwright end-to-end check (desktop + mobile)
tests/server.js       zero-dependency static server (also used by tests)
tests/shots.js        screenshots + renderer.info perf capture
tools/blender/        GLB generator (Blender Python)
tools/gen_catalog_doc.mjs  regenerates docs/FASHION_CATALOG.md
vendor/three/         three.bundle.min.js r187 + LICENSE
assets/LICENSES.md    asset licence register
```

## Data flow
`ui` → calls `Store` actions → `Store` emits `change` → `main` re-dresses character / refreshes UI → `Store` persists.

## Persistence
`localStorage['fashionverse.save.v3']` JSON: `{version:3, coins, owned[], equipped{slot:{id,color,material,pattern}}, outfits[], favorites[], recent[], challengeIndex, appearance{}, created, loft{…}, npc{…}}`.
Migration: on load, if no v3 save exists the v2 key is read and `migrate()` moves scarves `neck → scarf` and adds the new fields; the v2 key is never deleted (backup). Everything is re-validated by `sanitize()`.
Device settings (quality tier, light preset) live in `fashionverse.settings`, separate from the save.

## Performance budget
See [PERFORMANCE_BUDGET](PERFORMANCE_BUDGET.md) and [GRAPHICS_STANDARDS](GRAPHICS_STANDARDS.md) (quality tiers).

## Asset swap path
`clothing.js` builder registry: `builders[name](params, ctx) → Object3D[]` attached to bones. A future `gltf:` builder loads a skinned mesh bound to the same bone names.

## Decision log
| Date | Decision | Why |
|---|---|---|
| 2026-12-10 | Procedural rig of `Object3D` bones instead of SkinnedMesh | Zero assets needed; bone names = future glTF armature names |
| 2026-12-10 | Garments as rigid pieces per bone | Cheap, animates correctly; swap for skinned glTF in M5 |
| 2026-12-10 | localStorage, versioned + sanitized | Small state; IndexedDB deferred to photos/decor |
| 2026-12-10 | Custom orbit control (~30 lines) | `OrbitControls` is not in the UMD build |
| 2026-12-10 | Player appearance rebuilds the whole rig (≤ 1/frame) | Simple and correct; garments refit to the new body automatically |
| 2026-12-10 | Generated PMREM environment map | Better skin/satin/metal without HDR files |
| 2026-12-10 | v3: Three r187 ES modules, local bundle | GLTFLoader, RoomEnvironment, current PBR (sheen/anisotropy/iridescence) |
| 2026-12-10 | Hybrid procedural + Blender GLB with material-name contract | One GLB serves every colourway/material/pattern |
| 2026-12-10 | Thumbnails rendered at runtime from real geometry | Honest previews of every colourway, zero image assets |
| 2026-12-10 | Try-on stored outside the save (`Store.preview`) | Fitting room can never modify inventory |
