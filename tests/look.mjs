// Dev helper: node tests/look.mjs <scenes,comma> [laptop|phone|tablet|portrait]. Saves screenshots to tests/shots.
import { createRequire } from 'module'; import { preview } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const V = { laptop: { viewport: { width: 1280, height: 720 } }, phone: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, portrait: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, tablet: { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true } };
const scenes = (process.argv[2] || 'title').split(','), dev = process.argv[3] || 'laptop';
const srv = await preview({ build: { outDir: process.env.OUT || 'dist' }, preview: { port: 0 }, logLevel: 'silent' }); const url = srv.resolvedUrls.local[0] + '?debug';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ ...V[dev], deviceScaleFactor: 1 }); p.on('pageerror', (e) => console.log('ERR', e.message, e.stack?.split('\n')[1])); p.on('console', (m) => m.type() === 'error' && console.log('CON', m.text().slice(0, 600)));
await p.addInitScript((q) => { const s = { v: 1, introSeen: true, coins: 320, unlocked: 7, profile: { name: 'Professor Nibbles', trait: 'greedy', dream: 'chef', look: { fur: '#8d8794', belly: '#efe3d6', pattern: 'hooded', eyes: '#1b1420', ear: 0.6, chonk: 0.5, tail: 0.6, snout: 0.5, hat: 'none', face: 'none', neck: 'scarf' } }, up: {}, ab: { dash: true }, chapters: { kitchen: { stars: 2 } }, tips: { home: 1 }, settings: { quality: q } }; if (!sessionStorage.k) { localStorage.setItem('ratata-save-v1', JSON.stringify(s)); sessionStorage.k = 1; } }, process.env.Q || 'high');
await p.goto(url); await p.waitForFunction(() => window.__g && __g.world && !__g.swapping, null, { timeout: 60000 });
const run = (s) => p.evaluate((s) => { const g = __g; g.draw = () => {}; for (let i = 0; i < s * 30; i++) g.step(1 / 30); delete g.draw; }, s), shot = async (n) => { await p.waitForTimeout(700); await p.screenshot({ path: `tests/shots/${dev}-${n}.png` }); };
for (const sc of scenes) {
  const [n, a] = sc.split(':');
  if (n === 'title') { await run(3); await shot('title'); }
  else if (n === 'creator') { await p.evaluate(() => __g.goCreator()); await p.waitForTimeout(1500); await shot('creator'); }
  else if (n === 'intro') { await p.evaluate(() => __g.goIntro()); await p.waitForTimeout(1500); let t = 0; for (const T of (a || '3-9.8-14-20.5-23.5-27-32.4-33.8-35.3-37.5-42-46').split('-').map(Number)) { await p.evaluate((T) => { const g = __g; g.draw = () => {}; while (g.scene3.t < T) g.step(1 / 30); delete g.draw; }, T); await shot('intro-' + T); } }
  else if (n === 'hub') { await p.evaluate(() => __g.goHub()); await p.waitForTimeout(1500); await run(2); await shot('hub'); }
  else if (['chapters', 'shop', 'goals', 'wheel', 'settings', 'account', 'pauseMenu', 'credits'].includes(n)) { await p.evaluate((n) => __g.ui[n](), n); await shot(n); await p.evaluate(() => __g.ui.closeSheet()); }
  else { await p.evaluate((n) => { n === 'rush' ? __g.rush() : __g.play(n); }, n); await p.waitForTimeout(2600); await run(1.5); if (process.env.START) await shot(n + '-start'); await p.waitForTimeout(1600); await run(2); await shot(n + '-go'); console.log(n, await p.evaluate(() => JSON.stringify(__g.renderer.info.render))); }
}
await b.close(); await srv.close(); process.exit(0);
