/* FASHIONVERSE — environments: Studio (preview) and Lumen Square (plaza). */
(function () {
  'use strict';
  const T = THREE;
  const P = (c, r = 0.8, x) => FV.Character.plain(c, r, x);
  const M = (g, m, cast = true) => FV.Character.mesh(g, m, cast);

  function lights(scene, shadowSize) {
    scene.add(new T.HemisphereLight('#fff6ee', '#b9a08f', 0.9));
    const key = new T.DirectionalLight('#fff1e0', 2.0);
    key.position.set(3, 6, 4); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    const s = shadowSize; Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 40 });
    key.shadow.bias = -0.001; key.shadow.normalBias = 0.035;
    scene.add(key); scene.add(key.target);
    const rim = new T.DirectionalLight('#cfe3ff', 0.9); rim.position.set(-4, 3, -5); scene.add(rim);
    return key;
  }

  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }

  function buildStudio() {
    const scene = new T.Scene();
    scene.background = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f3e9e2'); gr.addColorStop(1, '#d9c9c0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    lights(scene, 2.5);
    const floor = M(new T.CircleGeometry(12, 64), P('#e6d8ce', 0.95), false); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const cyc = M(new T.CylinderGeometry(9, 9, 8, 64, 1, true, Math.PI * 0.5, Math.PI), P('#eadfd7', 1, { side: T.BackSide }), false);
    cyc.position.set(0, 4, 0); scene.add(cyc);
    const podium = M(new T.CylinderGeometry(0.7, 0.75, 0.06, 64), P('#f7f2ee', 0.5)); podium.position.y = 0.03; scene.add(podium);
    const ringM = M(new T.TorusGeometry(0.72, 0.008, 8, 96), P('#d4506b', 0.4, { emissive: new T.Color('#d4506b'), emissiveIntensity: 0.25 }), false);
    ringM.rotation.x = Math.PI / 2; ringM.position.y = 0.061; scene.add(ringM);
    return { scene, groundY: 0.06 };
  }

  function buildPlaza() {
    const scene = new T.Scene();
    scene.background = new T.Color('#cfe4ee');
    scene.fog = new T.Fog('#cfe4ee', 22, 60);
    const key = lights(scene, 14); key.position.set(8, 14, 10); key.intensity = 2.3;
    const colliders = []; // circles {x,z,r} and boxes {x0,x1,z0,z1}

    // Ground with paving pattern
    const pave = canvasTex(256, 256, (g) => {
      g.fillStyle = '#e8dccf'; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(120,95,75,0.22)'; g.lineWidth = 2;
      for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
      for (let n = 0; n < 1500; n++) { g.fillStyle = `rgba(90,70,50,${Math.random() * 0.06})`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); }
    });
    pave.wrapS = pave.wrapT = T.RepeatWrapping; pave.repeat.set(12, 12);
    const ground = M(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ map: pave, roughness: 0.95 }), false);
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

    // Fountain
    const f = new T.Group();
    f.add(M(new T.CylinderGeometry(1.7, 1.8, 0.5, 48), P('#f3ede6', 0.6)));
    const water = M(new T.CylinderGeometry(1.55, 1.55, 0.05, 48), P('#7fb7c9', 0.1, { metalness: 0.2, transparent: true, opacity: 0.85 }), false); water.position.y = 0.24; f.add(water);
    const col = M(new T.CylinderGeometry(0.18, 0.25, 1.3, 24), P('#f3ede6', 0.6)); col.position.y = 0.7; f.add(col);
    const bowl = M(new T.SphereGeometry(0.6, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), P('#f3ede6', 0.6, { side: T.DoubleSide })); bowl.position.y = 1.4; f.add(bowl);
    f.position.y = 0.25; scene.add(f); colliders.push({ x: 0, z: 0, r: 1.95 });

    // Boutique: Atelier Rosé (north side)
    const shop = new T.Group(); shop.position.set(0, 0, -17);
    const body = M(new T.BoxGeometry(10, 5, 6), P('#f6efe8', 0.8)); body.position.y = 2.5; shop.add(body);
    const glassM = P('#bfe0e3', 0.1, { metalness: 0.3, emissive: new T.Color('#fff0f3'), emissiveIntensity: 0.35 });
    for (const x of [-3, 3]) { const w = M(new T.BoxGeometry(2.6, 2.2, 0.1), glassM, false); w.position.set(x, 1.6, 3.01); shop.add(w); }
    const door = M(new T.BoxGeometry(1.6, 2.6, 0.1), P('#2f6f73', 0.4), false); door.position.set(0, 1.3, 3.02); shop.add(door);
    const awn = M(new T.BoxGeometry(10.4, 0.15, 1.5), P('#d4506b', 0.7)); awn.position.set(0, 3.15, 3.6); awn.rotation.x = 0.25; shop.add(awn);
    const sign = M(new T.PlaneGeometry(4.4, 0.8), new T.MeshBasicMaterial({ map: canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#1d1a1f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6efe8'; g.font = 'italic 56px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Atelier Rosé', w / 2, h / 2 + 4); }) }), false);
    sign.position.set(0, 4.2, 3.02); shop.add(sign);
    // Mannequins in windows
    for (const x of [-3, 3]) {
      const mq = new T.Group(); mq.position.set(x, 0.5, 2.6);
      const b = M(new T.CapsuleGeometry(0.16, 0.5, 4, 12), P(x < 0 ? '#9b2d3c' : '#2f6f73', 0.4)); b.position.y = 0.8; mq.add(b);
      const st = M(new T.CylinderGeometry(0.02, 0.02, 0.5, 8), P('#1d1a1f', 0.4)); st.position.y = 0.25; mq.add(st);
      shop.add(mq);
    }
    scene.add(shop);
    colliders.push({ x0: -5.2, x1: 5.2, z0: -20.2, z1: -13.85 });
    const shopZone = { x0: -1.0, x1: 1.0, z0: -13.85, z1: -12.9 };
    const doorMat = M(new T.PlaneGeometry(2, 1), P('#d4506b', 0.9, { transparent: true, opacity: 0.55 }), false);
    doorMat.rotation.x = -Math.PI / 2; doorMat.position.set(0, 0.01, -13.35); scene.add(doorMat);

    // Facades framing the square
    const facade = (x, z, w, d, h, c) => { const b = M(new T.BoxGeometry(w, h, d), P(c, 0.85)); b.position.set(x, h / 2, z); scene.add(b); colliders.push({ x0: x - w / 2 - 0.2, x1: x + w / 2 + 0.2, z0: z - d / 2 - 0.2, z1: z + d / 2 + 0.2 }); };
    facade(-14, -16, 8, 6, 7, '#efe1d3'); facade(14, -16, 8, 6, 6, '#e9d6cf');
    facade(-19, 0, 4, 22, 6, '#f1e6db'); facade(19, 0, 4, 22, 8, '#e6ddd0');
    facade(-12, 17, 12, 4, 5, '#ece0d6'); facade(12, 17, 12, 4, 6, '#f0e3dc');

    // Planters, trees, lamps, benches
    const leaf = P('#8fb48a', 0.9), trunk = P('#7a5c48', 0.9), stone = P('#d8c9bb', 0.8), metal = P('#2a2a2e', 0.4, { metalness: 0.6 });
    for (const [x, z] of [[-8, -6], [8, -6], [-8, 7], [8, 7], [-13, -8], [13, -8]]) {
      const g = new T.Group(); g.position.set(x, 0, z);
      const pot = M(new T.CylinderGeometry(0.8, 0.7, 0.6, 24), stone); pot.position.y = 0.3; g.add(pot);
      const tr = M(new T.CylinderGeometry(0.08, 0.12, 1.6, 8), trunk); tr.position.y = 1.2; g.add(tr);
      for (const [dx, dy, r] of [[0, 2.3, 0.9], [0.4, 2.0, 0.6], [-0.4, 2.1, 0.65]]) { const l = M(new T.IcosahedronGeometry(r, 1), leaf); l.position.set(dx, dy, 0); g.add(l); }
      scene.add(g); colliders.push({ x, z, r: 0.95 });
    }
    for (const [x, z] of [[-4, -10], [4, -10], [-4, 10], [4, 10], [-11, 0], [11, 0]]) {
      const g = new T.Group(); g.position.set(x, 0, z);
      const p = M(new T.CylinderGeometry(0.05, 0.07, 3, 10), metal); p.position.y = 1.5; g.add(p);
      const l = M(new T.SphereGeometry(0.2, 16, 12), P('#fff4d6', 0.3, { emissive: new T.Color('#ffe7b0'), emissiveIntensity: 0.8 }), false); l.position.y = 3.1; g.add(l);
      scene.add(g); colliders.push({ x, z, r: 0.25 });
    }
    for (const [x, z, ry] of [[-5, 4, 0], [5, 4, 0], [0, 11, 0]]) {
      const b = new T.Group(); b.position.set(x, 0, z); b.rotation.y = ry;
      const seat = M(new T.BoxGeometry(1.8, 0.08, 0.5), P('#b88a5f', 0.7)); seat.position.y = 0.45; b.add(seat);
      for (const lx of [-0.75, 0.75]) { const leg = M(new T.BoxGeometry(0.06, 0.45, 0.45), metal); leg.position.set(lx, 0.22, 0); b.add(leg); }
      scene.add(b); colliders.push({ x0: x - 1, x1: x + 1, z0: z - 0.35, z1: z + 0.35 });
    }

    // Coin sparkles
    const coinGeo = new T.OctahedronGeometry(0.18);
    const coinMat = P('#e8c25c', 0.25, { metalness: 0.8, emissive: new T.Color('#b8862b'), emissiveIntensity: 0.35 });
    const coinSpots = [[-6, -2], [6, -2], [-3, 3], [3, 3], [-10, 4], [10, 4], [-7, -11], [7, -11], [0, 10], [-15, 8], [15, 8], [0, -9]];
    const coins = coinSpots.map(([x, z], i) => { const m = M(coinGeo, coinMat); m.position.set(x, 0.7, z); m.userData = { i, respawn: 0 }; scene.add(m); return m; });

    return { scene, colliders, coins, shopZone, bounds: 16.5, spawn: { x: 0, z: 6, heading: Math.PI } };
  }

  /** Resolve a circle (character) against colliders; returns corrected x,z. */
  function collide(colliders, x, z, r) {
    for (const c of colliders) {
      if (c.r !== undefined) {
        const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + r;
        if (d < min && d > 1e-6) { x = c.x + dx / d * min; z = c.z + dz / d * min; }
      } else {
        const cx = Math.max(c.x0, Math.min(x, c.x1)), cz = Math.max(c.z0, Math.min(z, c.z1));
        const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
        if (d < r) {
          if (d > 1e-6) { x = cx + dx / d * r; z = cz + dz / d * r; }
          else { // inside: push out along smallest axis
            const opts = [[c.x0 - r - x, 0], [c.x1 + r - x, 0], [0, c.z0 - r - z], [0, c.z1 + r - z]].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
            x += opts[0][0]; z += opts[0][1];
          }
        }
      }
    }
    return [x, z];
  }

  FV.World = { buildStudio, buildPlaza, collide };
})();
