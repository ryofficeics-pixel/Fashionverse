/* FASHIONVERSE — boot, renderer, camera, animation, modes, input. */
(function () {
  'use strict';
  const T = THREE, Store = FV.Store, S = FV.SPEC;
  const stage = document.getElementById('stage');
  const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (isTouch) document.body.classList.add('touch');

  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  stage.prepend(renderer.domElement);

  const camera = new T.PerspectiveCamera(32, 1, 0.05, 120);
  const studio = FV.World.buildStudio();
  const plaza = FV.World.buildPlaza();
  const rig = FV.Character.build();
  const dresser = FV.Clothing.Dresser(rig);

  // ---------- orbit camera (drag / wheel / pinch) ----------
  const orbit = { theta: 0.35, phi: 1.45, radius: 4.1, target: new T.Vector3(0, 0.93, 0), min: 1.0, max: 6 };
  const pointers = new Map(); let pinch0 = 0, r0 = 0;
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); r0 = orbit.radius; } });
  cv.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId); if (!p) return;
    if (pointers.size === 1) {
      orbit.theta -= (e.clientX - p.x) * 0.008;
      orbit.phi = Math.max(0.45, Math.min(1.65, orbit.phi - (e.clientY - p.y) * 0.006));
      idleSpin = 0;
    }
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) orbit.radius = clamp(r0 * pinch0 / d, orbit.min, orbit.max); }
  });
  const up = e => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch0 = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); orbit.radius = clamp(orbit.radius * (1 + Math.sign(e.deltaY) * 0.1), orbit.min, orbit.max); }, { passive: false });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let idleSpin = 0;

  // ---------- modes ----------
  const player = { x: 0, z: 6, heading: Math.PI, speed: 0, phase: 0, inShop: false };
  let mode = 'studio';
  function setMode(m) {
    mode = m;
    document.body.classList.toggle('plaza', m === 'plaza');
    document.body.classList.toggle('studio', m === 'studio');
    document.getElementById('modeStudio').setAttribute('aria-pressed', String(m === 'studio'));
    document.getElementById('modePlaza').setAttribute('aria-pressed', String(m === 'plaza'));
    const hint = document.getElementById('hint');
    if (m === 'studio') {
      studio.scene.add(rig.root); rig.root.position.set(0, studio.groundY, 0); rig.root.rotation.y = 0;
      Object.assign(orbit, { theta: 0.35, phi: 1.45, radius: 4.1, min: 1.0, max: 6 }); orbit.target.set(0, 0.93, 0);
      hint.textContent = 'Drag to rotate · Scroll / pinch to zoom';
    } else {
      plaza.scene.add(rig.root);
      Object.assign(player, { x: plaza.spawn.x, z: plaza.spawn.z, heading: plaza.spawn.heading, inShop: false });
      Object.assign(orbit, { theta: 0, phi: 1.2, radius: 5.5, min: 2.5, max: 10 });
      hint.textContent = 'WASD / arrows to walk · Shift to run · Drag to look · Walk into Atelier Rosé to shop';
      if (window.innerWidth <= 820) FV.UI.setCollapsed(true);
    }
    resize();
  }
  document.getElementById('modeStudio').addEventListener('click', () => setMode('studio'));
  document.getElementById('modePlaza').addEventListener('click', () => setMode('plaza'));

  // ---------- input ----------
  const keys = new Set();
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys.add(e.code); if (mode === 'plaza' && e.code.startsWith('Arrow')) e.preventDefault(); });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  const joy = { x: 0, y: 0, id: null };
  const joyEl = document.getElementById('joy'), knob = joyEl.querySelector('i');
  function joyMove(e) {
    const r = joyEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    joy.x = dx; joy.y = dy; knob.style.transform = `translate(${dx * R * 0.6}px,${dy * R * 0.6}px)`;
  }
  joyEl.addEventListener('pointerdown', e => { joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); });
  joyEl.addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMove(e); });
  const joyEnd = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; } };
  joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
  /** External/test input hook: set a held movement vector (x right, y forward). */
  const ext = { x: 0, y: 0 };

  // ---------- animation ----------
  const B = rig.bones;
  function pose(t, walk, run) {
    const ph = player.phase, sw = walk;
    const legA = 0.48 * sw * (1 + run * 0.25), armA = 0.42 * sw;
    for (const [s, sign] of [['L', 1], ['R', -1]]) {
      const p = ph + (sign > 0 ? 0 : Math.PI);
      B['upperLeg.' + s].rotation.x = -Math.sin(p) * legA;
      B['lowerLeg.' + s].rotation.x = Math.max(0, -Math.cos(p)) * 0.9 * sw + 0.02;
      B['foot.' + s].rotation.x = -Math.max(0, Math.sin(p)) * 0.25 * sw;
      B['upperArm.' + s].rotation.x = Math.sin(p) * armA + Math.sin(t * 1.1 + sign) * 0.02 * (1 - sw);
      B['upperArm.' + s].rotation.z = sign * (0.02 + Math.sin(t * 0.9) * 0.012) * (1 - sw);
      B['foreArm.' + s].rotation.x = -0.12 - Math.max(0, Math.sin(p)) * 0.35 * sw;
    }
    B.hips.position.y = S.hipHeight + (Math.abs(Math.cos(ph)) * 0.025 - 0.018) * sw + Math.sin(t * 1.6) * 0.002 * (1 - sw);
    B.hips.rotation.y = Math.sin(ph) * 0.07 * sw;
    B.spine.rotation.x = 0.04 * sw * (1 + run);
    B.chest.rotation.y = -Math.sin(ph) * 0.06 * sw;
    B.chest.rotation.x = Math.sin(t * 1.6) * 0.008;
    B.head.rotation.y = Math.sin(t * 0.37) * 0.12 * (1 - sw);
    B.head.rotation.x = Math.sin(t * 0.5) * 0.03 * (1 - sw);
  }

  let hop = 0;
  function celebrate() { hop = 1; }

  // ---------- plaza update ----------
  const fwd = new T.Vector3(), right = new T.Vector3();
  function updatePlaza(dt, now) {
    let ix = 0, iy = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) iy += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) iy -= 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
    ix += joy.x + ext.x; iy += -joy.y + ext.y;
    let mag = Math.min(1, Math.hypot(ix, iy));
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(joy.x, joy.y) > 0.92 ? 1 : 0;
    const target = mag > 0.05 ? (2.0 + run * 1.8) * mag : 0;
    player.speed += (target - player.speed) * Math.min(1, dt * 8);
    if (mag > 0.05) {
      camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); right.crossVectors(fwd, new T.Vector3(0, 1, 0));
      const dx = right.x * ix + fwd.x * iy, dz = right.z * ix + fwd.z * iy;
      const want = Math.atan2(dx, dz);
      let d = want - player.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
      player.heading += d * Math.min(1, dt * 10);
    }
    player.x += Math.sin(player.heading) * player.speed * dt;
    player.z += Math.cos(player.heading) * player.speed * dt;
    player.x = clamp(player.x, -plaza.bounds, plaza.bounds); player.z = clamp(player.z, -plaza.bounds, plaza.bounds);
    [player.x, player.z] = FV.World.collide(plaza.colliders, player.x, player.z, 0.3);
    player.phase += dt * player.speed * 3.4;
    rig.root.position.set(player.x, 0, player.z);
    rig.root.rotation.y = player.heading;

    // coins
    for (const c of plaza.coins) {
      if (!c.visible) { if (now > c.userData.respawn) c.visible = true; continue; }
      c.rotation.y += dt * 2.2; c.position.y = 0.7 + Math.sin(now / 400 + c.userData.i) * 0.08;
      if (Math.hypot(c.position.x - player.x, c.position.z - player.z) < 0.65) {
        c.visible = false; c.userData.respawn = now + 30000; Store.addCoins(5, 'pickup'); FV.UI.toast('+5 coins');
      }
    }
    // boutique door
    const z = plaza.shopZone, inside = player.x > z.x0 && player.x < z.x1 && player.z > z.z0 && player.z < z.z1;
    if (inside && !player.inShop) { FV.UI.setTab('boutique'); FV.UI.setCollapsed(false); FV.UI.toast('Welcome to Atelier Rosé'); }
    player.inShop = inside;

    orbit.target.set(player.x, 1.25, player.z);
    // gently follow behind when moving and the user is not dragging
    if (player.speed > 0.3 && pointers.size === 0) {
      let d = (player.heading + Math.PI) - orbit.theta; d = Math.atan2(Math.sin(d), Math.cos(d));
      orbit.theta += d * Math.min(1, dt * 1.2);
    }
    return { walk: Math.min(1, player.speed / 2), run: player.speed > 2.6 ? 1 : 0 };
  }

  // ---------- loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    let walk = 0, run = 0;
    if (mode === 'plaza') ({ walk, run } = updatePlaza(dt, now));
    else { idleSpin = Math.min(1, idleSpin + dt * 0.1); }
    pose(t, walk, run);
    if (hop > 0) { hop = Math.max(0, hop - dt * 2.2); const k = Math.sin((1 - hop) * Math.PI); rig.root.position.y = (mode === 'studio' ? studio.groundY : 0) + k * 0.08; }
    dresser.update(now);

    const sinP = Math.sin(orbit.phi);
    camera.position.set(orbit.target.x + orbit.radius * sinP * Math.sin(orbit.theta), orbit.target.y + orbit.radius * Math.cos(orbit.phi), orbit.target.z + orbit.radius * sinP * Math.cos(orbit.theta));
    camera.lookAt(orbit.target);
    renderer.render(mode === 'studio' ? studio.scene : plaza.scene, camera);
    FV.App.frames++;
    requestAnimationFrame(frame);
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 42 : 32; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  new ResizeObserver(resize).observe(stage);

  function syncOutfit() { dresser.sync(Store.worn()); }
  Store.on(syncOutfit);

  FV.App = {
    frames: 0, setMode, resize, celebrate,
    get mode() { return mode; }, player, plaza, rig, dresser, input: ext, renderer, orbit,
    teleport(x, z, heading) { Object.assign(player, { x, z }); if (heading !== undefined) player.heading = heading; }
  };
  FV.UI.init();
  syncOutfit();
  setMode('studio');
  requestAnimationFrame(frame);
})();
