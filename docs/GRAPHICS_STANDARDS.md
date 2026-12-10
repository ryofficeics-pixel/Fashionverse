# Graphics Standards

## Renderer
- Three.js **r187**, ES modules, bundled locally (`vendor/three/three.bundle.min.js`, built with esbuild from npm `three@0.187.0`: core + GLTFLoader + RoomEnvironment + BufferGeometryUtils). No CDN at runtime.
- MSAA (`antialias: true`), `SRGBColorSpace` output, ACES Filmic tone mapping, per-mode exposure.
- Image-based lighting: `RoomEnvironment` prefiltered with PMREM (procedural, 0 bytes download), `scene.environmentIntensity` 0.3–0.6.
- Shadows: one directional key light per scene, PCF, map size by quality tier. No post-processing passes.

## Studio lighting presets (`FV.World.STUDIO_PRESETS`)
| Preset | Mood | Key | Rim | Backdrop |
|---|---|---|---|---|
| Neutral | product truth | warm-white 2.0 | cool 0.9 | blush gradient |
| Golden | warm editorial | amber 2.3, low | peach 0.7 | sand |
| Cool daylight | crisp | white 2.0 | blue 1.1 | grey-blue |
| Evening | night out | pink 2.4 | blue 2.0 | plum → black |
Persisted in `localStorage['fashionverse.settings']`, available in the Look tab, Wardrobe and Photo mode.

## Cameras (`FV.App.focus`)
`face` (0.85 m), `profile` (side), `outfit` (2.5 m waist-up framing), `full`, `back`, `shoes`. Transitions are damped (radius, height, pitch and yaw on the shortest arc). Drag/pinch/scroll orbit and zoom at any time.

## Photo mode
Poses, lighting presets, camera views; **Save PNG renders at 2× device resolution** (1× on the Battery tier), capped by `maxTextureSize`.

## Quality tiers
| Tier | Pixel ratio | Shadows | Shadow map | Default |
|---|---|---|---|---|
| Battery | 1 | off | — | — |
| Balanced | ≤1.5 | on | 1024² | touch devices |
| High | ≤2 | on | 2048² | desktop |

## Character surfaces
Skin: physical material with sheen and soft clearcoat; GLB hands with nails. Hair: vertex-coloured for highlights (streaks/ombré/balayage/tips/peekaboo/money-piece). Fabrics: see MATERIAL_LIBRARY.

## Rules
- No heavy post-processing (no SSAO/bloom/DOF passes).
- Mobile usability beats desktop fidelity: Balanced is the touch default.
- Thumbnails come from the real 3D geometry (`src/thumbs.js`), never placeholder art.
