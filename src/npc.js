/* FASHIONVERSE — shared animation (walk/idle/photo poses) and plaza residents with style requests. */
import * as THREE from 'three';
const T = THREE;

const POSES = [['stand', 'Relaxed'], ['hip', 'Hand on hip'], ['wave', 'Wave'], ['power', 'Power pose'], ['twirl', 'Twirl']];
/** Drives a rig's bones. walk 0..1, run 0/1, phase = stride phase, poseId = photo/idle pose. */
function pose(rig, body, t, walk, run, phase, poseId) {
  const B = rig.bones, sw = walk, ph = phase;
  const legA = 0.48 * sw * (1 + run * 0.25), armA = 0.42 * sw;
  for (const [s, sign] of [['L', 1], ['R', -1]]) {
    const p = ph + (sign > 0 ? 0 : Math.PI);
    B['upperLeg.' + s].rotation.set(-Math.sin(p) * legA, 0, 0);
    B['lowerLeg.' + s].rotation.x = Math.max(0, -Math.cos(p)) * 0.9 * sw + 0.02;
    B['foot.' + s].rotation.x = -Math.max(0, Math.sin(p)) * 0.25 * sw;
    B['upperArm.' + s].rotation.set(Math.sin(p) * armA + Math.sin(t * 1.1 + sign) * 0.02 * (1 - sw), 0, sign * (0.02 + Math.sin(t * 0.9) * 0.012) * (1 - sw));
    B['foreArm.' + s].rotation.set(-0.12 - Math.max(0, Math.sin(p)) * 0.35 * sw, 0, 0);
  }
  B.hips.position.y = body.hipHeight + (Math.abs(Math.cos(ph)) * 0.025 - 0.018) * sw + Math.sin(t * 1.6) * 0.002 * (1 - sw);
  B.hips.rotation.set(0, Math.sin(ph) * 0.07 * sw, 0);
  B.spine.rotation.set(0.04 * sw * (1 + run), 0, 0);
  B.chest.rotation.set(Math.sin(t * 1.6) * 0.008, -Math.sin(ph) * 0.06 * sw, 0);
  // blink: quick close every few seconds, sometimes double
  if (B['lid.L']) { const c = (t + (rig.seed || (rig.seed = Math.random() * 9))) % 4.3, b = Math.max(0, 1 - Math.abs(c - 0.09) / 0.09, (rig.seed * 7 | 0) % 2 ? 1 - Math.abs(c - 0.36) / 0.08 : 0); for (const s of ['L', 'R']) { const l = B['lid.' + s]; l.rotation.x = b * 1.4; l.scale.setScalar(1 + 0.07 * Math.min(1, b * 3)); } } // the closing lid passes over the catchlights
  if (sw < 0.99) { // relaxed contrapposto: weight on one leg, soft elbows, hips and shoulders counter-tilt
    const k = 1 - sw; B.hips.rotation.z = -0.035 * k; B.hips.position.x = 0.012 * k; B.spine.rotation.z = 0.03 * k; B.chest.rotation.z = 0.028 * k;
    B['upperLeg.L'].rotation.set(B['upperLeg.L'].rotation.x - 0.09 * k, 0.16 * k, 0.05 * k); B['lowerLeg.L'].rotation.x += 0.16 * k; B['foot.L'].rotation.x -= 0.06 * k; B['upperLeg.R'].rotation.z = 0.01 * k; B['upperLeg.R'].rotation.y = -0.1 * k;
    for (const [s, g] of [['L', 1], ['R', -1]]) { B['upperArm.' + s].rotation.x += 0.05 * k; B['foreArm.' + s].rotation.x -= 0.16 * k; B['foreArm.' + s].rotation.z = -g * 0.07 * k; }
  } else { B.hips.position.x = 0; B.spine.rotation.z = 0; }
  B.head.rotation.set(Math.sin(t * 0.5) * 0.03 * (1 - sw), Math.sin(t * 0.37) * 0.12 * (1 - sw), 0);
  if (rig.lift) { // heels: lift the hips and pitch the feet toe-down (solved so the toe meets the ground)
    B.hips.position.y += rig.lift;
    for (const s of ['L', 'R']) B['foot.' + s].rotation.x += rig.pitch;
  }
  if (sw > 0.05 || !poseId || poseId === 'stand') return;
  if (poseId === 'hip' || poseId === 'power') {
    const sides = poseId === 'power' ? [['L', 1], ['R', -1]] : [['L', 1]];
    for (const [s, sign] of sides) { B['upperArm.' + s].rotation.set(0.15, 0, sign * 0.72); B['foreArm.' + s].rotation.set(-0.4, 0, -sign * 1.75); }
    B.hips.rotation.z = 0.05; B.chest.rotation.z = -0.04; B.head.rotation.z = poseId === 'hip' ? 0.1 : 0; B['foot.L'].rotation.x = rig.lift ? rig.pitch : 0; 
    B['upperLeg.L'].rotation.set(-0.06, 0, 0.06); B['upperLeg.R'].rotation.set(0.02, 0, poseId === 'power' ? -0.14 : -0.02);
    if (poseId === 'power') B['upperLeg.L'].rotation.z = 0.14;
    B['lowerLeg.L'].rotation.x = 0.12;
  } else if (poseId === 'wave') {
    B['upperArm.R'].rotation.set(0, 0, -2.5); B['foreArm.R'].rotation.set(0, 0, -0.35 + Math.sin(t * 7) * 0.35);
    B.head.rotation.z = -0.08; B.chest.rotation.z = 0.04;
  } else if (poseId === 'twirl') {
    const k = Math.sin(t * 2.2);
    B['upperArm.L'].rotation.set(0, 0, 1.2 + 0.1 * k); B['upperArm.R'].rotation.set(0, 0, -1.2 - 0.1 * k);
    B['foreArm.L'].rotation.set(0, 0, 0.3); B['foreArm.R'].rotation.set(0, 0, -0.3);
    B.hips.rotation.y = t * 1.6; B['upperLeg.R'].rotation.set(-0.1, 0, -0.05); B['lowerLeg.R'].rotation.x = 0.5;
    B.hips.position.y += 0.02;
  }
}

