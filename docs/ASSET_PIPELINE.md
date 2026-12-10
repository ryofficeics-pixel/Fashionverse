# Asset Pipeline

Hybrid: **procedural construction** (most garments, all hair and faces) + **Blender GLB** for parts where hand modelling wins (hands, stiletto pump, quilted bag). Both share one skeleton and one material library.

## Blender (free, local)
- Script: `tools/blender/build_assets.py` — every GLB is generated from code, reproducible, original.
- Run: `python tools/blender/build_assets.py` with the `bpy` wheel (Blender 5.x as a Python module) or `blender -b -P tools/blender/build_assets.py`.
- Conventions: metres, three.js axes (+Y up, character faces +Z; `P(x,y,z)` converts), origin at the attachment bone pivot, one object per material.
- **Material-name contract**: `skin`, `nail`, `fabric`, `metal`, `sole`, `lining`. At runtime `FV.Assets.instance(key, mats)` swaps these for the library material in the chosen colour/finish — so one GLB serves every colourway/material/pattern.
- Budgets: ≤ 5k tris, ≤ 250 KB per GLB. Current: hand 2.9k / 62 KB, pump 2.8k / 64 KB, bag 4.7k / 227 KB.
- Export glTF binary, no Draco (no decoder dependency).

## Runtime (`src/assets.js`)
- `MODELS` registry: url, source, licence per key. `preload()` for critical parts (hands, 4 s cap), `load()` lazily for garments.
- Cache per key; instances share geometry (`geometry.userData.shared`) and are freed with `disposeTree()` (shared geometry is never disposed).
- Hosts that cannot serve `.glb` (e.g. the claude.ai artifact preview): `node tools/inline_models.mjs src/models.data.js` and load that classic script before `src/boot.js`; it sets `FV.MODEL_URLS` to data URLs.
- Procedural fallback while loading or if a file fails; the Dresser re-equips when the model arrives.

## Textures
Tiling normal maps only (colour comes from the colourway). 512², JPEG q82. Source: ambientCG CC0. Register every file in [ASSET_LICENSE_REGISTER](ASSET_LICENSE_REGISTER.md) and `assets/LICENSES.md` *before* committing.

## Adding an item
1. Add the record to `src/catalog.js` (unique id, slot, builder + params, colourways, materials, patterns, collections, price).
2. If it needs a new construction, add a builder in `src/clothing.js`; if it needs a GLB, add it to `build_assets.py` + `MODELS`.
3. `node tools/gen_catalog_doc.mjs` → updates FASHION_CATALOG.md.
4. `node tests/smoke.js` — builds every item on extreme bodies and checks fit.
5. Look at it: `node tests/shots.js out/` and the Wardrobe thumbnail.

## Review checklist
Distinct silhouette (not a recolour) · fits −1/+1 bodies · tri/size budget · licence recorded · no logos/brand names.
