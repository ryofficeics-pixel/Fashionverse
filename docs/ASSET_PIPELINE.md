# Asset Pipeline

## Now (M1)
Procedural geometry from code (`src/character.js`, `src/clothing.js`). Zero external assets.

## Next (Blender, free)
1. Model in Blender ≥ 4.x, metres, +Y up, character faces +Z.
2. Rig with bone names **exactly** as in [[CHARACTER_BIBLE]].
3. Garments: separate meshes, skinned to same armature, named `item_<id>`.
4. Textures: ≤ 1024², PBR (baseColor, ORM, normal). Colorways via baseColor tint (keep albedo light/neutral).
5. Export glTF 2.0 binary (`.glb`), Draco off (no extra decoder dep) until size demands.
6. Place in `assets/models/`, add `builder:'gltf', params:{src}` to item record.
7. Add licence line to `assets/LICENSES.md` (own work = "© FASHIONVERSE, original").

## Naming
`assets/models/<slot>/<id>.glb`, `assets/textures/<id>_<map>.png`.

## Review checklist
Silhouette check vs. spec · tri count · bone names · scale · licence recorded.
