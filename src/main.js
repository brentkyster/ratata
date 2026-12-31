import './ui/style.css';
import * as THREE from 'three';
import { Post } from './world/post.js';
import { loadArt } from './world/models.js';
import { Audio } from './core/audio.js';
import { Input } from './core/input.js';
import { Cloud } from './core/cloud.js';
import { load, store, fresh } from './core/save.js';
import { UI, esc } from './ui/ui.js';
import { DEATHS } from './data/writing.js';
import { CHAPTERS } from './data/shop.js';
import { shaderFlags, resetUber, glowMat, damp } from './world/kit.js';
import { Rat } from './world/rat.js';
import { Cat } from './world/cast.js';
import { light } from './world/models.js';
import { Hub } from './levels/hub.js';
import { TitleScene, Intro } from './levels/intro.js';
import { Rush } from './levels/rush.js';
import { LEVELS } from './levels/index.js';

const Q = { low: { dpr: 1, shadow: 0, fur: false, bump: false, post: false }, mid: { dpr: 1.35, shadow: 1024, fur: true, bump: true, post: true, samples: 2, dof: 0.75 }, high: { dpr: 1.75, shadow: 2048, fur: true, bump: true, post: true, samples: 4, ao: true, dof: 1 } };
const _v = new THREE.Vector3(), _z = new THREE.Vector2();

