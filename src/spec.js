/* FASHIONVERSE — BASE body proportions (rig v2). Player appearance sliders (src/appearance.js)
 * derive the live body `FV.body` from these. Source of truth: docs/CHARACTER_BIBLE.md. */
(function () {
  'use strict';
  const SPEC = Object.freeze({
    version: '1.0',
    name: 'Noa Vale',
    height: 1.70,
    hipHeight: 0.92,
    depthScale: 0.72, // torso front-back flattening (applies to body AND garments)
    // Torso lathe profile: [radius, y relative to hips bone]
    torsoProfile: Object.freeze([
      [0.0, -0.11], [0.10, -0.105], [0.138, -0.07], [0.145, -0.02], [0.14, 0.04],
      [0.125, 0.11], [0.11, 0.18], [0.118, 0.26], [0.132, 0.34], [0.135, 0.39],
      [0.128, 0.44], [0.10, 0.485], [0.06, 0.51], [0.0, 0.52]
    ].map(Object.freeze)),
    shoulder: Object.freeze({ x: 0.175, y: 0.455, r: 0.048 }),
    neck: Object.freeze({ r: 0.042, len: 0.075, y: 0.50 }),
    head: Object.freeze({ r: 0.122, scale: Object.freeze([0.92, 1.05, 0.96]), centerY: 0.09 }),
    arm: Object.freeze({ upperLen: 0.28, upperR: 0.04, upperR2: 0.034, foreLen: 0.25, foreR: 0.032, foreR2: 0.026, handLen: 0.085, restZ: 0.10 }),
    leg: Object.freeze({ x: 0.075, y: -0.045, upperLen: 0.42, upperR: 0.068, upperR2: 0.05, lowerLen: 0.415, lowerR: 0.047, lowerR2: 0.033, footLen: 0.21 }),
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

  window.FV = window.FV || {};
  FV.SPEC = SPEC;
  FV.torsoRadiusAt = torsoRadiusAt;
})();
