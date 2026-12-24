/* FASHIONVERSE — BASE body proportions (rig v3, stylised proportions). Player appearance sliders (src/appearance.js)
 * derive the live body `FV.body` from these. Source of truth: docs/CHARACTER_BIBLE.md. */
const SPEC = Object.freeze({
  version: '2.0',
  name: 'Noa Vale',
  height: 1.63,
  hipHeight: 0.775,
  depthScale: 0.72, // torso front-back flattening (applies to body AND garments)
  // Torso lathe profile: [radius, y relative to hips bone]
  torsoProfile: Object.freeze([
    [0.0, -0.11], [0.10, -0.105], [0.138, -0.07], [0.145, -0.02], [0.14, 0.04],
    [0.125, 0.11], [0.11, 0.18], [0.118, 0.26], [0.132, 0.34], [0.135, 0.39],
    [0.128, 0.44], [0.10, 0.485], [0.06, 0.51], [0.0, 0.52]
  ].map(Object.freeze)),
  shoulder: Object.freeze({ x: 0.158, y: 0.45, r: 0.05 }),
  neck: Object.freeze({ r: 0.043, len: 0.045, y: 0.50 }),
  // the head (face, hair, hats, glasses, earrings) is authored at r 0.122 and scaled as one unit by k
  head: Object.freeze({ r: 0.122, scale: Object.freeze([0.97, 1.03, 0.97]), centerY: 0.168, k: 1.5 }),
  arm: Object.freeze({ upperLen: 0.24, upperR: 0.042, upperR2: 0.036, foreLen: 0.215, foreR: 0.036, foreR2: 0.027, handLen: 0.085, restZ: 0.13 }),
  leg: Object.freeze({ x: 0.074, y: -0.045, upperLen: 0.345, upperR: 0.071, upperR2: 0.052, lowerLen: 0.345, lowerR: 0.05, lowerR2: 0.035, footLen: 0.21 }),
  face: Object.freeze({
    eyeX: 0.042, eyeY: 0.012, eyeZ: 0.097, iris: '#3b2a20',
    browLift: 0.03, noseLen: 0.025, noseY: -0.022, mouthY: -0.055, mouthW: 0.04, lip: '#b5655d', earX: 0.108
  }),
  hair: Object.freeze({ color: '#2b1d16', roughness: 0.55, style: 'bob-fringe' }),
  skin: Object.freeze({ color: '#c99a7a', roughness: 0.6, blush: '#d98b80' }),
  personality: 'Curious, warm, quietly bold. Mixes vintage with tech-wear.',
  fashionIdentity: 'Soft structure: clean tailoring + one playful accent.'
});

// Linear interpolation of torso radius at a given y (hips-relative)
function torsoRadiusAt(y) {
  const p = (FV.body || SPEC).torsoProfile;
  if (y <= p[0][1]) return p[0][0];
  for (let i = 1; i < p.length; i++) {
    if (y <= p[i][1]) {
      const t = (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]);
      return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t;
    }
  }
  return p[p.length - 1][0];
}

FV.SPEC = SPEC;
FV.torsoRadiusAt = torsoRadiusAt;
