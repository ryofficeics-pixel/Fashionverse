/* FASHIONVERSE — modular garment builders + the Dresser that equips them onto the rig.
 * Every builder only ADDS meshes to bones/sockets; it never modifies identity meshes.
 * To swap in Blender assets later, register a builder (e.g. 'gltf') with the same signature. */
(function () {
  'use strict';
  const T = THREE;
  const C = () => FV.Character;
  const S = () => FV.body;
  /** z of the garment surface at the front centre-line, including bust shaping. */
  const frontZ = (x, y, off) => (FV.torsoRadiusAt(y) + off) * S().depthScale + FV.torsoBump(x, y, 1, 1);
  const LAYER = { base: 0.007, top: 0.013, bottom: 0.011, outer: 0.03 };

  // Torso radius extended below the hips (for skirts/coats)
  function baseR(y) { return y < -0.07 ? FV.torsoRadiusAt(-0.07) : FV.torsoRadiusAt(y); }

  /** Lathe shell around the torso, in hips space. */
  function shell(ctx, yTop, yBot, off, o = {}) {
    const n = 24, pts = [];
    for (let i = 0; i <= n; i++) {
      const y = yBot + (yTop - yBot) * (i / n);
      const below = Math.max(0, (-0.07 - y)) / Math.max(0.01, (-0.07 - yBot));
      let r = (o.legs ? baseR(y) : FV.torsoRadiusAt(y)) + off + (o.flare || 0) * below * below;
      if (ctx.under) r = Math.max(r, ctx.under(y) + 0.014); // layer over whatever is worn underneath
      if (o.closeBottom && i === 0) r = 0.0;
      pts.push(new T.Vector2(Math.max(0.0, r), y));
    }
    if (o.legs) for (let i = n - 1; i >= 0; i--) if (pts[i].y < -0.07) pts[i].x = Math.max(pts[i].x, pts[i + 1].x); // hems never tuck inward
    const rAt = y => (y > yTop || y < yBot) ? 0 : pts[Math.round((y - yBot) / (yTop - yBot) * n)].x * (o.pleats ? 1.045 : 1);
    ctx.profile && ctx.profile(rAt);
    const geo = new T.LatheGeometry(pts, 48, o.phiStart || 0, o.phiLen || Math.PI * 2);
    if (o.pleats) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const t = Math.max(0, Math.min(1, (yTop - 0.04 - y) / (yTop - yBot)));
        const a = Math.atan2(x, z), k = 1 + 0.045 * t * Math.sin(a * o.pleats);
        p.setX(i, x * k); p.setZ(i, z * k);
      }
      geo.computeVertexNormals();
    }
    FV.applyTorsoBump(geo, off, S().depthScale);
    const m = C().mesh(geo, ctx.m(true));
    m.scale.z = S().depthScale;
    ctx.add('hips', m);
    return m;
  }

  /** Open tube along -Y on a bone, from y0 to y1 (both <= 0). */
  function tube(ctx, bone, y0, y1, r0, r1, material) {
    const len = Math.abs(y1 - y0);
    if (len < 0.002) return null;
    const m = C().mesh(new T.CylinderGeometry(r0, r1, len, 20, 1, true), material || ctx.m(true));
    m.position.y = (y0 + y1) / 2;
    ctx.add(bone, m);
    return m;
  }
  const lerp = (a, b, t) => a + (b - a) * t;

  /** Sleeves covering `cov` metres of arm from the shoulder. */
  function sleeves(ctx, cov, off, flare = 0) {
    const A = S().arm;
    for (const s of ['L', 'R']) {
      const cap = C().mesh(new T.SphereGeometry(S().shoulder.r + off * 0.55, 20, 12), ctx.m());
      ctx.add('shoulder.' + s, cap);
      ctx.add('hips', C().shoulderSlope(off * 0.6, ctx.m(), s === 'L' ? 1 : -1));
      const u = Math.min(cov, A.upperLen);
      tube(ctx, 'upperArm.' + s, 0, -u, A.upperR + off * 0.9, lerp(A.upperR, A.upperR2, u / A.upperLen) + off + (cov <= A.upperLen ? flare + 0.006 : 0));
      if (cov > A.upperLen) {
        const f = Math.min(cov - A.upperLen, A.foreLen);
        const j = C().mesh(new T.SphereGeometry(A.upperR2 + off, 14, 10), ctx.m());
        ctx.add('foreArm.' + s, j);
        tube(ctx, 'foreArm.' + s, 0, -f, A.foreR + off, lerp(A.foreR, A.foreR2, f / A.foreLen) + off + flare);
      }
    }
  }

  /** Trouser/short legs covering `cov` metres from the hip joint. */
  function legs(ctx, cov, off, wide = 0) {
    const L = S().leg;
    for (const s of ['L', 'R']) {
      const u = Math.min(cov, L.upperLen);
      tube(ctx, 'upperLeg.' + s, 0.02, -u, L.upperR + off + 0.004, lerp(L.upperR, L.upperR2, u / L.upperLen) + off + wide * (u / L.upperLen));
      if (cov > L.upperLen) {
        const f = Math.min(cov - L.upperLen, L.lowerLen - 0.02);
        const j = C().mesh(new T.SphereGeometry(L.upperR2 + off + wide, 14, 10), ctx.m());
        ctx.add('lowerLeg.' + s, j);
        tube(ctx, 'lowerLeg.' + s, 0, -f, L.lowerR + off + wide, lerp(L.lowerR, L.lowerR2, f / L.lowerLen) + off + wide * 1.6);
      }
    }
  }

  function ring(ctx, bone, y, r, tubeR, material, depth = S().depthScale) {
    const m = C().mesh(new T.TorusGeometry(r, tubeR, 8, 48), material || ctx.m());
    m.rotation.x = Math.PI / 2; m.position.y = y; m.scale.y = depth;
    ctx.add(bone, m); return m;
  }

  function straps(ctx, off) {
    for (const sx of [1, -1]) {
      const st = C().mesh(new T.TorusGeometry(0.088, 0.007, 6, 16, Math.PI), ctx.m());
      st.rotation.y = Math.PI / 2; st.position.set(sx * 0.085, 0.445, 0); st.scale.set(1, 0.42, 1);
      ctx.add('hips', st);
    }
  }

  function collar(ctx, y = 0.475) {
    for (const sx of [1, -1]) {
      const c = C().mesh(new T.BoxGeometry(0.06, 0.006, 0.045), ctx.m(true));
      c.position.set(sx * 0.035, y, frontZ(0, y, 0.013) - 0.005); c.rotation.set(0.35, sx * 0.45, sx * -0.35);
      ctx.add('hips', c);
    }
  }

  const builders = {
    tee(ctx) { shell(ctx, 0.49, -0.03, LAYER.top); sleeves(ctx, 0.11, 0.014, 0.008); ring(ctx, 'hips', 0.49, 0.062, 0.006); },
    tank(ctx) { shell(ctx, 0.43, -0.02, LAYER.top); straps(ctx); },
    crop(ctx) { shell(ctx, 0.45, 0.2, LAYER.base); straps(ctx); ring(ctx, 'hips', 0.2, FV.torsoRadiusAt(0.2) + LAYER.base, 0.008); },
    turtle(ctx) {
      shell(ctx, 0.49, -0.04, LAYER.top + 0.004); sleeves(ctx, 0.5, 0.016);
      tube(ctx, 'neck', 0.07, -0.03, S().neck.r + 0.014, S().neck.r + 0.02, ctx.m(true));
      ring(ctx, 'neck', 0.068, S().neck.r + 0.014, 0.008, null, 1);
    },
    blouse(ctx) { shell(ctx, 0.49, -0.05, LAYER.top, { flare: 0.01 }); sleeves(ctx, 0.5, 0.017, 0.018); collar(ctx); },

    trousers(ctx, p) {
      shell(ctx, 0.13, -0.1, LAYER.bottom + 0.003);
      legs(ctx, 0.8, LAYER.bottom, p.wide || 0);
      ring(ctx, 'hips', 0.13, FV.torsoRadiusAt(0.13) + LAYER.bottom + 0.004, 0.009);
    },
    shorts(ctx) { shell(ctx, 0.13, -0.1, LAYER.base); legs(ctx, 0.26, LAYER.base * 0.6); },
    skirt(ctx, p) {
      shell(ctx, 0.14, 0.14 - p.len, LAYER.bottom, { legs: true, flare: p.flare, pleats: p.pleats });
      ring(ctx, 'hips', 0.14, FV.torsoRadiusAt(0.14) + LAYER.bottom + 0.003, 0.009);
    },
    dress(ctx, p) {
      const top = p.sleeves || p.collar ? 0.49 : 0.43;
      shell(ctx, top, top - p.len, LAYER.top, { legs: true, flare: p.flare });
      if (p.sleeves) sleeves(ctx, p.sleeves, 0.015, 0.008); else straps(ctx);
      if (p.collar) collar(ctx);
      if (p.belt) ring(ctx, 'hips', 0.18, FV.torsoRadiusAt(0.18) + LAYER.top + 0.006, 0.012, FV.Character.mat('#3d2f2a', 'leather'));
    },
    jacket(ctx, p) {
      const off = LAYER.outer + (p.puff || 0), yBot = -0.05 - p.len;
      shell(ctx, 0.47, yBot, off, { legs: true, flare: p.flare || 0, phiStart: 0.26, phiLen: Math.PI * 2 - 0.52 });
      sleeves(ctx, 0.52, 0.026 + (p.puff || 0) * 1.5);
      if (p.band) { ring(ctx, 'hips', yBot, baseR(yBot) + off, 0.014); for (const s of ['L', 'R']) ring(ctx, 'foreArm.' + s, -0.24, S().arm.foreR2 + 0.03, 0.01, null, 1); }
      if (p.lapels) for (const sx of [1, -1]) {
        const l = C().mesh(new T.BoxGeometry(0.05, 0.17, 0.008), ctx.m(true));
        const y = 0.39; l.position.set(sx * 0.052, y, frontZ(sx * 0.052, y, off) + 0.004);
        l.rotation.set(-0.2, 0, sx * 0.42); ctx.add('hips', l);
      }
      if (p.belt) ring(ctx, 'hips', 0.17, FV.torsoRadiusAt(0.17) + off + 0.004, 0.012);
    },

    sneaker(ctx) { shoe(ctx, { sole: '#f4f1ea', soleH: 0.024, r: 0.044 }); },
    loafer(ctx) {
      shoe(ctx, { sole: '#2a1f1a', soleH: 0.014, r: 0.04 });
      for (const s of ['L', 'R']) { const b = C().mesh(new T.BoxGeometry(0.07, 0.01, 0.03), ctx.m()); b.position.set(0, 0.012, 0.1); b.rotation.x = -0.4; ctx.add('foot.' + s, b); }
    },
    boot(ctx, p) {
      shoe(ctx, { sole: '#1a1413', soleH: 0.02, r: 0.043, heel: 0.03 });
      const L = S().leg, h = p.height;
      for (const s of ['L', 'R']) tube(ctx, 'lowerLeg.' + s, -L.lowerLen + h, -L.lowerLen + 0.005, lerp(L.lowerR2, L.lowerR, h / L.lowerLen) + 0.012, L.lowerR2 + 0.014, ctx.m(true));
    },
    heel(ctx) {
      for (const s of ['L', 'R']) {
        const body = C().mesh(new T.CapsuleGeometry(0.031, 0.12, 6, 14), ctx.m());
        body.rotation.x = Math.PI / 2 + 0.05; body.scale.set(0.95, 1, 0.6); body.position.set(0, -0.022, 0.05); ctx.add('foot.' + s, body);
        const toe = C().mesh(new T.ConeGeometry(0.028, 0.06, 14), ctx.m()); toe.rotation.x = Math.PI / 2; toe.scale.set(1, 1, 0.55); toe.position.set(0, -0.026, 0.15); ctx.add('foot.' + s, toe);
        const hl = C().mesh(new T.CylinderGeometry(0.008, 0.005, 0.05, 10), ctx.m()); hl.position.set(0, -0.025, -0.02); ctx.add('foot.' + s, hl);
      }
    },

    beret(ctx) { const b = C().mesh(new T.SphereGeometry(0.14, 32, 16), ctx.m()); b.scale.set(1.08, 0.36, 1.08); b.position.set(-0.012, 0.115, -0.01); b.rotation.z = 0.22; ctx.add('hat', b);
      const st = C().mesh(new T.CylinderGeometry(0.004, 0.006, 0.02, 8), ctx.m()); st.position.set(-0.03, 0.165, -0.01); ctx.add('hat', st); },
    bucket(ctx) {
      const g = new T.Group(); g.position.y = 0.072; g.rotation.x = -0.08;
      g.add(C().mesh(new T.CylinderGeometry(0.108, 0.136, 0.09, 32), ctx.m()));
      const brim = C().mesh(new T.CylinderGeometry(0.137, 0.2, 0.045, 36, 1, true), ctx.m(true)); brim.position.y = -0.062; g.add(brim);
      ctx.add('hat', g);
    },
    cap(ctx) {
      const crown = C().mesh(new T.SphereGeometry(0.138, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), ctx.m(true));
      crown.scale.set(0.96, 0.78, 1.02); crown.position.y = 0.035; crown.rotation.x = -0.12; ctx.add('hat', crown);
      const v = C().mesh(new T.CylinderGeometry(0.1, 0.1, 0.007, 24, 1, false, -Math.PI / 2.4, Math.PI / 1.2), ctx.m());
      v.scale.set(0.9, 1, 0.9); v.position.set(0, 0.04, 0.07); v.rotation.x = 0.12; ctx.add('hat', v);
    },
    glasses(ctx, p) {
      const F = S().face, g = new T.Group(), frame = ctx.m();
      const lens = p.dark ? FV.Character.plain('#1b1b22', 0.1, { metalness: 0.4, transparent: true, opacity: 0.86 }) : FV.Character.plain('#e8f2f6', 0.05, { transparent: true, opacity: 0.18 });
      for (const sx of [1, -1]) {
        const x = sx * F.eyeX, z = FV.Character.headSurfaceZ(x, F.eyeY) + 0.018;
        const rim = C().mesh(new T.TorusGeometry(p.dark ? 0.026 : 0.022, 0.0028, 6, 28), frame); rim.position.set(x, F.eyeY, z); rim.rotation.y = sx * 0.12; if (p.dark) rim.scale.set(1.15, 0.85, 1); g.add(rim);
        const l = C().mesh(new T.CircleGeometry(p.dark ? 0.026 : 0.022, 28), lens, false); l.position.copy(rim.position); l.rotation.copy(rim.rotation); l.scale.copy(rim.scale); g.add(l);
        const arm = C().mesh(new T.BoxGeometry(0.003, 0.004, 0.11), frame); arm.position.set(sx * 0.1, F.eyeY + 0.004, z - 0.058); arm.rotation.y = sx * 0.12; g.add(arm);
      }
      const bridge = C().mesh(new T.TorusGeometry(0.012, 0.0025, 4, 10, Math.PI), frame); bridge.position.set(0, F.eyeY + 0.006, FV.Character.headSurfaceZ(0, F.eyeY) + 0.012); g.add(bridge);
      ctx.add('headC', g);
    },
    hoops(ctx) { for (const sx of [1, -1]) { const h = C().mesh(new T.TorusGeometry(0.019, 0.0028, 8, 28), ctx.m()); h.position.set(sx * (S().face.earX + 0.004), -0.05, 0.004); h.rotation.y = Math.PI / 2; ctx.add('headC', h); } },
    studs(ctx) { for (const sx of [1, -1]) { const h = C().mesh(new T.SphereGeometry(0.0075, 12, 10), ctx.m()); h.position.set(sx * (S().face.earX + 0.008), -0.026, 0.006); ctx.add('headC', h); } },
    pendant(ctx) {
      const ch = C().mesh(new T.TorusGeometry(0.075, 0.0018, 6, 48), ctx.m()); ch.rotation.x = Math.PI / 2 - 0.62; ch.position.set(0, 0.475, 0.02); ch.scale.set(1, 0.85, 1); ctx.add('hips', ch);
      const pd = C().mesh(new T.OctahedronGeometry(0.012), ctx.m()); pd.scale.y = 1.4; pd.position.set(0, 0.43, frontZ(0, 0.43, 0) + 0.012); ctx.add('hips', pd);
    },
    scarf(ctx, p) {
      const t = p.chunky ? 0.026 : 0.014;
      ring(ctx, 'neck', 0.0, S().neck.r + t + 0.01, t, null, 0.95);
      const knot = C().mesh(new T.SphereGeometry(p.chunky ? t * 1.1 : t * 1.5, 14, 10), ctx.m()); knot.position.set(0.02, -0.01, S().neck.r + t + 0.02); ctx.add('neck', knot);
      for (const [x, rz, len] of [[0.03, 0.18, p.chunky ? 0.3 : 0.13], [0.0, -0.08, p.chunky ? 0.26 : 0.1]]) {
        const tail = C().mesh(new T.BoxGeometry(p.chunky ? 0.07 : 0.04, len, p.chunky ? 0.02 : 0.006), ctx.m(true));
        tail.position.set(x, 0.43 - len / 2, frontZ(x, 0.43 - len / 2, 0.02) + 0.02); tail.rotation.z = rz; ctx.add('hips', tail);
      }
    },
    tote(ctx) {
      const g = new T.Group(); g.position.set(0, -0.2, 0.0);
      g.add(C().mesh(new T.BoxGeometry(0.05, 0.25, 0.27), ctx.m()));
      const h = C().mesh(new T.TorusGeometry(0.06, 0.006, 6, 18, Math.PI), ctx.m()); h.rotation.y = Math.PI / 2; h.position.y = 0.12; h.scale.set(1, 1.3, 1); g.add(h);
      ctx.add('hand.R', g);
    },
    crossbody(ctx) {
      const st = C().mesh(new T.TorusGeometry(0.28, 0.0045, 6, 64), ctx.m()); st.position.set(0.0, 0.2, 0); st.rotation.set(Math.PI / 2, 0.58, 0); st.scale.set(0.62, 0.8, 1); ctx.add('hips', st);
      const bag = C().mesh(new T.BoxGeometry(0.15, 0.11, 0.045), ctx.m()); bag.position.set(0.16, 0.02, 0.085); bag.rotation.y = 0.55; ctx.add('hips', bag);
      const flap = C().mesh(new T.BoxGeometry(0.152, 0.06, 0.006), ctx.m()); flap.position.set(0.172, 0.045, 0.104); flap.rotation.y = 0.55; ctx.add('hips', flap);
    },
    watch(ctx) {
      const A = S().arm, y = -A.foreLen + 0.03;
      ring(ctx, 'foreArm.L', y, A.foreR2 + 0.005, 0.0045, FV.Character.mat('#1d1a1f', 'leather'), 1);
      const face = C().mesh(new T.CylinderGeometry(0.014, 0.014, 0.006, 20), ctx.m()); face.rotation.z = Math.PI / 2; face.position.set(A.foreR2 + 0.007, y, 0); ctx.add('foreArm.L', face);
    },
    bangles(ctx) { const A = S().arm; for (let i = 0; i < 3; i++) ring(ctx, 'foreArm.R', -A.foreLen + 0.02 + i * 0.016, A.foreR2 + 0.008 + i * 0.001, 0.004, null, 1); }
  };

  function shoe(ctx, o) {
    for (const s of ['L', 'R']) {
      const body = C().mesh(new T.CapsuleGeometry(o.r, 0.13, 6, 16), ctx.m());
      body.rotation.x = Math.PI / 2; body.scale.set(0.86, 1, 0.72); body.position.set(0, -0.008, 0.058); ctx.add('foot.' + s, body);
      const sole = C().mesh(new T.BoxGeometry(o.r * 1.6, o.soleH, 0.225), FV.Character.plain(o.sole, 0.8));
      sole.position.set(0, -0.04 + o.soleH / 2, 0.058); ctx.add('foot.' + s, sole);
      if (o.heel) { const h = C().mesh(new T.BoxGeometry(0.06, o.heel, 0.05), FV.Character.plain(o.sole, 0.8)); h.position.set(0, -0.04 + o.heel / 2, -0.035); ctx.add('foot.' + s, h); }
    }
  }

  /** Dresser: keeps worn garments in sync with Store state. */
  function Dresser(rig) {
    const worn = {}; // slot -> { key, meshes[], profiles[] }
    const UNDER = ['top', 'bottom', 'dress'];
    function remove(slot) {
      const w = worn[slot]; if (!w) return;
      for (const m of w.meshes) { m.parent && m.parent.remove(m); m.traverse(o => o.geometry && o.geometry.dispose()); }
      delete worn[slot];
    }
    function equip(slot, e) {
      const it = FV.itemById(e.id), b = builders[it.builder];
      if (!b) { console.error('No builder', it.builder); return; }
      const meshes = [], profiles = [];
      const ctx = {
        profile: f => profiles.push(f),
        under: slot === 'outer' ? y => Math.max(0, ...UNDER.flatMap(u => worn[u] ? worn[u].profiles.map(f => f(y)) : [])) : null,
        m: double => FV.Character.mat(e.color, e.material, double),
        add(bone, obj) { (rig.bones[bone] || rig.bones.hips).add(obj); obj.userData.slot = slot; meshes.push(obj); }
      };
      b(ctx, it.params);
      worn[slot] = { key: `${e.id}|${e.color}|${e.material}`, meshes, profiles, born: performance.now() };
    }
    return {
      sync(eq) {
        let changed = [];
        const keyOf = e => `${e.id}|${e.color}|${e.material}`;
        let underChanged = false;
        for (const slot of Object.keys(worn)) if (!eq[slot] || worn[slot].key !== keyOf(eq[slot])) { if (UNDER.includes(slot) && (!eq[slot] || worn[slot].key.split('|')[0] !== eq[slot].id)) underChanged = true; remove(slot); }
        for (const u of UNDER) if (eq[u] && !worn[u]) underChanged = true;
        if (underChanged) remove('outer'); // re-fit outerwear over the new layers
        for (const slot of UNDER) if (eq[slot] && !worn[slot]) { equip(slot, eq[slot]); changed.push(slot); }
        for (const [slot, e] of Object.entries(eq)) if (!worn[slot]) { equip(slot, e); changed.push(slot); }
        return changed;
      },
      worn,
      /** Pop-in animation for freshly equipped pieces. */
      update(now) {
        for (const w of Object.values(worn)) {
          const t = Math.min(1, (now - w.born) / 160);
          if (t >= 1 && w.done) continue;
          const k = 0.94 + 0.06 * (1 - Math.pow(1 - t, 3));
          for (const m of w.meshes) { if (!m.userData.base) m.userData.base = m.scale.clone(); m.scale.copy(m.userData.base).multiplyScalar(k); }
          if (t >= 1) w.done = true;
        }
      }
    };
  }

  FV.Clothing = { builders, Dresser, LAYER };
})();