class Game {
  constructor() {
    this.save = load(); this.canvas = document.getElementById('game'); this.audio = new Audio(); this.audio.vol = this.save.settings.sfx; this.cloud = new Cloud();
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' }); this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.08, 320); this.post = new Post(this.renderer); this.chain = 0; this.chainT = 0; this.fz = 0; this.frenzy = 0; this.slowT = 0; this.stopT = 0; this.rushV = 0; this.fovK = 0;
    this.paused = false; this.shakeT = 0; this.mode = 'boot'; this.auto = this.guess(); this.applyQuality(); this.input = new Input(this.canvas); this.input.sens = this.save.settings.look; this.ui = new UI(this); this.input.onmode = () => { this.resize(); if (this.ui.hud) this.ui.controls(true); };
    addEventListener('resize', () => this.resize()); this.resize(); addEventListener('pointerdown', () => this.audio.unlock(), true); addEventListener('keydown', () => this.audio.unlock(), true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.persist(); if (this.level && !this.busy && this.mode === 'level') this.pause(); } }); this.last = 0; this.slow = 0; this.frames = 0; this.acc = 0;
  }
  guess() { const m = navigator.deviceMemory || 4, c = navigator.hardwareConcurrency || 4, t = matchMedia('(pointer: coarse)').matches; if (m <= 2 || c <= 3) return 'low'; return t || m < 8 ? 'mid' : 'high'; }
  applyQuality() { const s = this.save.settings.quality, k = s === 'auto' ? this.auto : s; this.qk = k; this.q = { ...Q[k] }; Cat.fur = k !== 'low'; this.scaleRes = 1; this.tone(); if (shaderFlags.bump !== this.q.bump) { shaderFlags.bump = this.q.bump; if (this.mode === 'boot') resetUber(); } this.resize(); }
  tone() { const p = this.q.post; this.renderer.toneMapping = p ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = p ? 1.05 : 0.72; glowMat.color.setScalar(p ? 2.1 : 1.1); }
  resize() { const w = innerWidth, h = innerHeight; if (!this.renderer) return; this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.q.dpr) * (this.scaleRes || 1)); this.renderer.setSize(w, h, false); if (this.q.post) { this.renderer.getDrawingBufferSize(_z); this.post.size(_z.x, _z.y, this.q.samples); } this.portrait = h > w; this.camera.aspect = w / h; this.camera.fov = this.fov0 = this.portrait ? 72 : 58; this.frameView(); this.camera.updateProjectionMatrix(); }
  frameView() { const w = innerWidth, h = innerHeight; if (this.mode === 'creator') { if (this.portrait) this.camera.setViewOffset(w, h, 0, h * 0.27, w, h); else this.camera.setViewOffset(w, h, Math.min(480, w * 0.46) / 2, 0, w, h); } else this.camera.clearViewOffset(); }
  get busy() { return this.paused || this.cine || !!this.ui?.cur; }

  // ---- bookkeeping ----
  persist() { store(this.save); this.cloud.queue(this.save); }
  today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
  bump(k, n = 1) { this.save.stats[k] = (this.save.stats[k] || 0) + n; }
  earn(n) { n = Math.round(n); this.save.coins += n; this.save.stats.coinsEarned += n; this.ui.updHud(); return n; }
  spend(n) { this.save.coins = Math.max(0, this.save.coins - n); this.audio.sfx('buy'); this.ui.updHud(); }
  get mult() { const s = this.save; return (1 + 0.15 * (s.up.hustle || 0)) * (s.profile?.trait === 'greedy' ? 1.1 : 1) * (1 + 0.25 * (s.gen - 1)); }
  mineCoins() { const l = this.save.up.mine || 0; if (!l || !this.save.mineAt) return 0; const h = Math.min(12, (Date.now() - this.save.mineAt) / 36e5); return Math.floor(h * l * 9 + 0.001); }
  needs(k, d) { const n = this.save.needs; n[k] = Math.max(0, Math.min(100, n[k] + d)); }
  pickCoin(c) { this.coinAcc = (this.coinAcc || 0) + c.value * this.mult * this.comboX; this.combo(1); const n = Math.floor(this.coinAcc + 1e-6); this.coinAcc -= n; this.earn(n); this.bump('coinsPicked', c.value); if (this.level) { this.level.coins = (this.level.coins || 0) + c.value; this.level.coinValue = (this.level.coinValue || 0) + n; } this.audio.sfx('coin', 0.8, 1 + Math.min(12, this.chain % 24) * 0.03); this.world.fx.burst(c.x, c.y, c.z, '#ffe27a', 3, { v: 1.5, up: 1.5, s: 0.09 }); }
  eatCheese(c) { this.combo(4, 'Cheese'); this.audio.sfx('cheese'); this.bump('cheese'); this.needs('belly', 14); this.vibrate(20); this.world.fx.burst(c.x, c.y + 0.3, c.z, ['#ffc22e', '#fff1b0'], 14, { v: 3.5, up: 3.5 }); this.ui.updHud(); }
  hud() { this.ui.updHud(); } flash(k) { this.ui.flash(k); } shake(a) { if (this.save.settings.shake) this.shakeT = Math.min(1, Math.max(this.shakeT, a)); } vibrate(ms) { try { navigator.vibrate?.(ms); } catch { /* unsupported */ } } hint(t) { this.ui.toast(t); }
  // ---- combo, frenzy, slow motion ----
  get comboX() { return Math.min(5, 1 + Math.floor(this.chain / 8)) * (this.frenzy > 0 ? 2 : 1); }
  combo(n = 1, label) { if (this.mode !== 'level') return; this.chain += n; this.chainT = 4; this.best = Math.max(this.best || 0, this.chain); if (this.chain > (this.save.stats.combo || 0)) this.save.stats.combo = this.chain; if (this.frenzy <= 0) { this.fz = Math.min(100, this.fz + n * 2.2 * (label ? 1.8 : 1)); if (this.fz >= 100) this.goFrenzy(); } this.ui.combo(label, n); }
  breakCombo() { if (this.chain > 7) this.audio.sfx('nope'); this.chain = 0; this.chainT = 0; this.ui.combo(); }
  goFrenzy() { this.frenzy = 7; this.fz = 0; this.bump('frenzies'); this.slowT = 0.35; this.audio.sfx('grow'); this.audio.sfx('scream', 0.5); this.shake(0.5); this.vibrate(80); this.ui.pop('Rat frenzy!'); this.flash('gold'); }
  closeCall() { this.slowT = 0.55; this.audio.sfx('dash'); this.vibrate(20); this.bump('dodges'); this.combo(3, 'Close call'); this.ui.pop('Close call'); }
  hitStop(t) { this.stopT = t; }
  tickCombo(dt) { if (this.busy) return; if (this.frenzy > 0) this.frenzy = Math.max(0, this.frenzy - dt); if (this.chainT > 0) { this.chainT -= dt; if (this.chainT <= 0) { if (this.chain >= 16) { const n = this.earn(Math.round(this.chain / 4)); if (this.level) this.level.coinValue = (this.level.coinValue || 0) + n; this.ui.toast(`${this.chain} combo: ${n} bonus coins`); this.audio.sfx('buy'); } this.chain = 0; } } this.ui.comboTick(); }
  setPrompt(l, o) { const e = this.ui.promptEl; if (this.busy) l = null; const key = l ? l + this.input.touch : ''; if (key !== this.pk) { this.pk = key; e.hidden = !l; if (l) e.innerHTML = this.ui.key('chew') + `<span>${esc(l)}</span>`; for (const a of document.querySelectorAll('.act.chew')) a.classList.toggle('ready', !!l && !this.ui.tutEl); } this.po = l ? o : null; }
  sniff() { this.world.sniffT = 5; if (this.level) this.level.usedSniff = true; }

  // ---- scenes ----
  async swap(fn) { this.swapping = true; await this.ui.fade(true); this.ui.closeSheet(true); this.ui.tut(null); this.chain = this.chainT = this.fz = this.frenzy = this.slowT = this.rushV = this.fovK = 0; this.best = 0; this.setPrompt(null); this.paused = false; this.cine = false; this.scene3?.dispose?.(); this.level = this.hub = this.player = this.scene3 = null; this.input.reset(); this.ui.layer.replaceChildren(); this.ui.showHud(null); this.camera.up.set(0, 1, 0); document.body.classList.remove('inhub'); await fn(); this.frameView(); this.resize(); this.renderer.compile(this.world.scene, this.camera); this.swapping = false; this.last = 0; this.warm = 1.2; await this.ui.fade(false); }
  boot() { this.save.introSeen ? this.goTitle() : this.gate(); requestAnimationFrame((t) => this.loop(t)); const l = document.getElementById('load'); l.querySelector('i').style.width = '100%'; setTimeout(() => { l.style.opacity = 0; setTimeout(() => l.remove(), 500); }, 250); }
  gate() { this.goTitle(); }
  goTitle() { return this.swap(() => { this.mode = 'title'; this.scene3 = new TitleScene(this); this.world = this.scene3.world; this.ui.title(); }); }
  start() { if (!this.save.introSeen && !this.save.profile) return this.goIntro(true); if (!this.save.profile) return this.goCreator(); return this.goHub(); }
  goIntro(first) { return this.swap(() => { this.mode = 'intro'; this.scene3 = new Intro(this, () => { this.save.introSeen = true; this.persist(); this.save.profile ? this.goTitle() : this.goCreator(); }); this.world = this.scene3.world; }); }
  goCreator() { return this.swap(() => { this.mode = 'creator'; this.scene3 = new TitleScene(this, true); this.world = this.scene3.world; this.ui.creator(this.save.profile, (p) => { const first = !this.save.profile; this.save.profile = p; this.persist(); this.audio.sfx('win'); first ? this.play('kitchen') : this.goHub(); }); }); }
  creatorRat(l) { this.scene3?.setLook?.(l); }
  async goHub() { await this.swap(() => { this.mode = 'hub'; this.hub = this.scene3 = new Hub(this); this.world = this.hub.world; this.player = this.hub.player; this.ui.hubHud(); }); this.persist(); this.hub.enter?.(); }
  resume() { this.input.reset(); this.paused = false; if (this.mode === 'hub') this.ui.hubHud(); }
  pause() { if (this.busy || this.swapping || !['level', 'hub'].includes(this.mode)) return; this.paused = true; this.ui.pauseMenu(); }
  hubDo(d) { if (this.busy || this.swapping) return; const u = this.ui; if (d === 'chap') u.chapters(); if (d === 'run') this.rush(); if (d === 'shop') { u.shopTab = 'up'; u.shop(); } if (d === 'goals') u.goals(); if (d === 'style') this.goCreator(); if (d === 'work') { const n = this.mineCoins(); if (n > 0) { this.save.mineAt = Date.now(); this.earn(n); this.audio.sfx('buy'); this.persist(); u.hubHud(); u.toast(`The wheel earned ${n} coins while you were away.`); } else u.wheel(); } if (d === 'sleep') this.sleep(); }
  async sleep() {
    const s = this.save; this.cine = true; await this.ui.fade(true); this.audio.sfx('door'); this.needs('belly', -12); this.needs('teeth', 14); this.bump('sleeps'); s.age++; this.persist(); await new Promise((r) => setTimeout(r, 600)); await this.ui.fade(false); this.cine = false; const gift = 4 + ((Math.random() * 14) | 0); this.earn(gift); this.audio.sfx('coin'); this.ui.toast(`Good sleep. You found ${gift} coins in the nest.`); this.persist(); this.ui.hubHud();
  }
  async play(id) { const c = CHAPTERS.find((x) => x.id === id); await this.swap(() => { this.mode = 'level'; const L = new LEVELS[id](this); L.id = id; L.chapter = c; this.level = this.scene3 = L; this.world = L.world; this.player = L.player; this.save.needs.belly = Math.max(45, this.save.needs.belly); this.ui.showHud({ nerves: L.player?.useNerves }); }); if (this.level) { this.ui.pop(c.name); this.level.start?.(); } }
  // a real portrait of your rat, for the profile card
  portrait_(n = 144) { const k = n + JSON.stringify(this.save.profile.look); if (this.pk === k) return this.pimg; const R = this.renderer, S = new THREE.Scene(), rat = new Rat(this.save.profile.look, { fur: true, shadow: false, hi: true }), c = new THREE.PerspectiveCamera(14, 1, 0.1, 20); S.background = new THREE.Color('#2a221a'); S.environment = light(R, 'warm'); S.environmentIntensity = 0.7; const l = new THREE.DirectionalLight('#ffe2bd', 3); l.position.set(2, 3, 3); S.add(rat.root, l); for (let i = 0; i < 30; i++) rat.pose(1 / 30); rat.root.updateMatrixWorld(true); const h = rat.head.getWorldPosition(new THREE.Vector3()); c.position.set(h.x + 1.7, h.y + 0.5, h.z + 3.0); c.lookAt(h.x, h.y + 0.04, h.z + 0.12); const t = new THREE.WebGLRenderTarget(n, n, { colorSpace: THREE.SRGBColorSpace, samples: 4 }), tm = R.toneMapping, px = new Uint8Array(n * n * 4); R.toneMapping = THREE.ACESFilmicToneMapping; R.setRenderTarget(t); R.clear(); R.render(S, c); R.readRenderTargetPixels(t, 0, 0, n, n, px); R.setRenderTarget(null); R.toneMapping = tm; t.dispose(); const cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'), im = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const s = ((n - 1 - Math.floor(i / n)) * n + (i % n)) * 4; for (let q = 0; q < 3; q++) im.data[i * 4 + q] = px[s + q]; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); this.pk = k; return (this.pimg = cv.toDataURL('image/jpeg', 0.9)); }
  async rush() { await this.swap(() => { this.mode = 'level'; const L = new Rush(this); L.id = 'rush'; this.level = this.scene3 = L; this.world = L.world; this.player = L.player; this.ui.showHud({}); }); this.level?.start?.(); }
  async die(cause) {
    const L = this.level; this.bump('deaths'); if (L) L.deaths = (L.deaths || 0) + 1; this.audio.sfx('die'); this.persist(); await new Promise((r) => setTimeout(r, 700)); if (this.level !== L) return; this.ui.pop(`<div style="font-size:.5em;padding:0 5vw">${DEATHS[cause] || DEATHS.other}</div>`); await new Promise((r) => setTimeout(r, 1300)); if (this.level !== L) return; await this.ui.fade(true); if (this.level !== L) return; const p = this.player; p.dead = false; p.hp = p.maxHp; p.inv = 1.6; p.nerves = 10; p.faintT = 0; p.knock.set(0, 0, 0); p.tele(p.spawn, p.spawnYaw); L.onRespawn?.(cause); this.hud(); await this.ui.fade(false);
  }
  finish(extra = {}) {
    const L = this.level, s = this.save, c = L.chapter, got = extra.got || [true, false, false], prev = s.chapters[c.id], n = got.filter(Boolean).length; this.cine = true; this.audio.sfx('win'); const firstTime = !prev; const newStars = Math.max(0, n - (prev?.stars || 0)); s.stats.stars += newStars; s.chapters[c.id] = { stars: Math.max(n, prev?.stars || 0) }; if (firstTime) { s.unlocked = Math.max(s.unlocked, Math.min(7, c.n + 1)); s.age += 3; }
    const pay = Math.round((firstTime ? c.pay : c.pay * 0.4) * this.mult), sb = Math.round(newStars * 25 * this.mult); this.earn(pay + sb); this.needs('teeth', 6); this.persist(); const rows = [['Coins found', L.coinValue || 0], [firstTime ? 'Chapter pay' : 'Repeat pay', pay], ...(sb ? [['New stars', sb]] : []), ...(extra.rows || [])];
    setTimeout(() => { if (this.level === L) this.ui.results({ chapter: c, got, rows, total: (L.coinValue || 0) + pay + sb, next: extra.next || (() => this.goHub()) }); }, extra.delay ?? 900);
  }
  async reborn() { const s = this.save; s.ancestors.push({ name: s.profile.name, stats: { ...s.stats } }); s.gen++; s.age = 1; s.flags = { won: true }; s.events = []; s.owned.hatmoon = true; s.profile = { ...s.profile, look: { ...s.profile.look } }; s.needs = { belly: 80, teeth: 20 }; this.persist(); this.goCreator(); }
  async mergeCloud() { const c = await this.cloud.pull(); if (!c) { if (this.save.profile) await this.cloud.push(this.save); return; } const f = fresh(), o = c.save; const take = () => { this.save = { ...f, ...o, stats: { ...f.stats, ...o.stats }, settings: { ...this.save.settings }, needs: { ...f.needs, ...o.needs } }; store(this.save); }; if (!this.save.profile) return take(); const same = o.stats.coinsEarned === this.save.stats.coinsEarned; if (same) return; this.ui.closeSheet(true); const d = (s) => `${s.profile?.name || 'No rat yet'}, ${s.stats.stars} stars`; const k = await this.ui.choose('Which save?', 'This device and your account each have a rat. Pick the one to keep.', [`Online: ${d(o)}`, `This device: ${d(this.save)}`]); if (k === 0) take(); else if (k === 1) await this.cloud.push(this.save); }

  // ---- frame ----
  loop(t) {
    requestAnimationFrame((x) => this.loop(x)); if (this.swapping || !this.world) { return; } if (!this.last) this.last = t; const raw = (t - this.last) / 1000; this.last = t; this.step(Math.min(raw, 1 / 20)); this.draw(); this.adapt(raw);
  }
  draw() {
    if (!this.q.post) { this.renderer.setRenderTarget(null); this.renderer.render(this.world.scene, this.camera); return; } const p = this.player, L = this.world.look || {}; let f = p && !p.fixedCam ? this.camera.position.distanceTo(p.pos) : L.focus || 9; f = this.focusAt || f; this.fc = damp(this.fc || f, f, 6, 1 / 60);
    this.post.render(this.world.scene, this.camera, { ao: this.q.ao, dof: this.q.dof * (L.dof ?? 1), focus: this.fc, rush: this.rushV, slow: this.slowV || 0, exposure: L.exposure, time: this.world.time, tone: L.tone });
  }
  step(dt) {
    if (this.stopT > 0) { this.stopT -= dt; dt *= 0.12; } if (this.slowT > 0) this.slowT -= dt; this.slowV = damp(this.slowV || 0, this.slowT > 0 && !this.paused ? 1 : 0, 14, dt); this.rushV = damp(this.rushV, this.frenzy > 0 ? 1 : (this.player?.dashT || 0) > 0 ? 1.4 : this.world.rush || 0, 8, dt); const fk = this.frenzy > 0 ? 9 : (this.player?.dashT || 0) > 0 ? 7 : 0; this.fovK = damp(this.fovK, fk, 7, dt); if (this.mode === 'level' && Math.abs(this.camera.fov - this.fov0 - this.fovK) > 0.05) { this.camera.fov = this.fov0 + this.fovK; this.camera.updateProjectionMatrix(); } if (this.level) this.tickCombo(dt); dt *= 1 - this.slowV * 0.68;
    this.input.poll(); if (this.input.hit('pause')) { if (this.ui.cur && this.paused) this.ui.closeSheet(); else this.pause(); }
    if (!this.paused) { const sub = dt > 1 / 40 ? 2 : 1; for (let i = 0; i < sub; i++) { const d = dt / sub; this.player?.update(d); this.scene3?.update?.(d); this.world.update(d); this.input.pressed = {}; this.input.lookX = this.input.lookY = this.input.zoom = 0; } }
    const s = this.save; if (this.level && !this.busy) { this.needs('belly', -dt * 0.42); this.needs('teeth', dt * 0.35); if ((this.hudT = (this.hudT || 0) + dt) > 0.2) { this.hudT = 0; this.ui.updHud(); } }
    if (this.shakeT > 0) { this.shakeT = Math.max(0, this.shakeT - dt * 1.6); const a = this.shakeT ** 2 * 0.5 * (this.player?.scaleV || 1) ** 0.7; this.camera.position.x += (Math.random() - 0.5) * a; this.camera.position.y += (Math.random() - 0.5) * a; }
    this.camera.updateMatrixWorld(); const u = this.ui; u.tick(dt); const p = this.player; if (p) { if (this.po) u.place(u.promptEl, _v.set(this.po.x, this.po.y + 0.9 * p.scaleV, this.po.z), 0); u.fx.children[1].style.opacity = p.useNerves ? Math.max(0, (p.nerves - 45) / 55).toFixed(2) : 0; u.fx.children[0].classList.toggle('on', p.sniffT > 0 && !!this.level); if (this.input.touch && !u.dashSeen && (p.dashCd > 0) !== this.dcd) { this.dcd = p.dashCd > 0; for (const a of document.querySelectorAll('.act.dash')) a.style.opacity = this.dcd ? 0.45 : ''; } } else u.fx.children[1].style.opacity = 0;
  }
  // Keep it smooth: drop resolution first, then shadows, if a device struggles.
  adapt(raw) { if (this.save.settings.quality !== 'auto' || raw > 0.4) return; if ((this.warm = (this.warm || 0) - raw) > 0) return; this.acc += raw; this.frames++; if (this.acc < 2) return; const fps = this.frames / this.acc; this.acc = 0; this.frames = 0; this.fps = fps; if (fps < 42) { this.slow++; if (this.slow >= 2) { this.slow = 0; if (this.scaleRes > 0.62) { this.scaleRes -= 0.14; this.resize(); } else if (this.auto !== 'low') { this.auto = this.auto === 'high' ? 'mid' : 'low'; const fur = this.q.fur; this.q = { ...Q[this.auto], fur }; if (this.auto === 'low') this.q = { ...Q.mid, ao: false, dof: 0, samples: 0, dpr: 1, shadow: 0, fur }; this.scaleRes = 0.8; if (!this.q.shadow && this.world.sun) this.world.sun.castShadow = false; this.resize(); } } } else this.slow = 0; }
}

async function main() {
  const bar = document.querySelector('#load i'); bar.style.width = '30%';
  await Promise.race([Promise.all([document.fonts.load('20px Anton'), document.fonts.load('700 20px Barlow'), document.fonts.load('500 20px Barlow')]), new Promise((r) => setTimeout(r, 2500))]); bar.style.width = '45%';
  const m = navigator.deviceMemory || 4; await loadArt((k) => (bar.style.width = k * 100 + '%'), m <= 2); const g = new Game(); if (/[?&]debug/.test(location.search)) window.__g = g; g.boot();
  if (!__SINGLE__ && 'serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => { /* offline play unavailable */ });
}
main().catch((e) => { console.error(e); const l = document.getElementById('load'); if (l) l.innerHTML = /webgl/i.test(e.message) ? 'This browser has 3D graphics switched off.<br>Try another browser or turn on WebGL.' : 'The rat tripped. Please reload.'; });
