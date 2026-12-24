# Graphics Standards

## Renderer
- Three.js **r187**, ES modules, bundled locally (`vendor/three/three.bundle.min.js`, built with esbuild from npm `three@0.187.0`: core + GLTFLoader + RoomEnvironment + BufferGeometryUtils). No CDN at runtime.
- MSAA (multisampled HDR target; canvas MSAA only when the game starts on Battery), `SRGBColorSpace` output, ACES Filmic tone mapping, per-mode exposure.
- Image-based lighting: `RoomEnvironment` prefiltered with PMREM (procedural, 0 bytes download), `scene.environmentIntensity` 0.3–0.6.
- Shadows: one directional key light per scene, PCF, map size by quality tier.
- Image pipeline (`src/post.js`): one HDR scene pass with depth, then half-resolution contact shading, quarter-resolution bloom, half-resolution background blur **in photo mode only**, then tone mapping. The Battery tier skips it and draws straight to the canvas.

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
| Tier | Pixel ratio | Shadows | Shadow map | Image pipeline | MSAA | Default |
|---|---|---|---|---|---|---|
| Battery | 1 | off | — | off | canvas | — |
| Balanced | ≤1.5 | on | 1024² | on | 2× | touch devices |
| High | ≤2 | on | 2048² | on | 4× (2× for photo export) | desktop |

Dynamic resolution: when a device stays under ~20 fps the live view renders smaller (never below 60 %) and recovers when frames are fast. Photos always render at full resolution.

## Character surfaces
Skin: physical material with sheen and soft clearcoat; GLB hands with nails. Hair: vertex-coloured for highlights (streaks/ombré/balayage/tips/peekaboo/money-piece). Fabrics: see MATERIAL_LIBRARY.

## Rules
- Effects stay restrained, and every effect must be off on the Battery tier.
- Round meshes honour `FV.lod` (player 1, residents 0.45, boutique displays 0.55).
- Mobile usability beats desktop fidelity: Balanced is the touch default.
- Thumbnails come from the real 3D geometry (`src/thumbs.js`), never placeholder art.