const PEOPLE = [
  { name: 'Amara', preset: 1, wants: 'bold', hello: 'The light on this square is begging for something bold.' },
  { name: 'Kai', preset: 5, wants: 'street', hello: 'Heading to the skate spot. Show me your best street look?' },
  { name: 'Mei', preset: 2, wants: 'minimal', hello: 'I love a clean, minimal silhouette. Got one?' },
  { name: 'Theo', preset: 8, wants: 'vintage', hello: 'Thrift hunter here. Anything vintage in that outfit?' },
  { name: 'Rosa', preset: 9, wants: 'cozy', hello: 'Feels like a cozy-layers kind of day, right?' }
];

function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function outfitFor(tag) {
  const pool = slot => FV.ITEMS.filter(i => i.slot === slot);
  const pref = slot => { const p = pool(slot).filter(i => i.tags.includes(tag)); return pick(p.length ? p : pool(slot)); };
  const eq = {};
  const put = it => { eq[it.slot] = { id: it.id, color: pick(it.colorways), material: pick(it.materials), pattern: pick(it.patterns) }; };
  if (Math.random() < 0.3) put(pref('dress')); else { put(pref('top')); put(pref('bottom')); }
  put(pref('shoes'));
  if (Math.random() < 0.5) put(pref('outer'));
  for (const s of ['hat', 'eyes', 'neck', 'bag', 'ears', 'belt', 'scarf']) if (Math.random() < 0.35) put(pref(s));
  return eq;
}

