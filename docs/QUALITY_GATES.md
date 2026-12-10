# Quality Gates

A change merges only if all pass.

## Functional
- [ ] `node tests/smoke.js` passes (0 console errors; creator, equip, buy, outfits, challenge, photo, loft decor, NPC reward, plaza move, coins, doors) on desktop + mobile.
- [ ] No non-functional buttons.
- [ ] Reload restores state.

## Identity
- [ ] Base proportions in `src/spec.js` unchanged, or CHARACTER_BIBLE change-log entry added.
- [ ] Equipping any item leaves body/face/hair meshes unchanged (tested).
- [ ] Every garment fits all 10 starting looks.

## Performance
- [ ] ≥ 50 fps desktop in Studio and Plaza; draw calls ≤ 150 in Studio/Loft, ≤ 280 in Plaza with residents (NPCs culled beyond 14 m, no NPC shadows).

## UX
- [ ] Works at 375×667 and 1440×900.
- [ ] Touch: orbit, joystick, panels.

## Licensing
- [ ] Every new asset listed with licence ([[SECURITY_AND_LICENSING]]).
