/* FASHIONVERSE visual + perf capture: node tests/shots.js <outDir>
 * Captures studio full body, face, outfit sets and plaza; prints renderer.info per view.
 * Uses the same static server as the smoke test. Numbers come from SwiftShader (CPU GL), so frame
 * times are only comparable run-to-run on this machine; draw calls / triangles are exact. */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { serve } = require('./server');

const OUT = path.resolve(process.argv[2] || 'shots');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const srv = await serve();
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(srv.url + '/index.html');
  await page.waitForFunction(() => window.FV && FV.App && FV.App.frames > 3, null, { timeout: 30000 });
  await page.evaluate(() => { FV.Store.reset(); FV.Store.finishCreation(); FV.UI.setCollapsed(false); FV.UI.setTab('challenge'); if (FV.App.auto) { FV.App.auto.on = false; FV.App.setQuality('high'); } /* full resolution; no thumbnail renders during measurement */ });
  const info = async label => {
    const r = await page.evaluate(async () => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const i = FV.App.post ? FV.App.post.stats : FV.App.renderer.info.render; const f0 = FV.App.frames, t0 = performance.now();
      await new Promise(r => setTimeout(r, 1500));
      return { calls: i.calls, tris: i.triangles, geos: FV.App.renderer.info.memory.geometries, tex: FV.App.renderer.info.memory.textures, fps: +((FV.App.frames - f0) / ((performance.now() - t0) / 1000)).toFixed(1) };
    });
    console.log(label.padEnd(22), JSON.stringify(r));
    return r;
  };
  const shot = async name => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, name + '.png') }); };
  const outfits = [
    ['casual', { top: 'tee_basic', bottom: 'jeans_straight', shoes: 'sneakers_court' }],
    ['evening', { dress: 'dress_slip', shoes: 'heels_point', ears: 'hoops', neck: 'pendant' }],
    ['layers', { top: 'knit_turtle', bottom: 'skirt_midi', outer: 'trench_classic', shoes: 'boots_chelsea', hat: 'beret' }],
    ['gala', { dress: 'ballgown', hairacc: 'tiara', gloves: 'opera_gloves', ears: 'drops_crystal', shoes: 'heeled_sandal' }],
    ['preppy', { top: 'oxford', outer: 'vest_sweater', bottom: 'micro_skirt', legs: 'knee_socks', shoes: 'mary_jane', tie: 'necktie', eyes: 'rect_frames' }],
    ['street', { top: 'hoodie', bottom: 'cargo', shoes: 'chunky_sneaker', hat: 'cap_sport', bag: 'belt_bag', ears: 'hoops_big' }],
    ['luxe', { top: 'blouse_satin', bottom: 'pencil_skirt', shoes: 'heels_point', bag: 'quilted_bag', neck: 'pearl_strand', eyes: 'cateye' }]
  ];
  const wear = o => page.evaluate(o => {
    const S = FV.Store; S.state.equipped = {};
    for (const [slot, id] of Object.entries(o)) { const it = FV.itemById(id); if (!it) continue; if (!S.owns(id)) S.state.owned.push(id); S.state.equipped[it.slot] = S.entryFor ? S.entryFor(it) : { id, color: it.colorways[0], material: it.materials[0] }; }
    S.addCoins(0);
  }, o);
  for (const [name, o] of outfits) { await wear(o); await page.evaluate(() => FV.App.focus(FV.App.modes ? 'outfit' : 'body')); await page.waitForTimeout(900); await shot('studio-' + name); }
  await info('studio body');
  await page.evaluate(() => FV.App.focus('face')); await shot('face'); await info('studio face');
  for (const p of [1, 2, 5, 8]) { await page.evaluate(p => FV.Store.applyPreset(p), p); await page.waitForTimeout(200); await shot('face-preset' + p); }
  await page.evaluate(() => { FV.Store.applyPreset(0); FV.App.focus('body'); FV.App.setMode('plaza'); });
  await shot('plaza'); await info('plaza spawn');
  if (await page.evaluate(() => FV.App.modes && FV.App.modes.includes('boutique'))) {
    await page.evaluate(() => FV.App.setMode('boutique')); await shot('boutique'); await info('boutique');
  }
  await page.evaluate(() => FV.App.setMode('loft')); await shot('loft'); await info('loft');
  console.log(errors.length ? 'ERRORS: ' + errors.join(' | ') : 'no errors');
  await browser.close(); srv.close();
})();
