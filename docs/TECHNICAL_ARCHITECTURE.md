# Technical Architecture

## Stack
HTML5 · CSS3 · vanilla JS (ES2020) · Three.js r158 (vendored, MIT) · localStorage. No build step, no server required.

## Decision: classic scripts + UMD Three.js
- **Why**: ES modules are blocked on `file://`. Classic `<script>` tags let `index.html` run by double-click.
- **Cost**: r158 is the last release with the UMD build; upgrade path = switch to modules + local static server.
- Deprecation `console.warn` line removed from the vendored file (license header untouched).

## Files
```
index.html            markup + CSS
src/spec.js           base body proportions (data)
src/appearance.js     creator schema, palettes, starting looks, deriveBody(), torsoBump()
src/catalog.js        materials, items, themes (data)
src/decor.js          furniture catalog + builders
src/store.js          state, persistence, economy (no Three.js)
src/character.js      builds rig + body from spec
src/clothing.js       garment builders, equip onto rig
src/world.js          studio, plaza, loft scenes; env map; collisions
src/npc.js            shared poses/animation + plaza residents
src/ui.js             DOM panels
src/main.js           boot, renderer, loop, mode switching
tests/smoke.js        Playwright end-to-end check (desktop + mobile)
vendor/three/         three.min.js r158 + LICENSE
assets/LICENSES.md    asset licence register
```

## Data flow
`ui` → calls `Store` actions → `Store` emits `change` → `main` re-dresses character / refreshes UI → `Store` persists.

## Persistence
`localStorage['fashionverse.save.v2']` JSON: `{version, coins, owned[], equipped{}, outfits[], challengeIndex, appearance{}, created, loft{wall,floor,items[]}, npc{name:lastRewardTs}}`. Versioned for migrations. IndexedDB reserved for large assets (photos, decor) later.

## Performance budget
- ≤ 150 draw calls, ≤ 120k triangles, 60 fps desktop / 30 fps mid mobile.
- Pixel ratio capped at 2. Shadows: one 1024² map.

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
