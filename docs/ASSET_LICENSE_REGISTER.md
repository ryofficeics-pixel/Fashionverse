# Asset Licence Register

Every third-party file in the repository, with its source and licence. Mirrored in `assets/LICENSES.md`. Verified 2026-12-10 by reading each site's licence page.

| File | Source | Author | Licence | Modified |
|---|---|---|---|---|
| `assets/textures/n_knit.jpg` | ambientCG `Fabric018` (https://ambientcg.com/view?id=Fabric018) | ambientCG (Lennart Demes) | CC0 1.0 | normal map only, resized 512², JPEG q82 |
| `assets/textures/n_twill.jpg` | ambientCG `Fabric061` | ambientCG | CC0 1.0 | same |
| `assets/textures/n_weave.jpg` | ambientCG `Fabric085` | ambientCG | CC0 1.0 | same |
| `assets/textures/n_leather.jpg` | ambientCG `Leather037` | ambientCG | CC0 1.0 | same |
| `assets/textures/n_rib.jpg` | ambientCG `Fabric068` | ambientCG | CC0 1.0 | same |
| `assets/models/hand.glb` | `tools/blender/build_assets.py` | FASHIONVERSE | original work | — |
| `assets/models/pump_stiletto.glb` | `tools/blender/build_assets.py` | FASHIONVERSE | original work | — |
| `assets/models/bag_quilted.glb` | `tools/blender/build_assets.py` | FASHIONVERSE | original work | — |
| `vendor/three/three.bundle.min.js` | npm `three@0.187.0` (+ addons) | three.js authors | MIT (`vendor/three/LICENSE`) | bundled/minified |
| All other geometry, patterns, UI | code in `src/` | FASHIONVERSE | original work | — |

## Sources evaluated
| Source | Licence (verified) | Decision |
|---|---|---|
| ambientCG | CC0 1.0 | **Used** for fabric/leather normal maps. |
| Poly Haven | CC0 | Not used yet: HDRIs are 1–25 MB; procedural RoomEnvironment gives studio IBL at 0 bytes. Candidate for a future optional "HDR studio" download. |
| mint.gg | "Every model … CC0 1.0 Universal" | Evaluated; not used — models are not fitted to our skeleton and would need full re-topology/rigging. |
| stuffin3d | CC0, commercial use free | Evaluated; not used — photoreal props, style mismatch for wearables. |

Rules: CC0 or original only for shipped assets; no brand names, logos or trade dress; record every file here before committing it.
