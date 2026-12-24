# Expansion Audit — Before / After (2026-12-10)

## A. Audit of the starting point (commit `108179f`)
| Area | Before |
|---|---|
| Renderer | Three.js r158 UMD, no GLTFLoader, generated gradient env map, PCFSoft shadows |
| Catalogue | 36 items, 6 categories, 7 materials, no patterns, no collections |
| Hair / makeup | 10 hairstyles, blush + lip colour only |
| Hands | procedural mittens |
| Wardrobe UX | colour-dot swatches, category chips only |
| Boutique | list in the side panel; single-item try-on |
| Assets | none external |
| Tests | 94 checks, desktop + mobile, all passing |

Risks identified: r158 → r187 breaking changes (shadow types, colour management, module-only); `file://` loss; save compatibility; draw calls growing with catalogue; poke-through on extreme bodies.

## B–E. What changed
| Area | After |
|---|---|
| Renderer | **r187 ES modules** (local bundle), RoomEnvironment IBL, 4 studio light presets, 3 quality tiers, 6 camera views, 2× photo export |
| Catalogue | **512 distinct designs**, 10 categories, **18 collections**, 4 seasonal drops, weekly limited + featured rotation |
| Materials | **27 PBR materials** (sheen, anisotropy, clearcoat, iridescence), **16 patterns**, 5 CC0 normal maps |
| Assets | Blender-generated GLBs: hand (with nails), stiletto pump, quilted bag; lazy loader + cache + fallback |
| Hair / makeup | **36 hairstyles**, length, volume, 6 highlight styles; eyeshadow, liner, blush colour, glow, lip finish, beauty mark; nails (colour/length/shape/finish); 7 brow styles |
| Wardrobe UX | rendered 3D thumbnails, search, filters (category / collection / colour family / material / favourites / recent), sort, favourites, before/after compare, quick-look chips, outfit rename/duplicate |
| Boutique | walk-in **Atelier Rosé interior** (mannequins, rail, shoe wall, bag shelf, jewellery counter, limited plinth, fitting room); multi-piece fitting room, buy-the-look |
| Saves | v3 with automatic v2 migration; v2 key kept as backup |
| Tests | **133 checks**, desktop + mobile, all passing: catalogue integrity, every item on −1/+1 bodies with no poke-through, every hairstyle, migration, filters, thumbnails, fitting room, boutique, lighting/quality |

![Before / after](img/before-after.jpg)
![New looks](img/new-looks.jpg)
![Atelier Rosé interior](img/boutique.jpg)

## Measurements (`node tests/shots.js`, SwiftShader CPU GL, 1280×800)
| View | Before calls / tris | After calls / tris | Note |
|---|---|---|---|
| Studio (outfit) | 113 / 54.9k | 143–192 / 105–122k | GLB hands + shoes/bag, richer garments |
| Studio face | 70 / 34.8k | 148 / 90.9k | hands in frame, makeup meshes |
| Plaza | 234 / 102k | 393 / 183k | residents now wear more accessories |
| Boutique interior | — | 268 / 413k | static batching cut it from 880 calls |
| Loft | 126 / 54.1k | 222 / 123k | |

Frame rate under software GL stayed in the same band (≈4–7 fps before and after); on real GPUs these counts are comfortably interactive. Shadow passes are counted in these numbers; the Battery tier disables them (≈half the draws).

## Remaining / next
- Plaza draw calls (393) exceed the earlier 250 target: candidates are instancing resident bodies and merging their rigid garment pieces per bone (already done per item).
- More Blender GLBs (boots, structured bags, sunglasses) to replace procedural fallbacks where silhouettes benefit.
- Optional downloadable Poly Haven HDRI for photo mode.

# Quality uplift (2026-12-24)
Spec: [micro-build-quality](superpowers/specs/2026-12-24-micro-build-quality-design.md). Left = before, right = after.

![Characters before / after](img/quality-characters.jpg)
![World before / after](img/quality-world.jpg)

| View (full resolution, High) | Calls | Triangles |
|---|---|---|
| Studio | 58 | 259k |
| Plaza | 325 | 1.07M |
| Boutique | 135 | 621k |
| Loft | 89 | 337k |

Draw calls fell; triangles rose 2–6×. Real-GPU frame rates have **not** been measured: only software rendering was available.
