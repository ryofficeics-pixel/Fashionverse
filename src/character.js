/* FASHIONVERSE — builds the player character (rig + body + face + hair) from appearance values.
 * Identity = the saved appearance. Clothing never touches anything built here. */
(function () {
  'use strict';
  const T = THREE;
  const gs = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));

  // ---------- shared materials ----------
  const texCache = {};
  function proceduralTexture(kind) {
    if (texCache[kind]) return texCache[kind];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
    if (kind === 'denim') {
      for (let i = -128; i < 256; i += 4) { g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); }
      for (let n = 0; n < 900; n++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; g.fillRect(Math.random() * 128, Math.random() * 128, 1, 1); }
    } else if (kind === 'knit') {
      for (let x = 0; x < 128; x += 8) for (let y = 0; y < 128; y += 8) { g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 7); g.lineTo(x + 8, y); g.stroke(); }
    } else if (kind === 'grain') {
      for (let n = 0; n < 2600; n++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
    } else if (kind === 'hair') {
      for (let x = 0; x < 128; x++) { g.fillStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.2})`; g.fillRect(x, 0, 1, 128); }
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 4); t.colorSpace = T.SRGBColorSpace;
    return (texCache[kind] = t);
  }

  const matCache = {};
  function mat(color, key, double) {
    const k = `${key}|${color}|${double ? 2 : 1}`;
    if (matCache[k]) return matCache[k];
    const def = FV.MATERIALS[key] || FV.MATERIALS.matte;
    const opts = { color: new T.Color(color), roughness: def.roughness, metalness: def.metalness, side: double ? T.DoubleSide : T.FrontSide };
    if (def.texture) opts.map = proceduralTexture(def.texture);
    const m = def.sheen
      ? new T.MeshPhysicalMaterial(Object.assign(opts, { sheen: 1, sheenRoughness: 0.35, sheenColor: new T.Color('#ffffff'), clearcoat: 0.3, clearcoatRoughness: 0.4 }))
      : new T.MeshStandardMaterial(opts);
    return (matCache[k] = m);
  }
  function plain(color, rough, extra) {
    const k = `plain|${color}|${rough}|${JSON.stringify(extra || {})}`;
    return matCache[k] || (matCache[k] = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(color), roughness: rough, metalness: 0 }, extra || {})));
  }
  function skinMat(color) {
    const k = 'skin|' + color;
    if (matCache[k]) return matCache[k];
    const c = new T.Color(color);
    return (matCache[k] = new T.MeshPhysicalMaterial({ color: c, roughness: 0.52, metalness: 0, sheen: 0.5, sheenRoughness: 0.6, sheenColor: c.clone().lerp(new T.Color('#ffd9c7'), 0.5), clearcoat: 0.08, clearcoatRoughness: 0.6 }));
  }
  function hairMat(color) {
    const k = 'hair|' + color;
    if (matCache[k]) return matCache[k];
    return (matCache[k] = new T.MeshPhysicalMaterial({ color: new T.Color(color), roughness: 0.5, metalness: 0, sheen: 1, sheenRoughness: 0.3, sheenColor: new T.Color(color).lerp(new T.Color('#ffffff'), 0.35), side: T.DoubleSide, map: proceduralTexture('hair') }));
  }
  const shade = (hex, k) => '#' + new T.Color(hex).multiplyScalar(k).getHexString();

  function mesh(geo, material, cast = true) {
    const m = new T.Mesh(geo, material);
    m.castShadow = cast; m.receiveShadow = true;
    return m;
  }
  /** Recompute normals then average them across duplicated seam vertices (lathe/sphere seams). */
  function weld(geo) {
    geo.computeVertexNormals();
    const p = geo.attributes.position, n = geo.attributes.normal, map = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
      (map.get(key) || map.set(key, []).get(key)).push(i);
    }
    const v = new T.Vector3();
    for (const ids of map.values()) {
      if (ids.length < 2) continue;
      v.set(0, 0, 0); for (const i of ids) v.add(new T.Vector3(n.getX(i), n.getY(i), n.getZ(i)));
      v.normalize(); for (const i of ids) n.setXYZ(i, v.x, v.y, v.z);
    }
    return geo;
  }

  /** Smooth limb segment (lathe) hanging along -Y, with optional muscle bulge. */
  function limbGeo(len, rTop, rBot, bulge = 0, at = 0.3) {
    const pts = [], n = 14;
    for (let i = 0; i <= n; i++) {
      const t = i / n, fromTop = 1 - t;
      const r = (rBot + (rTop - rBot) * t) * (1 + bulge * gs(fromTop, at, 0.28));
      pts.push(new T.Vector2(r, -len * fromTop));
    }
    return weld(new T.LatheGeometry(pts, 22));
  }
  function limb(rTop, rBot, len, material, bulge, at) {
    const g = new T.Group();
    g.add(mesh(limbGeo(len, rTop, rBot, bulge, at), material));
    g.add(mesh(new T.SphereGeometry(rTop * 0.99, 20, 14), material));
    return g;
  }

  // ---------- head shape ----------
  function headPoint(nx, ny, nz, inflate = 0) {
    const b = FV.body, a = b.look, H = b.head, r = H.r;
    let x = nx * r * H.scale[0], y = ny * r * H.scale[1], z = nz * r * H.scale[2];
    if (ny < 0) {
      const k = ny * ny, jn = 0.26 - 0.13 * a.jaw;
      x *= 1 - jn * k; z = z * (1 - 0.05 * k) + 0.008 * k * Math.max(0, nz);
      if (ny < -0.55) { const c = (-ny - 0.55) / 0.45; y -= (0.01 + 0.012 * a.chin) * c * c * Math.max(0, nz); x *= 1 - (0.12 + 0.12 * a.chin) * c; }
    }
    if (nz > 0) { const cb = (0.005 + 0.006 * a.cheeks) * gs(ny, -0.12, 0.22) * gs(Math.abs(nx), 0.55, 0.22) * nz; z += cb; x += Math.sign(nx) * cb * 0.6; }
    const s = 1 + inflate / r;
    return [x * s, y * s, z * s];
  }
  function headSurfaceZ(x, y) {
    const b = FV.body, a = b.look, H = b.head, r = H.r, rx = r * H.scale[0], ry = r * H.scale[1];
    const ny = Math.max(-1, Math.min(1, y / ry)), k = ny < 0 ? ny * ny : 0;
    const nx = x / (rx * (1 - (0.26 - 0.13 * a.jaw) * k));
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    return headPoint(nx, ny, nz)[2];
  }
  /** Sphere segment wrapped onto the head shape. hide(x,y,z) → true pushes that vertex inside the head. */
  function headGeo(ws, hs, phiS, phiL, thS, thL, inflate, hide, bump) {
    const geo = new T.SphereGeometry(1, ws, hs, phiS, phiL, thS, thL), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const nx = p.getX(i), ny = p.getY(i), nz = p.getZ(i);
      let inf = inflate + (bump ? bump(nx, ny, nz) : 0);
      let [x, y, z] = headPoint(nx, ny, nz, inf);
      if (hide && hide(x, y, z)) [x, y, z] = headPoint(nx, ny, nz, -0.004);
      p.setXYZ(i, x, y, z);
    }
    return weld(geo);
  }

  // ---------- build ----------
  function build(look) {
    const a = FV.APPEARANCE.sanitize(look || FV.APPEARANCE.DEFAULT);
    FV.body = FV.APPEARANCE.deriveBody(a);
    const S = FV.body, skin = skinMat(a.skin);
    const root = new T.Group(); root.name = 'root'; root.scale.setScalar(S.scale);
    const bones = {};
    const B = (name, parent, x, y, z) => { const o = new T.Object3D(); o.name = name; o.position.set(x, y, z); parent.add(o); bones[name] = o; return o; };

    const hips = B('hips', root, 0, S.hipHeight, 0);
    const spine = B('spine', hips, 0, 0.12, 0);
    const chest = B('chest', spine, 0, 0.18, 0);
    const neck = B('neck', chest, 0, S.neck.y - 0.30, 0);
    const head = B('head', neck, 0, S.neck.len, 0);
    const headC = B('headC', head, 0, S.head.centerY, 0);

    // Torso with bust/seat shaping
    const tg = new T.LatheGeometry(S.torsoProfile.map(([r, y]) => new T.Vector2(r, y)), 48);
    FV.applyTorsoBump(tg, 0, S.depthScale); weld(tg);
    const torso = mesh(tg, skin); torso.scale.z = S.depthScale; hips.add(torso);
    // Neck (lathe, slight taper into the trapezius)
    const nr = S.neck.r, neckPts = [[nr * 1.5, -0.03], [nr * 1.12, 0.0], [nr, 0.03], [nr * 0.97, S.neck.len], [nr * 0.9, S.neck.len + 0.03]].map(([r, y]) => new T.Vector2(r, y));
    const neckM = mesh(weld(new T.LatheGeometry(neckPts, 28)), skin); neckM.scale.z = 0.92; neck.add(neckM);
    for (const sx of [1, -1]) hips.add(shoulderSlope(0, skin, sx));

    for (const side of ['L', 'R']) {
      const sx = side === 'L' ? 1 : -1, A = S.arm;
      const sh = B('shoulder.' + side, chest, sx * S.shoulder.x, S.shoulder.y - 0.30, 0);
      sh.rotation.z = sx * A.restZ;
      sh.add(mesh(new T.SphereGeometry(S.shoulder.r, 22, 16), skin));
      const ua = B('upperArm.' + side, sh, 0, 0, 0);
      ua.add(limb(A.upperR, A.upperR2, A.upperLen, skin, 0.06 + 0.1 * Math.max(0, a.muscle), 0.35));
      const fa = B('foreArm.' + side, ua, 0, -A.upperLen, 0);
      fa.add(limb(A.foreR, A.foreR2, A.foreLen, skin, 0.1, 0.22));
      const hand = B('hand.' + side, fa, 0, -A.foreLen, 0);
      buildHand(hand, skin, sx, A.foreR2);
    }
    for (const side of ['L', 'R']) {
      const sx = side === 'L' ? 1 : -1, L = S.leg;
      const ul = B('upperLeg.' + side, hips, sx * L.x, L.y, 0);
      ul.add(limb(L.upperR, L.upperR2, L.upperLen, skin, 0.04, 0.3));
      const ll = B('lowerLeg.' + side, ul, 0, -L.upperLen, 0);
      ll.add(limb(L.lowerR, L.lowerR2, L.lowerLen, skin, 0.12 + 0.08 * a.muscle, 0.28));
      const ft = B('foot.' + side, ll, 0, -L.lowerLen, 0);
      const fm = mesh(new T.CapsuleGeometry(0.034, S.leg.footLen - 0.07, 6, 14), skin);
      fm.rotation.x = Math.PI / 2; fm.scale.set(0.85, 1, 0.72); fm.position.set(0, -0.013, 0.055); ft.add(fm);
      const heel = mesh(new T.SphereGeometry(0.033, 14, 10), skin); heel.position.set(0, -0.012, -0.005); ft.add(heel);
    }

    buildHead(headC, a, skin);
    const style = HAIR[a.hairStyle] || HAIR.bob;
    const hair = new T.Group(); hair.name = 'hair';
    const H = S.head, base = FV.SPEC.head;
    hair.scale.set(H.r * H.scale[0] / (0.115 * base.scale[0]), H.r * H.scale[1] / (0.115 * base.scale[1]), H.r * H.scale[2] / (0.115 * base.scale[2]));
    style.build(hair, hairMat(a.hairColor), a);
    headC.add(hair);
    // Hat socket follows hair volume
    const hat = B('hat', headC, 0, (style.lift || 0) * hair.scale.y, 0);
    hat.scale.copy(hair.scale).multiplyScalar(style.hatScale || 1);

    root.traverse(o => { o.userData.identity = true; });
    return { root, bones, look: a };
  }

  function buildHand(hand, skin, sx, wristR) {
    const k = wristR / 0.026;
    const palm = mesh(new T.SphereGeometry(0.033 * k, 18, 14), skin);
    palm.scale.set(0.58, 1.25, 1.05); palm.position.y = -0.04 * k; hand.add(palm);
    const fingers = mesh(new T.CapsuleGeometry(0.017 * k, 0.04 * k, 6, 12), skin);
    fingers.scale.set(0.75, 1, 1.75); fingers.position.set(0, -0.085 * k, 0.004); fingers.rotation.x = -0.12; hand.add(fingers);
    const th = mesh(new T.CapsuleGeometry(0.0085 * k, 0.03 * k, 4, 10), skin);
    th.position.set(-sx * 0.004, -0.05 * k, 0.026 * k); th.rotation.set(0.5, 0, -sx * 0.35); hand.add(th);
  }

  /** Capsule bridging neck base and shoulder joint, in hips space. off = garment layer. */
  function shoulderSlope(off, material, sx) {
    const S = FV.body, a = new T.Vector2(0.03, 0.488), b = new T.Vector2(S.shoulder.x, S.shoulder.y);
    const len = a.distanceTo(b), r = 0.045 * (S.shoulder.r / FV.SPEC.shoulder.r) + off;
    const m = mesh(new T.CapsuleGeometry(r, len, 6, 16), material);
    m.position.set(sx * (a.x + b.x) / 2, (a.y + b.y) / 2, 0);
    m.rotation.z = sx * (Math.PI / 2 - Math.atan2(a.y - b.y, b.x - a.x));
    m.scale.z = 0.85;
    return m;
  }

  function buildHead(hc, a, skin) {
    const F = FV.body.face;
    hc.add(mesh(headGeo(56, 40, 0, Math.PI * 2, 0, Math.PI, 0), skin));
    const brow = shade(a.hairColor, 0.75), lip = skinLip(a), ink = plain('#1a1210', 0.5);
    const browMat = plain(brow, 0.8);
    const es = 0.0195 * (1 + 0.22 * a.eyeSize), open = 1 + 0.28 * a.eyeOpen;
    const white = plain('#fbf8f4', 0.25), iris = plain(a.eyeColor, 0.2, { emissive: new T.Color(a.eyeColor), emissiveIntensity: 0.08 }), pupil = plain('#070505', 0.2);
    const hi = plain('#ffffff', 0.1, { emissive: new T.Color('#ffffff'), emissiveIntensity: 0.9 });
    const crease = plain(shade(a.skin, 0.72), 0.7);
    for (const sx of [1, -1]) {
      const x = sx * F.eyeX, y = F.eyeY, z = headSurfaceZ(x, y);
      const eg = new T.Group(); eg.position.set(x, y, z - es * 0.42); eg.rotation.set(0, sx * 0.32, sx * a.eyeTilt * 0.2); hc.add(eg);
      const sc = mesh(new T.SphereGeometry(es, 24, 16), white, false); sc.scale.set(1.32, 0.86 * open, 0.62); eg.add(sc);
      const ir = mesh(new T.SphereGeometry(es * 0.6, 20, 14), iris, false); ir.scale.set(1, 1.02, 0.35); ir.position.set(-sx * es * 0.08, -es * 0.04, es * 0.47); eg.add(ir);
      const pu = mesh(new T.SphereGeometry(es * 0.29, 14, 10), pupil, false); pu.scale.set(1, 1, 0.3); pu.position.set(-sx * es * 0.08, -es * 0.04, es * 0.6); eg.add(pu);
      const h1 = mesh(new T.SphereGeometry(es * 0.13, 8, 6), hi, false); h1.position.set(-sx * es * 0.08 + es * 0.2, es * 0.18, es * 0.66); eg.add(h1);
      const h2 = mesh(new T.SphereGeometry(es * 0.07, 6, 5), hi, false); h2.position.set(-sx * es * 0.08 - es * 0.17, -es * 0.2, es * 0.64); eg.add(h2);
      // upper lash line + optional flick
      const lw = 0.0024 + 0.0018 * a.lashes;
      const lash = mesh(new T.TorusGeometry(es * 1.3, lw, 5, 20, Math.PI * 0.86), ink, false);
      lash.rotation.z = Math.PI * 0.07; lash.scale.set(1.0, 0.72 * open, 1); lash.position.set(0, -es * 0.06, es * 0.2); eg.add(lash);
      if (a.lashes > 0.25) {
        const fl = mesh(new T.ConeGeometry(lw * 1.4, 0.009 + 0.008 * a.lashes, 6), ink, false);
        fl.position.set(sx * es * 1.32, es * 0.28 * open, es * 0.12); fl.rotation.z = -sx * 1.0; eg.add(fl);
      }
      const lower = mesh(new T.TorusGeometry(es * 1.25, 0.0012, 4, 16, Math.PI * 0.7), crease, false);
      lower.rotation.z = Math.PI + Math.PI * 0.15; lower.scale.set(1, 0.55 * open, 1); lower.position.set(0, es * 0.02, es * 0.22); eg.add(lower);
      if (a.lid === 'crease') {
        const cr = mesh(new T.TorusGeometry(es * 1.35, 0.0013, 4, 18, Math.PI * 0.7), crease, false);
        cr.rotation.z = Math.PI * 0.15; cr.scale.set(1, 0.75, 1); cr.position.set(0, es * 0.25 * open, es * 0.12); eg.add(cr);
      } else if (a.lid === 'hooded' || a.lid === 'mono') {
        const lid = mesh(new T.SphereGeometry(es * 1.04, 20, 10, 0, Math.PI * 2, 0, Math.PI * (a.lid === 'mono' ? 0.4 : 0.34)), skin, false);
        lid.scale.set(1.36, 0.9 * open, 0.68); lid.position.set(0, a.lid === 'mono' ? -es * 0.05 : es * 0.04, es * 0.02); eg.add(lid);
      }
      // brow
      const bt = 0.0026 * (1 + 0.65 * a.browThick), arch = 0.5 + 0.12 * a.browArch;
      const bw = mesh(new T.TorusGeometry(0.026, bt, 5, 16, Math.PI * arch), browMat, false);
      const by = y + 0.034 + es * 0.4;
      bw.position.set(x + sx * 0.003, by - 0.026 * (0.86 + 0.06 * a.browArch), headSurfaceZ(x, by) - 0.002);
      bw.rotation.set(0, sx * 0.3, Math.PI / 2 - Math.PI * arch / 2 - sx * 0.08); bw.scale.set(1.05, 0.55 + 0.22 * a.browArch, 1);
      hc.add(bw);
      // ear
      const ear = mesh(new T.SphereGeometry(0.026 * (1 + 0.18 * a.earSize), 16, 12), skin);
      ear.scale.set(0.42, 1, 0.66); ear.position.set(sx * F.earX, -0.01, -0.008); ear.rotation.y = sx * 0.3; hc.add(ear);
      // blush
      if (a.blush > 0.02) {
        const cx = sx * 0.06, cy = -0.035;
        const bl = mesh(new T.CircleGeometry(0.017, 20), plain('#e2747a', 0.9, { transparent: true, opacity: 0.32 * a.blush, depthWrite: false }), false);
        bl.position.set(cx, cy, headSurfaceZ(cx, cy) + 0.002); bl.lookAt(cx * 4, cy, 0.6); hc.add(bl);
      }
    }
    // freckles
    if (a.freckles > 0.02) {
      const fm = plain(shade(a.skin, 0.62), 0.9, { transparent: true, opacity: Math.min(1, 0.25 + 0.75 * a.freckles), depthWrite: false });
      let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
      const n = Math.round(8 + 22 * a.freckles);
      for (let i = 0; i < n; i++) {
        const fx = (rnd() * 2 - 1) * 0.075, fy = -0.012 - rnd() * 0.038;
        if (Math.abs(fx) < 0.012 && fy > -0.03) continue;
        const d = mesh(new T.CircleGeometry(0.0016 + rnd() * 0.0012, 6), fm, false);
        d.position.set(fx, fy, headSurfaceZ(fx, fy) + 0.0012); d.lookAt(fx * 4, fy, 0.6); hc.add(d);
      }
    }
    // nose: bridge + tip + wings
    const nw = 1 + 0.25 * a.noseWidth, ny = F.noseY, nz = headSurfaceZ(0, ny);
    const bl = 0.022 + 0.008 * a.noseLength, by0 = ny + bl / 2 + 0.002;
    const bridge = mesh(new T.CapsuleGeometry(0.0055, bl, 4, 10), skin);
    bridge.scale.set(1, 1, 0.45 + 0.25 * a.noseBridge); bridge.position.set(0, by0, headSurfaceZ(0, by0) - 0.0005); bridge.rotation.x = -0.18; hc.add(bridge);
    const tip = mesh(new T.SphereGeometry(0.0092, 16, 12), skin); tip.scale.set(nw, 0.9, 0.85); tip.position.set(0, ny, nz + 0.0025 + 0.0015 * a.noseBridge); hc.add(tip);
    for (const sx of [1, -1]) { const w = mesh(new T.SphereGeometry(0.0062, 12, 10), skin); w.scale.set(1, 0.75, 0.7); w.position.set(sx * 0.0085 * nw, ny - 0.0025, nz - 0.0025); hc.add(w); }
    // lips: two halves each, bent by smile
    const mw = F.mouthW, my = F.mouthY, mz = headSurfaceZ(0, my), lf = a.lipFull;
    const lipLine = plain(shade('#' + lip.color.getHexString(), 0.5), 0.6);
    for (const sx of [1, -1]) {
      const ul = mesh(new T.CapsuleGeometry(0.0034 * (1 + 0.45 * lf), mw * 0.34, 6, 12), lip);
      ul.rotation.z = Math.PI / 2 + sx * (0.1 + 0.16 * a.smile); ul.scale.set(1, 1, 0.5);
      ul.position.set(sx * mw * 0.2, my + 0.0042 + 0.0012 * lf + mw * 0.03 * a.smile, mz + 0.0012); hc.add(ul);
      const ln = mesh(new T.CapsuleGeometry(0.0011, mw * 0.4, 3, 8), lipLine, false);
      ln.rotation.z = Math.PI / 2 + sx * 0.2 * a.smile; ln.position.set(sx * mw * 0.22, my + mw * 0.045 * a.smile, mz + 0.0022); hc.add(ln);
    }
    const ll = mesh(new T.CapsuleGeometry(0.0046 * (1 + 0.5 * lf), mw * 0.42, 6, 12), lip);
    ll.rotation.z = Math.PI / 2; ll.scale.set(1, 1, 0.5); ll.position.set(0, my - 0.0048 - 0.0016 * lf, mz + 0.0008); hc.add(ll);

    // facial hair
    const fhm = hairMat(a.hairColor);
    const lipHide = (x, y) => Math.abs(x) < mw * 0.62 && y > my - 0.011 && y < my + 0.01;
    if (a.facialHair === 'stubble') {
      const sm = plain(shade(a.hairColor, 0.9), 1, { transparent: true, opacity: 0.32, depthWrite: false });
      hc.add(mesh(headGeo(48, 28, Math.PI / 2 - 1.35, 2.7, Math.PI * 0.55, Math.PI * 0.45, 0.0012, (x, y) => lipHide(x, y) || y > F.noseY - 0.012), sm, false));
    } else if (a.facialHair === 'beard') {
      hc.add(mesh(headGeo(48, 28, Math.PI / 2 - 1.4, 2.8, Math.PI * 0.52, Math.PI * 0.48, 0.006,
        (x, y) => lipHide(x, y) || (y > my + 0.012 && Math.abs(x) < 0.075) || (y > F.noseY && Math.abs(x) >= 0.075 && y > 0.0),
        (nx, ny, nz) => 0.004 * Math.sin(nx * 40) * Math.sin(ny * 37) + 0.006 * Math.max(0, -ny - 0.6)), fhm));
    }
    if (a.facialHair === 'mustache' || a.facialHair === 'beard') {
      for (const sx of [1, -1]) {
        const mu = mesh(new T.CapsuleGeometry(0.0055, mw * 0.35, 5, 10), fhm);
        mu.rotation.z = Math.PI / 2 + sx * 0.32; mu.scale.set(1, 1, 0.6);
        mu.position.set(sx * mw * 0.24, my + 0.013, headSurfaceZ(sx * mw * 0.24, my + 0.013) + 0.003); hc.add(mu);
      }
    }
  }
  function skinLip(a) { return plain(new T.Color(a.lipColor).lerp(new T.Color(a.skin), 0.3).getHexString().replace(/^/, '#'), 0.38, { metalness: 0.02 }); }

  // ---------- hairstyles (authored for a 0.115 reference head; group is scaled to the live head) ----------
  const V = (r, y) => new T.Vector2(r, y);
  function cap(g, m, r = 0.129, thL = 0.42, tilt = 0) { const c = mesh(new T.SphereGeometry(r, 44, 18, 0, Math.PI * 2, 0, Math.PI * thL), m); c.scale.set(0.95, 1.03, 1); c.rotation.x = tilt; c.position.y = 0.002; g.add(c); return c; }
  function fringe(g, m, phiL = 2.0, thS = 0.15, thL = 0.23, rz = 0) { const f = mesh(new T.SphereGeometry(0.1315, 32, 10, Math.PI / 2 - phiL / 2, phiL, Math.PI * thS, Math.PI * thL), m); f.scale.set(0.93, 1.03, 0.98); f.position.y = 0.002; f.rotation.z = rz; g.add(f); return f; }
  function lathe(g, m, prof, gap, segs = 56, scaleZ = 0.97) { const l = mesh(weld(new T.LatheGeometry(prof.map(([r, y]) => V(r, y)), segs, gap, Math.PI * 2 - gap * 2)), m); l.scale.z = scaleZ; g.add(l); return l; }
  const refZ = (x, y) => 0.1104 * Math.sqrt(Math.max(0, 1 - (x / 0.1058) ** 2 - (y / 0.1208) ** 2));
  /** Bumpy hair volume with a face opening (hairline at y0). */
  function volume(g, m, c, rad, bump, freq, y0 = 0.055) {
    const geo = new T.SphereGeometry(1, 64, 44), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i);
      const n = Math.sin(dx * freq + 1.3) * Math.sin(dy * freq * 1.1 + 0.4) * Math.sin(dz * freq * 0.9 + 2.1);
      const k = 1 + bump * n;
      let x = c[0] + dx * rad[0] * k, y = c[1] + dy * rad[1] * k, z = c[2] + dz * rad[2] * k;
      if (z > -0.02 && y < y0 && Math.abs(x) < 0.1) z = Math.min(z, Math.max(refZ(x, y) - 0.012, -0.03));
      p.setXYZ(i, x, y, z);
    }
    g.add(mesh(weld(geo), m)); return geo;
  }

  const HAIR = {
    bob: { lift: 0, build(g, m) { cap(g, m); lathe(g, m, [[0.0, 0.135], [0.06, 0.126], [0.095, 0.106], [0.12, 0.076], [0.132, 0.036], [0.134, -0.01], [0.13, -0.06], [0.127, -0.094], [0.133, -0.117], [0.146, -0.13], [0.14, -0.137], [0.124, -0.129]], 0.9); fringe(g, m); } },
    pixie: { lift: -0.004, build(g, m) { cap(g, m, 0.126, 0.5, -0.2); fringe(g, m, 1.5, 0.12, 0.22, 0.28); lathe(g, m, [[0, 0.135], [0.07, 0.122], [0.11, 0.09], [0.126, 0.04], [0.127, -0.02], [0.12, -0.06], [0.108, -0.075]], 1.25); } },
    long: { lift: 0, build(g, m) {
      cap(g, m, 0.129, 0.45);
      lathe(g, m, [[0.0, 0.135], [0.06, 0.127], [0.096, 0.108], [0.121, 0.078], [0.133, 0.035], [0.135, -0.02], [0.133, -0.08], [0.136, -0.13], [0.14, -0.15], [0.128, -0.152]], 0.78);
      const d = mesh(weld(new T.LatheGeometry([[0.12, -0.46], [0.142, -0.44], [0.152, -0.33], [0.147, -0.2], [0.138, -0.08], [0.13, 0.0], [0.11, 0.04]].map(([r, y]) => V(r, y)), 40, Math.PI * 0.52, Math.PI * 0.96)), m);
      d.scale.z = 0.62; d.position.z = -0.03; g.add(d);
      for (const sx of [1, -1]) { const p = mesh(new T.SphereGeometry(0.1315, 20, 8, Math.PI / 2 + (sx > 0 ? -1.0 : 0.1), 0.9, Math.PI * 0.08, Math.PI * 0.3), m); p.scale.set(0.95, 1.03, 0.99); g.add(p); }
    } },
    ponytail: { lift: -0.008, build(g, m) {
      cap(g, m, 0.124, 0.56, -0.28);
      const tie = mesh(new T.TorusGeometry(0.022, 0.008, 8, 18), m); tie.position.set(0, 0.025, -0.124); g.add(tie);
      const tail = mesh(new T.CapsuleGeometry(0.03, 0.2, 6, 14), m); tail.position.set(0, -0.09, -0.165); tail.rotation.x = 0.28; tail.scale.set(0.85, 1, 0.8); g.add(tail);
      const tip = mesh(new T.ConeGeometry(0.026, 0.06, 12), m); tip.position.set(0, -0.215, -0.2); tip.rotation.x = Math.PI + 0.28; g.add(tip);
    } },
    bun: { lift: -0.008, build(g, m) {
      cap(g, m, 0.124, 0.56, -0.3);
      const b = mesh(new T.SphereGeometry(0.056, 24, 18), m); b.position.set(0, 0.12, -0.06); b.scale.set(1, 0.85, 1); g.add(b);
      const r = mesh(new T.TorusGeometry(0.045, 0.012, 8, 24), m); r.position.set(0, 0.098, -0.05); r.rotation.x = Math.PI / 2 - 0.4; g.add(r);
    } },
    afro: { lift: 0.07, hatScale: 1.3, build(g, m) { volume(g, m, [0, 0.045, -0.03], [0.19, 0.18, 0.185], 0.035, 22, 0.06); } },
    curls: { lift: 0.03, hatScale: 1.15, build(g, m) { volume(g, m, [0, 0.0, -0.02], [0.16, 0.175, 0.162], 0.05, 26, 0.055); fringe(g, m, 1.9, 0.14, 0.2); } },
    braids: { lift: -0.008, build(g, m) {
      cap(g, m, 0.124, 0.56, -0.25);
      for (const sx of [1, -1]) for (let i = 0; i < 12; i++) {
        const t = i / 11, r = 0.022 - 0.006 * t;
        const s = mesh(new T.SphereGeometry(r, 12, 10), m);
        s.scale.set(1, 1.25, 1);
        s.position.set(sx * (0.095 + 0.03 * t) + (i % 2 ? 0.005 : -0.005), -0.04 - 0.36 * t, -0.03 + 0.11 * Math.min(1, t * 1.6));
        g.add(s);
      }
    } },
    buzz: { lift: -0.012, build(g, m) { cap(g, m, 0.119, 0.52, -0.3); } },
    bald: { lift: -0.016, build() {} }
  };

  FV.Character = { build, mat, plain, mesh, limb, headSurfaceZ, shoulderSlope, skinMat, hairMat, weld };
})();
