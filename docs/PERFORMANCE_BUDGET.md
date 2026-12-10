# Performance Budget

Measured with `node tests/shots.js <dir>` (headless Chromium, SwiftShader software GL — fps numbers are relative, real GPUs are 10–30× faster).

| Budget | Desktop | Mobile (Balanced) |
|---|---|---|
| Draw calls per view | ≤ 250 (plaza/boutique), ≤ 150 studio | same scenes; shadows cheaper |
| Triangles | ≤ 250k | ≤ 200k |
| Texture memory | normal maps 5 × 512², patterns 256² canvases, cached | same |
| Pixel ratio | ≤ 2 | ≤ 1.5 |
| JS + vendor download | ~0.9 MB (three bundle 783 KB) | same |
| GLB per item | ≤ 250 KB, ≤ 5k tris | same |

## Techniques in use
- **Never the whole wardrobe in the scene**: only worn items are built; boutique shows ~40 selected displays.
- Material cache (material × colour × pattern) and geometry sharing for GLB instances (`geometry.userData.shared`).
- `mergeByBone`: garment meshes with the same bone + material are merged into one draw call.
- Lazy GLB: hands preload (4 s cap); garments/bags load on first equip with procedural fallback.
- Boutique interior built only on first visit; displays rebuilt only when the weekly rotation changes.
- Thumbnails: rendered on demand (IntersectionObserver), ≤ 12 ms of work per frame, cached per id|colour|material|pattern.
- Disposal: `FV.Assets.disposeTree` frees non-shared geometry on unequip / rig rebuild.
- Quality tiers (Battery/Balanced/High) control pixel ratio, shadows and shadow-map size.
- No post-processing passes.

## Measurements
See `docs/AUDIT.md` → "Before / after".