/** Soft grounding shadow for residents (they skip the shadow map). */
let blobM = null;
function blob() {
  if (!blobM) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(70,40,35,.62)'); r.addColorStop(0.45, 'rgba(70,40,35,.3)'); r.addColorStop(1, 'rgba(70,40,35,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); blobM = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); }
  const m = new T.Mesh(new T.PlaneGeometry(0.85, 0.7), blobM); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; return m;
}

/** Spawns residents into the plaza. Must run while no player rebuild is in progress (FV.body is swapped and restored). */
function spawn(plaza) {
  const keep = FV.body; FV.lod = 0.45;
  const list = PEOPLE.map((p, i) => {
    const rig = FV.Character.build(FV.APPEARANCE.PRESETS[p.preset].look);
    const body = FV.body;
    FV.Clothing.Dresser(rig).sync(outfitFor(p.wants));
    rig.root.traverse(o => { if (o.isMesh) o.castShadow = false; });
    const a = (i / PEOPLE.length) * Math.PI * 2;
    const npc = Object.assign({}, p, { rig, body, x: Math.cos(a) * 7, z: Math.sin(a) * 7 + 1, heading: a, speed: 0, phase: 0, target: null, wait: Math.random() * 3, talking: false });
    rig.root.position.set(npc.x, 0, npc.z); rig.root.add(blob());
    plaza.scene.add(rig.root);
    return npc;
  });
  FV.body = keep; FV.lod = 1;
  return list;
}

function update(list, plaza, dt, t, player) {
  for (const n of list) {
    if (n.talking) {
      n.speed = 0;
      let d = Math.atan2(player.x - n.x, player.z - n.z) - n.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
      n.heading += d * Math.min(1, dt * 6);
    } else if (n.wait > 0) { n.wait -= dt; n.speed *= 0.85; }
    else {
      if (!n.target) n.target = { x: (Math.random() * 2 - 1) * 13, z: (Math.random() * 2 - 1) * 11 + 1 };
      const dx = n.target.x - n.x, dz = n.target.z - n.z, dist = Math.hypot(dx, dz);
      if (dist < 0.4 || (n.stuck = (n.stuck || 0) + dt) > 9) { n.target = null; n.wait = 2 + Math.random() * 4; n.stuck = 0; }
      else {
        let d = Math.atan2(dx, dz) - n.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
        n.heading += d * Math.min(1, dt * 4); n.speed += (1.1 - n.speed) * Math.min(1, dt * 4);
      }
    }
    const px = n.x, pz = n.z;
    n.x += Math.sin(n.heading) * n.speed * dt; n.z += Math.cos(n.heading) * n.speed * dt;
    [n.x, n.z] = FV.World.collide(plaza.colliders, n.x, n.z, 0.3);
    if (Math.hypot(n.x - player.x, n.z - player.z) < 0.7) { n.x = px; n.z = pz; }
    n.x = Math.max(plaza.bounds.x0, Math.min(plaza.bounds.x1, n.x)); n.z = Math.max(plaza.bounds.z0, Math.min(plaza.bounds.z1, n.z));
    n.phase += dt * n.speed * 3.4;
    n.rig.root.position.set(n.x, 0, n.z); n.rig.root.rotation.y = n.heading;
    n.rig.root.visible = Math.hypot(n.x - player.x, n.z - player.z) < 14; // draw-call budget
    if (!n.rig.root.visible) continue;
    pose(n.rig, n.body, t + n.preset, Math.min(1, n.speed / 1.6), 0, n.phase, n.talking ? 'hip' : null);
  }
}

/** Judge the player's outfit for an NPC's wanted tag. */
function judge(npc, equipped) {
  const hits = Object.values(equipped).filter(e => FV.itemById(e.id).tags.includes(npc.wants)).map(e => FV.itemById(e.id).name);
  return { hits, pass: hits.length >= 2, reward: 15 + 5 * Math.min(3, hits.length) };
}

FV.Anim = { pose, POSES };
FV.NPC = { spawn, update, judge, PEOPLE };
