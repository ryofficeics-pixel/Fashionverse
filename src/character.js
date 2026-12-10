/* FASHIONVERSE — builds Noa Vale (rig + body + face + hair) from the LOCKED spec. */
(function () {
  'use strict';
  const T = THREE;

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
      for (let x = 0; x < 128; x += 8) for (let y = 0; y < 128; y += 8) {
        g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1.5; g.beginPath();
        g.moveTo(x, y); g.lineTo(x + 4, y + 7); g.lineTo(x + 8, y); g.stroke();
      }
    } else if (kind === 'grain') {
      for (let n = 0; n < 2600; n++) { const a = Math.random() * 0.12; g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 4); t.colorSpace = T.SRGBColorSpace;
    return (texCache[kind] = t);
  }

  const matCache = {};
  /** Material from a catalog material key + hex colour. Cached & shared. */
  function mat(color, key, double) {
    const k = `${key}|${color}|${double ? 2 : 1}`;
    if (matCache[k]) return matCache[k];
    const def = (FV.MATERIALS[key]) || FV.MATERIALS.matte;
    const opts = { color: new T.Color(color), roughness: def.roughness, metalness: def.metalness, side: double ? T.DoubleSide : T.FrontSide };
    if (def.texture) opts.map = proceduralTexture(def.texture);
    let m;
    if (def.sheen) m = new T.MeshPhysicalMaterial(Object.assign(opts, { sheen: 1, sheenRoughness: 0.35, sheenColor: new T.Color('#ffffff'), clearcoat: 0.3, clearcoatRoughness: 0.4 }));
    else m = new T.MeshStandardMaterial(opts);
    return (matCache[k] = m);
  }
  function plain(color, rough, extra) {
    const k = `plain|${color}|${rough}|${JSON.stringify(extra || {})}`;
    return matCache[k] || (matCache[k] = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(color), roughness: rough, metalness: 0 }, extra || {})));
  }

  function mesh(geo, material, cast = true) {
    const m = new T.Mesh(geo, material);
    m.castShadow = cast; m.receiveShadow = true;
    return m;
  }

  /** Tapered limb segment hanging along -Y from its bone. */
  function limb(rTop, rBot, len, material, joints = true) {
    const g = new T.Group();
    const cyl = mesh(new T.CylinderGeometry(rTop, rBot, len, 20, 1, !joints), material);
    cyl.position.y = -len / 2; g.add(cyl);
    if (joints) { const s = mesh(new T.SphereGeometry(rTop, 20, 12), material); g.add(s); }
    return g;
  }

  function build() {
    const S = FV.SPEC;
    const skin = plain(S.skin.color, S.skin.roughness);
    const root = new T.Group(); root.name = 'root';
    const bones = {};
    const B = (name, parent, x, y, z) => { const o = new T.Object3D(); o.name = name; o.position.set(x, y, z); parent.add(o); bones[name] = o; return o; };

    const hips = B('hips', root, 0, S.hipHeight, 0);
    const spine = B('spine', hips, 0, 0.12, 0);
    const chest = B('chest', spine, 0, 0.18, 0);
    const neck = B('neck', chest, 0, S.neck.y - 0.30, 0);
    const head = B('head', neck, 0, S.neck.len, 0);
    const headC = B('headC', head, 0, S.head.centerY, 0); // socket: head centre

    // Torso
    const torso = mesh(new T.LatheGeometry(S.torsoProfile.map(([r, y]) => new T.Vector2(r, y)), 40), skin);
    torso.scale.z = S.depthScale; hips.add(torso);
    // Neck
    const neckM = mesh(new T.CylinderGeometry(S.neck.r, S.neck.r * 1.12, S.neck.len + 0.05, 20), skin);
    neckM.position.y = S.neck.len / 2 - 0.02; neck.add(neckM);

    // Shoulder slopes (neck base → shoulder joint); garments reuse shoulderSlope()
    for (const sx of [1, -1]) hips.add(shoulderSlope(0, skin, sx));
    // Arms
    for (const side of ['L', 'R']) {
      const sx = side === 'L' ? 1 : -1, A = S.arm;
      const sh = B('shoulder.' + side, chest, sx * S.shoulder.x, S.shoulder.y - 0.30, 0);
      sh.rotation.z = sx * A.restZ;
      sh.add(mesh(new T.SphereGeometry(S.shoulder.r, 20, 14), skin));
      const ua = B('upperArm.' + side, sh, 0, 0, 0);
      ua.add(limb(A.upperR, A.upperR2, A.upperLen, skin));
      const fa = B('foreArm.' + side, ua, 0, -A.upperLen, 0);
      fa.add(limb(A.foreR, A.foreR2, A.foreLen, skin));
      const hand = B('hand.' + side, fa, 0, -A.foreLen, 0);
      const hm = mesh(new T.SphereGeometry(0.034, 16, 12), skin);
      hm.scale.set(0.62, 1.35, 1); hm.position.y = -0.04; hand.add(hm);
      const th = mesh(new T.SphereGeometry(0.012, 10, 8), skin); th.scale.set(1, 2, 1);
      th.position.set(0, -0.03, 0.022); hand.add(th);
    }
    // Legs
    for (const side of ['L', 'R']) {
      const sx = side === 'L' ? 1 : -1, L = S.leg;
      const ul = B('upperLeg.' + side, hips, sx * L.x, L.y, 0);
      ul.add(limb(L.upperR, L.upperR2, L.upperLen, skin));
      const ll = B('lowerLeg.' + side, ul, 0, -L.upperLen, 0);
      ll.add(limb(L.lowerR, L.lowerR2, L.lowerLen, skin));
      const ft = B('foot.' + side, ll, 0, -L.lowerLen, 0);
      const fm = mesh(new T.CapsuleGeometry(0.034, L.footLen - 0.07, 6, 14), skin);
      fm.rotation.x = Math.PI / 2; fm.scale.set(0.85, 1, 0.75); fm.position.set(0, -0.012, 0.055); ft.add(fm);
    }

    buildHead(headC, skin);
    root.traverse(o => { o.userData.identity = true; });
    return { root, bones };
  }

  /** z on the head ellipsoid surface for a given x,y (head-centre space). */
  function headSurfaceZ(x, y) {
    const H = FV.SPEC.head, rx = H.r * H.scale[0], ry = H.r * H.scale[1], rz = H.r * H.scale[2];
    const v = 1 - (x / rx) ** 2 - (y / ry) ** 2;
    return rz * Math.sqrt(Math.max(0, v));
  }

  /** Capsule bridging neck base and shoulder joint, in hips space. off = garment layer. */
  function shoulderSlope(off, material, sx) {
    const S = FV.SPEC, a = new T.Vector2(0.03, 0.488), b = new T.Vector2(S.shoulder.x, S.shoulder.y);
    const len = a.distanceTo(b), r = 0.045 + off;
    const m = mesh(new T.CapsuleGeometry(r, len, 6, 16), material);
    m.position.set(sx * (a.x + b.x) / 2, (a.y + b.y) / 2, 0);
    m.rotation.z = sx * (Math.PI / 2 + Math.atan2(a.y - b.y, b.x - a.x) * -1);
    m.scale.z = 0.85;
    return m;
  }

  function buildHead(hc, skin) {
    const S = FV.SPEC, F = S.face, H = S.head;
    const hg = new T.SphereGeometry(H.r, 48, 32), hp = hg.attributes.position;
    for (let i = 0; i < hp.count; i++) { // soften into a chin: narrow + bring forward the lower half
      const y = hp.getY(i) / H.r;
      if (y < 0) { const k = y * y; hp.setX(i, hp.getX(i) * (1 - 0.22 * k)); hp.setZ(i, hp.getZ(i) * (1 - 0.08 * k) + 0.006 * k * H.r / 0.115); }
    }
    hg.computeVertexNormals();
    const headM = mesh(hg, skin);
    headM.scale.set(...H.scale); hc.add(headM);
    const white = plain('#fbf8f4', 0.3), iris = plain(F.iris, 0.25), hi = plain('#ffffff', 0.1, { emissive: new T.Color('#ffffff'), emissiveIntensity: 0.6 });
    const ink = plain(S.hair.color, 0.6), lip = plain(F.lip, 0.45), nose = skin;
    for (const sx of [1, -1]) {
      const x = sx * F.eyeX, y = F.eyeY, z = headSurfaceZ(x, y);
      const eye = mesh(new T.SphereGeometry(0.0175, 18, 12), white, false);
      eye.scale.set(1.3, 0.78, 0.45); eye.position.set(x, y, z - 0.003); eye.rotation.y = sx * 0.35; hc.add(eye);
      const ir = mesh(new T.SphereGeometry(0.0108, 16, 12), iris, false);
      ir.scale.set(1, 1, 0.4); ir.position.set(x * 0.98, y, z + 0.0035); hc.add(ir);
      const h = mesh(new T.SphereGeometry(0.0028, 8, 6), hi, false);
      h.position.set(x * 0.98 + 0.004, y + 0.004, z + 0.0085); hc.add(h);
      // upper lash line
      const lash = mesh(new T.TorusGeometry(0.0205, 0.0022, 4, 16, Math.PI * 0.8), ink, false);
      lash.position.set(x, y - 0.004, z + 0.001); lash.rotation.z = Math.PI * 0.1; lash.scale.set(1.08, 0.75, 1); lash.rotation.y = sx * 0.35; hc.add(lash);
      // brow (outer lift)
      const brow = mesh(new T.TorusGeometry(0.024, 0.0028, 4, 14, Math.PI * 0.55), ink, false);
            brow.position.set(x, y + 0.02, headSurfaceZ(x, y + 0.035) + 0.002); brow.rotation.z = Math.PI * 0.225 - sx * 0.12; brow.rotation.y = sx * 0.3; hc.add(brow);
      // ear
      const ear = mesh(new T.SphereGeometry(0.026, 14, 10), skin);
      ear.scale.set(0.42, 1, 0.68); ear.position.set(sx * F.earX, -0.008, -0.005); hc.add(ear);
      // blush
      const bl = mesh(new T.CircleGeometry(0.014, 20), plain(S.skin.blush, 0.8, { transparent: true, opacity: 0.2, depthWrite: false }), false);
      const cx = sx * 0.058, cy = -0.03; bl.position.set(cx, cy, headSurfaceZ(cx, cy) + 0.004); bl.lookAt(cx * 3, cy, 0.5); hc.add(bl);
    }
    const n = mesh(new T.SphereGeometry(0.0105, 16, 12), nose);
    n.scale.set(0.8, 1.05, 0.9); n.position.set(0, F.noseY, headSurfaceZ(0, F.noseY) + 0.004); hc.add(n);
    const mouth = mesh(new T.TorusGeometry(F.mouthW / 2, 0.0034, 6, 16, Math.PI * 0.5), lip, false);
    mouth.rotation.z = Math.PI + Math.PI * 0.25; mouth.scale.set(1, 0.55, 1);
    mouth.position.set(0, F.mouthY + 0.009, headSurfaceZ(0, F.mouthY) + 0.006); hc.add(mouth);

    // Hair — chin-length bob with blunt fringe (LOCKED silhouette)
    const hairM = plain(S.hair.color, S.hair.roughness, { side: T.DoubleSide });
    const cap = mesh(new T.SphereGeometry(0.129, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), hairM);
    cap.scale.set(0.95, 1.03, 1.0); cap.position.y = 0.002; hc.add(cap);
    const prof = [[0.0, 0.135], [0.06, 0.126], [0.095, 0.106], [0.12, 0.076], [0.132, 0.036], [0.134, -0.01], [0.13, -0.06], [0.127, -0.094], [0.133, -0.117], [0.146, -0.13], [0.14, -0.137], [0.124, -0.129]]
      .map(([r, y]) => new T.Vector2(r, y));
    const bob = mesh(new T.LatheGeometry(prof, 56, 0.9, Math.PI * 2 - 1.8), hairM);
    bob.scale.set(1, 1, 0.97); hc.add(bob);
    const fringe = mesh(new T.SphereGeometry(0.1315, 32, 10, Math.PI / 2 - 1.0, 2.0, Math.PI * 0.15, Math.PI * 0.23), hairM);
    fringe.scale.set(0.93, 1.03, 0.98); fringe.position.y = 0.002; hc.add(fringe);
  }

  FV.Character = { build, mat, plain, mesh, limb, headSurfaceZ, shoulderSlope };
})();
