# Micro Build quality uplift — plan

**Spec:** ../specs/2026-12-24-micro-build-quality-design.md · executed inline, in order.

**Architecture:** all body + garment geometry is baked to one skinned mesh per material on a shared per-rig skeleton (`src/skin.js`), so joints bend smoothly and draw calls drop. One HDR scene pass + full-screen passes (`src/post.js`). Procedural colour/normal surfaces and rounded boxes (`src/surfaces.js`).

- [x] 1 Rendering: `post.js` (AO, bloom, DOF), environment, tone mapping, light presets. Battery = direct render.
- [x] 2 Characters: `skin.js`, `spec.js` proportions, head/face/eyes/hair, blink, poses.
- [x] 3 Clothes: skinned sleeves/legs, hems, folds, piping, stitching, lengths scaled to the new legs/arms.
- [x] 4 World: surfaces, plaza, loft + furniture, boutique; static batching.
- [ ] 5 Tests, docs, before/after shots.

**Review focus (each gets a smoke check):** Battery tier renders without post · head ratio 22–25 % on default body · joints skinned (body + sleeves) · boutique displays keep geometry after leaving the rig · every item/hairstyle on ±1 bodies.
