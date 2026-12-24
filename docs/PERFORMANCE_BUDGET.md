# Performance Budget

Measured with `node tests/shots.js <dir>` (headless Chromium, SwiftShader software GL — fps numbers are relative, real GPUs are 10–30× faster).

| Budget | Desktop | Mobile (Balanced) |
|---|---|---|
| Draw calls per view (incl. shadow pass) | studio ≤ 100, loft ≤ 150, boutique ≤ 200, plaza ≤ 400 (current 325) | Balanced/Battery tiers drop shadow draws |
| Triangles | studio ≤ 300k, loft ≤ 350k, boutique ≤ 700k, plaza ≤ 1.1M, incl. shadow pass (raised 2026-12-24 for the quality uplift; plaza is the first place to cut) | same |
| Texture memory | normal maps 5 × 512², patterns 256² canvases, cached | same |
| Pixel ratio | ≤ 2 | ≤ 1.5 |
| JS + vendor download | ~0.9 MB (three bundle 783 KB) | same |
| GLB per item | ≤ 250 KB, ≤ 5k tris | same |

## Techniques in use
- **Never the whole wardrobe in the scene**: only worn items are built; boutique shows ~40 selected displays.
- Material cache (material × colour × pattern) and geometry sharing for GLB instances (`geometry.userData.shared`).
- `mergeByBone`: garment meshes with the same bone + material are merged into one draw call.
- Lazy GLB: hands preload (4 s cap); garments/bags load on first equip with procedural fallback.
- Boutique static batching: displays baked to world space and merged per material (880 → 268 calls); invisible pick proxies keep them tappable; garments on mannequins don't cast shadows.
- Boutique interior built only on first visit; displays rebuilt only when the weekly rotation changes.
- Thumbnails: rendered on demand (IntersectionObserver), ≤ 12 ms of work per frame, cached per id|colour|material|pattern.
- Disposal: `FV.Assets.disposeTree` frees non-shared geometry on unequip / rig rebuild.
- Quality tiers (Battery/Balanced/High) control pixel ratio, shadows and shadow-map size.
- Image pipeline only on Balanced and High; Battery draws straight to the canvas. Contact shading runs at half resolution, bloom at quarter.
- Dynamic resolution: under ~20 fps the live view drops to as low as 60 %, and at that floor shadows refresh every other frame. Photos stay at 2×.
- Front layers draw first (clothes, body, then scenery), so hidden pixels are not shaded.
- `FV.Surf.batch` merges static scenery per material; `FV.Skin` bakes each character to one mesh per material.

## Measurements
See `docs/AUDIT.md` → "Before / after".
