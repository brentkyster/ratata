import './ui/style.css';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Audio } from './core/audio.js';
import { Input } from './core/input.js';
import { Cloud } from './core/cloud.js';
import { load, store, fresh } from './core/save.js';
import { UI, esc } from './ui/ui.js';
import { THOUGHTS, lisp, DEATHS, EVENTS } from './data/writing.js';
import { CHAPTERS } from './data/shop.js';
import { shaderFlags, resetUber, pick, damp } from './world/kit.js';
import { Hub } from './levels/hub.js';
import { TitleScene, Intro } from './levels/intro.js';
import { LEVELS } from './levels/index.js';

const Q = { low: { dpr: 1, shadow: 0, fur: false, bump: false }, mid: { dpr: 1.5, shadow: 1024, fur: true, bump: true }, high: { dpr: 2, shadow: 2048, fur: true, bump: true } };
const _v = new THREE.Vector3();

class Game {
  constructor() {
    this.save = load(); this.canvas = document.getElementById('game'); this.audio = new Audio(); this.audio.vol = { music: this.save.settings.music, sfx: this.save.settings.sfx }; this.cloud = new Cloud();
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: devicePixelRatio < 2.5, powerPreference: 'high-performance' }); this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 0.95; this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.08, 320); const pm = new THREE.PMREMGenerator(this.renderer); this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    this.talking = 0; this.paused = false; this.shakeT = 0; this.mode = 'boot'; this.auto = this.guess(); this.applyQuality(); this.input = new Input(this.canvas); this.input.sens = this.save.settings.look; this.ui = new UI(this); this.input.onmode = () => { this.resize(); if (this.ui.hud) this.ui.controls(true); };
    addEventListener('resize', () => this.resize()); this.resize(); addEventListener('pointerdown', () => this.audio.unlock(), true); addEventListener('keydown', () => this.audio.unlock(), true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.persist(); if (this.level && !this.busy && this.mode === 'level') this.pause(); } }); this.last = 0; this.slow = 0; this.frames = 0; this.acc = 0;
  }
  guess() { const m = navigator.deviceMemory || 4, c = navigator.hardwareConcurrency || 4, t = matchMedia('(pointer: coarse)').matches; if (m <= 2 || c <= 3) return 'low'; return t || m < 8 ? 'mid' : 'high'; }
  applyQuality() { const s = this.save.settings.quality, k = s === 'auto' ? this.auto : s; this.qk = k; this.q = { ...Q[k] }; this.scaleRes = 1; if (shaderFlags.bump !== this.q.bump) { shaderFlags.bump = this.q.bump; if (this.mode === 'boot') resetUber(); } this.resize(); }
  resize() { const w = innerWidth, h = innerHeight; if (!this.renderer) return; this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.q.dpr) * (this.scaleRes || 1)); this.renderer.setSize(w, h, false); this.portrait = h > w; this.camera.aspect = w / h; this.camera.fov = this.portrait ? 72 : 58; this.frameView(); this.camera.updateProjectionMatrix(); }
  frameView() { const w = innerWidth, h = innerHeight; if (this.mode === 'creator') { if (this.portrait) this.camera.setViewOffset(w, h, 0, h * 0.27, w, h); else this.camera.setViewOffset(w, h, Math.min(480, w * 0.46) / 2, 0, w, h); } else this.camera.clearViewOffset(); }
  get busy() { return this.talking > 0 || this.paused || this.cine || !!this.ui?.cur; }

  // ---- bookkeeping ----
  persist() { store(this.save); this.cloud.queue(this.save); }
  today() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
  bump(k, n = 1) { this.save.stats[k] = (this.save.stats[k] || 0) + n; }
  earn(n) { n = Math.round(n); this.save.coins += n; this.save.stats.coinsEarned += n; this.ui.updHud(); return n; }
  spend(n) { this.save.coins = Math.max(0, this.save.coins - n); this.audio.sfx('buy'); this.ui.updHud(); }
  get mult() { const s = this.save; return (1 + 0.15 * (s.up.hustle || 0)) * (s.profile?.trait === 'greedy' ? 1.1 : 1) * (1 + 0.25 * (s.gen - 1)); }
  mineCoins() { const l = this.save.up.mine || 0; if (!l || !this.save.mineAt) return 0; const h = Math.min(12, (Date.now() - this.save.mineAt) / 36e5); return Math.floor(h * l * 9 + 0.001); }
  needs(k, d) { const n = this.save.needs; n[k] = Math.max(0, Math.min(100, n[k] + d)); }
  pickCoin(c) { this.coinAcc = (this.coinAcc || 0) + c.value * this.mult; const n = Math.floor(this.coinAcc + 1e-6); this.coinAcc -= n; this.earn(n); this.bump('coinsPicked', c.value); if (this.level) { this.level.coins = (this.level.coins || 0) + c.value; this.level.coinValue = (this.level.coinValue || 0) + n; } this.audio.sfx('coin', 0.8); this.world.fx.burst(c.x, c.y, c.z, '#ffe27a', 3, { v: 1.5, up: 1.5, s: 0.09 }); if (Math.random() < 0.02) this.think('coin'); }
  eatCheese(c) { this.audio.sfx('cheese'); this.bump('cheese'); this.needs('belly', 14); this.vibrate(20); this.world.fx.burst(c.x, c.y + 0.3, c.z, ['#ffc22e', '#fff1b0'], 14, { v: 3.5, up: 3.5 }); if (Math.random() < 0.5) this.think('cheese'); this.ui.updHud(); }
  hud() { this.ui.updHud(); } flash(k) { this.ui.flash(k); } shake(a) { if (this.save.settings.shake) this.shakeT = Math.min(1, Math.max(this.shakeT, a)); } vibrate(ms) { try { navigator.vibrate?.(ms); } catch { /* unsupported */ } } hint(t) { this.ui.toast(t); }
  think(cat, force) { const now = performance.now(); if (this.busy && !force) return; if (!force && now - (this.lastThink || 0) < 5500) return; const L = THOUGHTS[cat]; if (!L) return; let t; do t = pick(L); while (t === this.lastT && L.length > 1); this.lastT = t; this.lastThink = now; if (this.save.needs.teeth > 85) t = lisp(t); this.ui.think(t); this.audio.sfx('squeak', 0.5); }
  setPrompt(l, o) { const e = this.ui.promptEl; if (this.busy) l = null; const key = l ? l + this.input.touch : ''; if (key !== this.pk) { this.pk = key; e.hidden = !l; if (l) e.innerHTML = this.ui.key('chew') + `<span>${esc(l)}</span>`; for (const a of document.querySelectorAll('.act.chew')) a.classList.toggle('ready', !!l && !this.ui.tutEl); } this.po = l ? o : null; }
  sniff() { this.world.sniffT = 5; if (this.level) this.level.usedSniff = true; }
  onSpeak(who) { const b = this.level?.brian || this.hub?.brian; if (b && /Brian|cheese/i.test(who)) b.talk = 0.16; }
  say(who, text, choices, color, pitch) { return this.ui.talk(who, text, choices, color, pitch); }
  async brianSays(...lines) { for (const l of lines) await this.say('Brian', l, null, '#e79a0b', 1.5); }

  // ---- scenes ----
  async swap(fn) { this.swapping = true; await this.ui.fade(true); this.ui.closeSheet(true); this.ui.cancelTalk?.(); this.ui.tut(null); this.ui.think(''); this.ui.thinkEl.classList.remove('on'); this.setPrompt(null); this.paused = false; this.cine = false; this.scene3?.dispose?.(); this.level = this.hub = this.player = this.scene3 = null; this.input.reset(); this.ui.layer.replaceChildren(); this.ui.showHud(null); this.camera.up.set(0, 1, 0); this.audio.intensity = 0; document.body.classList.remove('inhub'); await fn(); this.frameView(); this.resize(); this.renderer.compile(this.world.scene, this.camera); this.swapping = false; this.last = 0; this.warm = 1.2; await this.ui.fade(false); }
  boot() { this.save.introSeen ? this.goTitle() : this.gate(); requestAnimationFrame((t) => this.loop(t)); const l = document.getElementById('load'); l.querySelector('i').style.width = '100%'; setTimeout(() => { l.style.opacity = 0; setTimeout(() => l.remove(), 500); }, 250); }
  gate() { this.goTitle(); }
  goTitle() { return this.swap(() => { this.mode = 'title'; this.scene3 = new TitleScene(this); this.world = this.scene3.world; this.ui.title(); this.audio.play('title'); }); }
  start() { if (!this.save.introSeen && !this.save.profile) return this.goIntro(true); if (!this.save.profile) return this.goCreator(); return this.goHub(); }
  goIntro(first) { return this.swap(() => { this.mode = 'intro'; this.audio.stop(0.2); this.scene3 = new Intro(this, () => { this.save.introSeen = true; this.persist(); this.save.profile ? this.goTitle() : this.goCreator(); }); this.world = this.scene3.world; }); }
  goCreator() { return this.swap(() => { this.mode = 'creator'; this.scene3 = new TitleScene(this, true); this.world = this.scene3.world; this.audio.play('nest'); this.ui.creator(this.save.profile, (p) => { const first = !this.save.profile; this.save.profile = p; this.persist(); this.audio.sfx('win'); first ? this.play('kitchen') : this.goHub(); }); }); }
  creatorRat(l) { this.scene3?.setLook?.(l); }
  async goHub() { await this.swap(() => { this.mode = 'hub'; this.hub = this.scene3 = new Hub(this); this.world = this.hub.world; this.player = this.hub.player; this.ui.hubHud(); this.audio.play('nest'); }); this.persist(); this.hub.enter?.(); }
  resume() { this.input.reset(); this.paused = false; if (this.mode === 'hub') this.ui.hubHud(); }
  pause() { if (this.busy || this.swapping || !['level', 'hub'].includes(this.mode)) return; this.paused = true; this.ui.pauseMenu(); }
  hubDo(d) { if (this.busy || this.swapping) return; const u = this.ui; if (d === 'chap') u.chapters(); if (d === 'shop') { u.shopTab = 'up'; u.shop(); } if (d === 'goals') u.goals(); if (d === 'style') this.goCreator(); if (d === 'work') { const n = this.mineCoins(); if (n > 0) { this.save.mineAt = Date.now(); this.earn(n); this.audio.sfx('buy'); this.persist(); u.hubHud(); u.toast(`Cousin Clem hands you ${n} coins and a button.`); } else u.wheel(); } if (d === 'sleep') this.sleep(); }
  async sleep() {
    const s = this.save; this.cine = true; await this.ui.fade(true); this.audio.sfx('door'); this.needs('belly', -12); this.needs('teeth', 14); this.bump('sleeps'); s.age++; this.persist(); await new Promise((r) => setTimeout(r, 600)); await this.ui.fade(false); this.cine = false; await this.event(); this.persist(); this.ui.hubHud();
  }
  async event() {
    const s = this.save, L = EVENTS.filter((e) => !s.events.includes(e.id) && (!e.need || s.flags[e.need]) && (e.id !== 'time' || s.unlocked > 4) && (e.id !== 'old' || s.unlocked > 5) && (e.id !== 'exam' || s.unlocked > 3)); if (!L.length) { s.events = s.events.slice(-3); await this.say('Morning', 'Nothing happened. It was perfect.', null, '#7a4fc0'); return; }
    const e = pick(L); s.events.push(e.id); const k = await this.say(e.who, e.text, [e.a[0], e.b[0]], '#7a4fc0', 0.8); if (k < 0) return; const [, fx, out, alt] = k ? e.b : e.a; let msg = out; if (fx.gamble) { const [c, w, p] = fx.gamble; if (s.coins < c) { msg = 'You do not have that much. He says he admires your honesty.'; } else if (Math.random() < p) this.earn(w - c); else { this.spend(c); msg = alt; } }
    if (fx.coins > 0) { this.earn(fx.coins); this.audio.sfx('buy'); } if (fx.coins < 0) this.spend(Math.min(s.coins, -fx.coins)); for (const n of ['belly', 'teeth']) if (fx[n]) this.needs(n, fx[n]); if (fx.flag) s.flags[fx.flag] = true; if (fx.stat) this.bump(fx.stat); await this.say(e.who, msg, null, '#7a4fc0', 0.8); this.hub?.refresh?.();
  }
  async play(id) { const c = CHAPTERS.find((x) => x.id === id); await this.swap(() => { this.mode = 'level'; const L = new LEVELS[id](this); L.id = id; L.chapter = c; this.level = this.scene3 = L; this.world = L.world; this.player = L.player; this.save.needs.belly = Math.max(45, this.save.needs.belly); this.ui.showHud({ nerves: L.player?.useNerves }); this.audio.play(L.track || id); }); if (this.level) { this.ui.pop(c.name); this.level.start?.(); } }
  async die(cause) {
    const L = this.level; this.bump('deaths'); if (L) L.deaths = (L.deaths || 0) + 1; this.audio.sfx('die'); this.persist(); await new Promise((r) => setTimeout(r, 700)); if (this.level !== L) return; this.ui.pop(`<div style="font-size:.5em;padding:0 5vw">${DEATHS[cause] || DEATHS.other}</div>`); await new Promise((r) => setTimeout(r, 1300)); if (this.level !== L) return; await this.ui.fade(true); if (this.level !== L) return; const p = this.player; p.dead = false; p.hp = p.maxHp; p.inv = 1.6; p.nerves = 10; p.faintT = 0; p.knock.set(0, 0, 0); p.tele(p.spawn, p.spawnYaw); L.onRespawn?.(cause); this.hud(); await this.ui.fade(false);
  }
  finish(extra = {}) {
    const L = this.level, s = this.save, c = L.chapter, got = extra.got || [true, false, false], prev = s.chapters[c.id], n = got.filter(Boolean).length; this.cine = true; this.audio.sfx('win'); this.audio.stop(0.5); const firstTime = !prev; const newStars = Math.max(0, n - (prev?.stars || 0)); s.stats.stars += newStars; s.chapters[c.id] = { stars: Math.max(n, prev?.stars || 0) }; if (firstTime) { s.unlocked = Math.max(s.unlocked, Math.min(7, c.n + 1)); s.age += 3; }
    const pay = Math.round((firstTime ? c.pay : c.pay * 0.4) * this.mult), sb = Math.round(newStars * 25 * this.mult); this.earn(pay + sb); this.needs('teeth', 6); this.persist(); const rows = [['Coins found', L.coinValue || 0], [firstTime ? 'Chapter pay' : 'Repeat pay', pay], ...(sb ? [['New stars', sb]] : []), ...(extra.rows || [])];
    setTimeout(() => { if (this.level === L) this.ui.results({ chapter: c, got, rows, total: (L.coinValue || 0) + pay + sb, next: extra.next || (() => this.goHub()) }); }, extra.delay ?? 900);
  }
  async reborn() { const s = this.save; s.ancestors.push({ name: s.profile.name, stats: { ...s.stats } }); s.gen++; s.age = 1; s.flags = { won: true }; s.events = []; s.owned.hatmoon = true; s.profile = { ...s.profile, look: { ...s.profile.look } }; s.needs = { belly: 80, teeth: 20 }; this.persist(); this.goCreator(); }
  async mergeCloud() { const c = await this.cloud.pull(); if (!c) { if (this.save.profile) await this.cloud.push(this.save); return; } const f = fresh(), o = c.save; const take = () => { this.save = { ...f, ...o, stats: { ...f.stats, ...o.stats }, settings: { ...this.save.settings }, needs: { ...f.needs, ...o.needs } }; store(this.save); }; if (!this.save.profile) return take(); const same = o.stats.coinsEarned === this.save.stats.coinsEarned; if (same) return; this.ui.closeSheet(true); const d = (s) => `${s.profile?.name || 'No rat yet'}, ${s.stats.stars} stars`; const k = await this.say('Two rats', 'There is a rat on this device and a different one online. Which one do you want to keep?', [`Online: ${d(o)}`, `This device: ${d(this.save)}`], '#12b3a2'); if (k === 0) take(); else if (k === 1) await this.cloud.push(this.save); }

  // ---- frame ----
  loop(t) {
    requestAnimationFrame((x) => this.loop(x)); if (this.swapping || !this.world) { return; } if (!this.last) this.last = t; const raw = (t - this.last) / 1000; this.last = t; this.step(Math.min(raw, 1 / 20)); this.renderer.render(this.world.scene, this.camera); this.adapt(raw);
  }
  step(dt) {
    this.input.poll(); if (this.input.hit('pause')) { if (this.ui.cur && this.paused) this.ui.closeSheet(); else this.pause(); }
    if (!this.paused) { const sub = dt > 1 / 40 ? 2 : 1; for (let i = 0; i < sub; i++) { const d = dt / sub; this.player?.update(d); this.scene3?.update?.(d); this.world.update(d); this.input.pressed = {}; this.input.lookX = this.input.lookY = this.input.zoom = 0; } }
    const s = this.save; if (this.level && !this.busy) { this.needs('belly', -dt * 0.42); this.needs('teeth', dt * 0.35); this.idleT = (this.idleT || 9) - dt; if (this.idleT <= 0) { this.idleT = 9 + Math.random() * 9; this.think(s.needs.belly < 20 ? 'hungry' : s.needs.teeth > 80 ? 'teeth' : Math.random() < 0.6 ? this.level.mood || 'idle' : 'idle'); } if ((this.hudT = (this.hudT || 0) + dt) > 0.2) { this.hudT = 0; this.ui.updHud(); } } else if (this.mode === 'hub' && !this.busy) { this.idleT = (this.idleT || 5) - dt; if (this.idleT <= 0) { this.idleT = 11; this.think(Math.random() < 0.5 ? 'home' : 'idle'); } }
    if (this.shakeT > 0) { this.shakeT = Math.max(0, this.shakeT - dt * 1.6); const a = this.shakeT ** 2 * 0.5 * (this.player?.scaleV || 1) ** 0.7; this.camera.position.x += (Math.random() - 0.5) * a; this.camera.position.y += (Math.random() - 0.5) * a; }
    this.camera.updateMatrixWorld(); const u = this.ui; u.tick(dt); const p = this.player; if (p) { const h = (p.rat.stand > 0.4 ? 1.35 : 0.95) * p.scaleV; if (u.thinkT > 0) u.place(u.thinkEl, _v.set(p.pos.x, p.pos.y + h, p.pos.z), 30); if (this.po) u.place(u.promptEl, _v.set(this.po.x, this.po.y + 0.9 * p.scaleV, this.po.z), 0); u.fx.children[1].style.opacity = p.useNerves ? Math.max(0, (p.nerves - 45) / 55).toFixed(2) : 0; u.fx.children[0].classList.toggle('on', p.sniffT > 0 && !!this.level); if (this.input.touch && !u.dashSeen && (p.dashCd > 0) !== this.dcd) { this.dcd = p.dashCd > 0; for (const a of document.querySelectorAll('.act.dash')) a.style.opacity = this.dcd ? 0.45 : ''; } } else u.fx.children[1].style.opacity = 0;
  }
  // Keep it smooth: drop resolution first, then shadows, if a device struggles.
  adapt(raw) { if (this.save.settings.quality !== 'auto' || raw > 0.4) return; if ((this.warm = (this.warm || 0) - raw) > 0) return; this.acc += raw; this.frames++; if (this.acc < 2) return; const fps = this.frames / this.acc; this.acc = 0; this.frames = 0; this.fps = fps; if (fps < 42) { this.slow++; if (this.slow >= 2) { this.slow = 0; if (this.scaleRes > 0.62) { this.scaleRes -= 0.14; this.resize(); } else if (this.auto !== 'low') { this.auto = this.auto === 'high' ? 'mid' : 'low'; this.q = { ...Q[this.auto] }; this.scaleRes = 0.8; if (!this.q.shadow && this.world.sun) this.world.sun.castShadow = false; this.resize(); } } } else this.slow = 0; }
}

async function main() {
  const bar = document.querySelector('#load i'); bar.style.width = '30%';
  await Promise.race([Promise.all([document.fonts.load('20px Chango'), document.fonts.load('700 20px Grandstander')]), new Promise((r) => setTimeout(r, 2500))]); bar.style.width = '70%';
  const g = new Game(); if (/[?&]debug/.test(location.search)) window.__g = g; g.boot();
  if (!__SINGLE__ && 'serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => { /* offline play unavailable */ });
}
main().catch((e) => { console.error(e); const l = document.getElementById('load'); if (l) l.innerHTML = /webgl/i.test(e.message) ? 'This browser has 3D graphics switched off.<br>Try another browser or turn on WebGL.' : 'The rat tripped. Please reload.'; });
