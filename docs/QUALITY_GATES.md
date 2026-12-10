# Quality Gates

A change merges only if all pass.

## Functional
- [ ] `node tests/smoke.js` passes (0 console errors; equip, buy, save/load outfit, challenge, plaza move, coin pickup).
- [ ] No non-functional buttons.
- [ ] Reload restores state.

## Identity
- [ ] `src/spec.js` unchanged, or CHARACTER_BIBLE change-log entry added.
- [ ] Equipping any item leaves body/face/hair meshes unchanged.

## Performance
- [ ] ≥ 50 fps desktop in Studio and Plaza; draw calls ≤ 150.

## UX
- [ ] Works at 375×667 and 1440×900.
- [ ] Touch: orbit, joystick, panels.

## Licensing
- [ ] Every new asset listed with licence ([[SECURITY_AND_LICENSING]]).
