# Character Production Rules

1. **Identity is stable.** Dressing never touches face, hair, skin or body meshes (tagged `userData.identity`; asserted in `tests/smoke.js`). Hats sit on the per-hairstyle `hat` socket; gloves/shoes *hide* hands/feet via body masks, they never alter them.
2. **No silent proportion changes.** Body proportions come only from `FV.APPEARANCE.deriveBody(look)`; garments read `FV.body`, they never write it. Any change to `spec.js`/`deriveBody` must be listed in CHARACTER_BIBLE with before/after.
3. **Fit the documented range.** Every garment must build on the all −1 and all +1 bodies with `fit() ≥ −2 mm` (automated).
4. **Hairstyles** are built by `HAIR[style](group, material, look, lengthFactor)`; must respect `hairLength` (0…1 → ×1…1.4) and `hairVolume`, expose a `hat` socket offset, and support highlight painting via vertex colours.
5. **Makeup** lives in face textures/meshes owned by the head and is part of identity (saved in `appearance`).
6. **Validation.** `FV.APPEARANCE.sanitize` clamps every field; unknown values fall back to defaults so old saves always load.
7. **Diversity.** Skin palette spans very fair to very deep; hair textures include straight, wavy, curly, coily, locs, braids, twists/puffs, cornrows; presets cover a range of ethnicities, genders and body types.
8. **New GLB body parts** must use the material-name contract (`skin`, `nail`, …) and the shared bone names; scale is derived from body measurements at build time.
