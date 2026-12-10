/* FASHIONVERSE — furniture catalog for the Loft. Procedural placeholder builders; each returns a Group
 * sitting on y=0, centred on its footprint. Swap a builder for a glTF later without touching gameplay. */
(function () {
  'use strict';
  const T = THREE;
  const M = (g, c, r = 0.7, x) => FV.Character.mesh(g, FV.Character.plain(c, r, x));
  const box = (w, h, d, c, r) => M(new T.BoxGeometry(w, h, d), c, r);
  const cyl = (rt, rb, h, c, r, s = 24) => M(new T.CylinderGeometry(rt, rb, h, s), c, r);
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const dark = c => '#' + new T.Color(c).multiplyScalar(0.7).getHexString();
  const WOOD = '#9a6b47', METAL = '#2a2a2e';

  const F = (id, name, price, w, d, colors, build, floor) => ({ id, name, price, w, d, colors, build, floor: !!floor });
  const FURNITURE = [
    F('bed', 'Cloud Bed', 0, 1.6, 2.1, ['#f2e6da', '#a8c3b0', '#e7b3a8', '#8e9fc4'], (g, c) => {
      g.add(at(box(1.6, 0.3, 2.1, WOOD), 0, 0.15, 0));
      g.add(at(box(1.5, 0.22, 2.0, '#fbf7f2', 0.9), 0, 0.41, 0));
      g.add(at(box(1.54, 0.08, 1.4, c, 0.95), 0, 0.55, 0.3));
      for (const x of [-0.38, 0.38]) g.add(at(box(0.6, 0.14, 0.38, '#ffffff', 0.95), x, 0.58, -0.75));
      g.add(at(box(1.6, 0.9, 0.08, WOOD), 0, 0.45, -1.04));
    }),
    F('sofa', 'Velvet Sofa', 120, 2.0, 0.9, ['#2f6f73', '#d4506b', '#c9a876', '#5a3e6b'], (g, c) => {
      g.add(at(box(2.0, 0.4, 0.9, c, 0.95), 0, 0.25, 0));
      g.add(at(box(2.0, 0.5, 0.22, c, 0.95), 0, 0.6, -0.34));
      for (const x of [-0.92, 0.92]) g.add(at(box(0.18, 0.55, 0.9, dark(c), 0.95), x, 0.32, 0));
      for (const x of [-0.45, 0.45]) g.add(at(box(0.85, 0.12, 0.62, c, 0.9), x, 0.51, 0.08));
    }),
    F('armchair', 'Shell Armchair', 70, 0.9, 0.9, ['#e7b3a8', '#f2e6da', '#2f6f73', '#c9a876'], (g, c) => {
      const s = M(new T.SphereGeometry(0.45, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), c, 0.9, { side: T.DoubleSide }); s.position.y = 0.72; s.scale.set(1, 0.9, 1); g.add(s);
      g.add(at(cyl(0.38, 0.38, 0.12, dark(c)), 0, 0.42, 0.02));
      g.add(at(cyl(0.04, 0.12, 0.36, METAL, 0.4), 0, 0.18, 0));
    }),
    F('coffee_table', 'Marble Coffee Table', 60, 1.1, 0.6, ['#f3ede6', '#1d1a1f', '#c9a876'], (g, c) => {
      g.add(at(box(1.1, 0.05, 0.6, c, 0.25), 0, 0.4, 0));
      for (const x of [-0.45, 0.45]) g.add(at(box(0.05, 0.38, 0.5, METAL, 0.4), x, 0.19, 0));
    }),
    F('rug_round', 'Round Rug', 0, 2.4, 2.4, ['#e7b3a8', '#d8c3a5', '#2f6f73', '#c5d86d'], (g, c) => {
      g.add(at(cyl(1.2, 1.2, 0.015, c, 1, 48), 0, 0.008, 0));
      const r = M(new T.TorusGeometry(1.0, 0.02, 4, 64), dark(c), 1); r.rotation.x = Math.PI / 2; r.position.y = 0.017; g.add(r);
    }, true),
    F('rug_rect', 'Striped Rug', 45, 2.6, 1.8, ['#f2e6da', '#9b2d3c', '#3d5a80'], (g, c) => {
      g.add(at(box(2.6, 0.015, 1.8, c, 1), 0, 0.008, 0));
      for (let i = -2; i <= 2; i++) g.add(at(box(0.18, 0.016, 1.8, dark(c), 1), i * 0.45, 0.009, 0));
    }, true),
    F('plant', 'Fiddle Plant', 0, 0.5, 0.5, ['#d8c9bb', '#1d1a1f', '#d4506b'], (g, c) => {
      g.add(at(cyl(0.2, 0.16, 0.4, c, 0.6), 0, 0.2, 0));
      g.add(at(cyl(0.02, 0.025, 0.7, '#6b4a2b', 0.9, 8), 0, 0.75, 0));
      for (const [x, y, z, r] of [[0, 1.2, 0, 0.26], [0.15, 1.0, 0.05, 0.2], [-0.14, 1.05, -0.06, 0.2], [0.04, 1.42, 0.02, 0.16]]) g.add(at(M(new T.IcosahedronGeometry(r, 1), '#6f9e6a', 0.85), x, y, z));
    }),
    F('lamp', 'Arc Floor Lamp', 0, 0.4, 0.4, ['#d6b25e', '#1d1a1f', '#f4f1ea'], (g, c) => {
      g.add(at(cyl(0.18, 0.2, 0.04, METAL, 0.4), 0, 0.02, 0));
      g.add(at(cyl(0.015, 0.015, 1.55, c, 0.3), 0, 0.8, 0));
      const shade = M(new T.CylinderGeometry(0.12, 0.2, 0.22, 24, 1, true), c, 0.5, { side: T.DoubleSide }); shade.position.y = 1.62; g.add(shade);
      g.add(at(M(new T.SphereGeometry(0.06, 12, 10), '#fff4d6', 0.2, { emissive: new T.Color('#ffe2a8'), emissiveIntensity: 1.5 }), 0, 1.58, 0));
    }),
    F('mirror', 'Standing Mirror', 50, 0.8, 0.3, ['#d6b25e', '#1d1a1f', '#f4f1ea'], (g, c) => {
      const fr = M(new T.TorusGeometry(0.36, 0.03, 8, 40), c, 0.3, { metalness: 0.6 }); fr.scale.set(1, 2.2, 1); fr.position.y = 0.95; g.add(fr);
      const gl = M(new T.CircleGeometry(0.35, 40), '#d9e6ec', 0.02, { metalness: 0.95 }); gl.scale.set(1, 2.2, 1); gl.position.set(0, 0.95, 0.005); g.add(gl);
      g.add(at(box(0.5, 0.04, 0.3, c, 0.4), 0, 0.02, 0));
    }),
    F('rack', 'Clothing Rack', 80, 1.4, 0.5, ['#1d1a1f', '#d6b25e', '#f4f1ea'], (g, c) => {
      for (const x of [-0.68, 0.68]) { g.add(at(cyl(0.015, 0.015, 1.5, c, 0.3, 8), x, 0.75, 0)); g.add(at(box(0.06, 0.03, 0.5, c, 0.3), x, 0.015, 0)); }
      const bar = cyl(0.015, 0.015, 1.4, c, 0.3, 8); bar.rotation.z = Math.PI / 2; bar.position.y = 1.5; g.add(bar);
      ['#d4506b', '#f2e6da', '#2f6f73', '#c9a876', '#1d1a1f', '#9b2d3c'].forEach((cc, i) => { const gm = M(new T.CylinderGeometry(0.09, 0.17, 0.75, 16), cc, 0.9); gm.scale.z = 0.35; gm.position.set(-0.5 + i * 0.2, 1.1, 0); g.add(gm); });
    }),
    F('dresser', 'Oak Dresser', 75, 1.2, 0.5, ['#9a6b47', '#f2e6da', '#2f6f73'], (g, c) => {
      g.add(at(box(1.2, 0.85, 0.5, c, 0.6), 0, 0.45, 0));
      for (const y of [0.25, 0.5, 0.75]) { g.add(at(box(1.1, 0.2, 0.01, dark(c), 0.6), 0, y, 0.255)); g.add(at(box(0.12, 0.02, 0.03, '#d6b25e', 0.3), 0, y, 0.27)); }
      for (const x of [-0.5, 0.5]) g.add(at(cyl(0.025, 0.02, 0.05, METAL, 0.4, 8), x, 0.025, 0));
    }),
    F('vanity', 'Vanity Table', 95, 1.0, 0.5, ['#f2e6da', '#e7b3a8', '#1d1a1f'], (g, c) => {
      g.add(at(box(1.0, 0.06, 0.5, c, 0.5), 0, 0.75, 0));
      for (const x of [-0.45, 0.45]) for (const z of [-0.2, 0.2]) g.add(at(cyl(0.02, 0.02, 0.72, '#d6b25e', 0.3, 8), x, 0.36, z));
      const mr = M(new T.CircleGeometry(0.32, 40), '#d9e6ec', 0.02, { metalness: 0.95 }); mr.position.set(0, 1.25, -0.22); g.add(mr);
      const fr = M(new T.TorusGeometry(0.32, 0.02, 8, 40), '#d6b25e', 0.3, { metalness: 0.6 }); fr.position.set(0, 1.25, -0.22); g.add(fr);
    }),
    F('bookshelf', 'Bookshelf', 65, 1.0, 0.35, ['#9a6b47', '#f4f1ea', '#1d1a1f'], (g, c) => {
      for (const x of [-0.49, 0.49]) g.add(at(box(0.03, 1.8, 0.35, c), x, 0.9, 0));
      for (let i = 0; i < 5; i++) g.add(at(box(1.0, 0.03, 0.35, c), 0, 0.02 + i * 0.44, 0));
      const cols = ['#d4506b', '#2f6f73', '#c9a876', '#3d5a80', '#e7b3a8', '#1d1a1f'];
      for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) if ((i + s) % 4 !== 3) g.add(at(box(0.07, 0.3 + ((i * 7 + s) % 3) * 0.03, 0.24, cols[(i + s * 2) % cols.length], 0.8), -0.4 + i * 0.1, 0.2 + s * 0.44, 0));
    }),
    F('pouf', 'Knit Pouf', 30, 0.6, 0.6, ['#f2e6da', '#d4506b', '#c5d86d', '#8e9fc4'], (g, c) => {
      const p = M(new T.SphereGeometry(0.3, 24, 16), c, 1); p.scale.y = 0.65; p.position.y = 0.2; g.add(p);
    }),
    F('easel', 'Art Easel', 55, 0.8, 0.6, ['#d4506b', '#2f6f73', '#d6b25e'], (g, c) => {
      for (const x of [-0.25, 0.25]) { const l = cyl(0.015, 0.015, 1.6, WOOD, 0.8, 6); l.position.set(x, 0.78, 0); l.rotation.z = x > 0 ? -0.12 : 0.12; g.add(l); }
      const back = cyl(0.015, 0.015, 1.5, WOOD, 0.8, 6); back.position.set(0, 0.72, -0.25); back.rotation.x = 0.3; g.add(back);
      g.add(at(box(0.7, 0.55, 0.03, '#fbf7f2', 0.9), 0, 1.05, 0.04));
      g.add(at(M(new T.CircleGeometry(0.16, 32), c, 0.8), -0.08, 1.08, 0.06));
      g.add(at(box(0.2, 0.2, 0.01, '#1d1a1f', 0.8), 0.15, 0.95, 0.06));
    })
  ];
  const byId = Object.fromEntries(FURNITURE.map(f => [f.id, f]));
  const WALLS = ['#f3e7dc', '#e9d6cf', '#dfe8e1', '#e2e4ef', '#f6efd9', '#2f3b45'];
  const FLOORS = ['#c9a27e', '#a7835f', '#e7dccd', '#6e5444', '#b9b2a8'];

  function build(item) {
    const def = byId[item.id], g = new T.Group();
    def.build(g, item.color || def.colors[0]);
    g.userData.uid = item.uid;
    g.traverse(o => { if (o.isMesh) o.userData.uid = item.uid; });
    return g;
  }

  FV.Decor = { FURNITURE, byId: id => byId[id], WALLS, FLOORS, build };
})();
