// Everything you hear is synthesised here: no audio files, so nothing to download or license.
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10],
  harm: [0, 2, 3, 5, 7, 8, 11], lydian: [0, 2, 4, 6, 7, 9, 11], blues: [0, 3, 5, 6, 7, 10, 11],
};

// Melodies are scale degrees per eighth note; "." rests, "-" holds. Drums are 16 steps per bar.
const TRACKS = {
  title: { bpm: 126, root: 57, scale: 'harm', swing: 0.16, chords: [0, 0, 3, 4, 0, 5, 3, 4], bass: 'tuba', lead: 'kazoo', comp: 'pluck', compPat: '..x...x...x...x.', bassPat: 'x.......y.......',
    mel: '4 . 4 5 4 . 2 . | 0 . 2 . 4 - - . | 3 . 3 4 3 . 1 . | 6b . 1 . 4 - - . | 7 . 7 8 7 . 4 . | 5 . 4 . 2 - - . | 3 2 1 0 1 . 3 . | 4 . 4 4 4 - . .', k: 'x.......x.......', s: '....x.......x..x', h: '..x...x...x...x.' },
  nest: { bpm: 92, root: 60, scale: 'major', swing: 0.1, chords: [0, 5, 3, 4, 0, 2, 3, 4], bass: 'soft', lead: 'marimba', comp: 'pluck', compPat: 'x...x...x...x...', bassPat: 'x.......y.......',
    mel: '4 . 2 . 4 5 4 . | 2 . 0 . 2 - - . | 5 . 4 . 3 2 3 . | 1 . 2 . 4 - - . | 7 . 4 . 5 4 2 . | 4 . 6 . 4 - - . | 3 4 5 . 7 . 5 . | 4 - - . 1 - . .', h: '....x.......x...' },
  kitchen: { bpm: 112, root: 57, scale: 'dorian', swing: 0.2, chords: [0, 0, 3, 0, 0, 5, 4, 0], bass: 'pluck', lead: 'pizz', comp: null, bassPat: 'x...y...x...y.y.',
    mel: '0 . 2 . 4 . . . | 0 . 2 . 3 2 . . | 3 . 5 . 7 . . . | 4 3 2 . 0 . . . | 7 . 6 . 4 . . . | 5 . 4 . 2 . . . | 1 2 3 4 5 . 4 . | 0 . . 0 0 . . .', h: '....x.......x.x.', k: 'x...............', hot: { k: 'x...x...x...x...', s: '....x.......x...' } },
  living: { bpm: 100, root: 53, scale: 'blues', swing: 0.28, chords: [0, 0, 2, 0, 4, 2, 0, 4], bass: 'soft', lead: 'clar', comp: 'pluck', compPat: '......x.......x.', bassPat: 'x...y...z...y...',
    mel: '. . 4 3 1 . 0 . | . . . 0 1 . . . | . . 4 5 6 - 4 . | 3 . 1 . 0 - . . | 7 . 6 . 4 . 3 . | 1 . 3 . 1 - . . | . 0 1 3 4 . 5 . | 6 - . 4 0 - . .', h: 'x...x.x.x...x.x.', s: '....x.......x...', hot: { k: 'x..x..x.x..x..x.' } },
  race: { bpm: 168, root: 60, scale: 'major', chords: [0, 3, 4, 0, 5, 3, 4, 4], bass: 'tuba', lead: 'brass', comp: 'organ', compPat: '..x...x...x...x.', bassPat: 'x...y...x...y...',
    mel: '4 4 . 4 5 . 4 . | 3 3 . 3 5 . 3 . | 4 . 6 . 8 . 6 . | 7 - - . 4 . . . | 9 9 . 9 7 . 5 . | 5 . 7 . 5 . 3 . | 4 5 6 . 8 . 6 . | 4 . 4 . 4 - . .', k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...xx' },
  sewer: { bpm: 152, root: 52, scale: 'harm', chords: [0, 0, 1, 0, 3, 0, 1, 4], bass: 'pluck', lead: 'twang', comp: 'twang', compPat: 'x.xxx.xxx.xxx.xx', bassPat: 'x.x.y.x.x.x.y.y.',
    mel: '0 . 1 2 . 1 0 . | 4 - - . 3 . 2 . | 1 . 2 3 . 2 1 . | 0 - - - . . . . | 7 . 6 7 . 5 4 . | 4 . 5 4 . 2 0 . | 1 2 3 5 4 . 3 . | 4 - - - . . . .', k: 'x...x..xx...x...', s: '....x..x....x...', h: 'x.x.x.x.x.x.x.x.' },
  lab: { bpm: 118, root: 54, scale: 'minor', chords: [0, 0, 5, 5, 3, 3, 4, 4], bass: 'synth', lead: 'glass', comp: 'arp', compPat: 'xxxxxxxxxxxxxxxx', bassPat: 'x..x..x.x..x..x.',
    mel: '4 - - . 2 . . . | 0 - - - . . . . | 5 - - . 4 . . . | 2 - - - . . . . | 3 - - . 5 . 7 . | 5 - - - . . . . | 4 - 3 . 1 . 4 . | 4 - - - . . . .', k: 'x.......x.......', h: '..x...x...x...x.', hot: { k: 'x...x...x...x...', s: '....x.......x...' } },
  ratzilla: { bpm: 140, root: 48, scale: 'harm', chords: [0, 0, 1, 1, 0, 5, 3, 4], bass: 'synth', lead: 'brass', comp: 'strings', compPat: 'x...............', bassPat: 'x.x.x.x.x.x.y.y.',
    mel: '0 - - 0 1 - 0 . | 4 - - - . . . . | 1 - - 1 2 - 1 . | 5 - 4 . 3 . . . | 7 - - 7 8 - 7 . | 5 - 4 . 2 - . . | 3 . 4 . 5 . 6 . | 7 - - - 4 - . .', k: 'x..x..x.x..x..x.', s: '....x.......x..x', h: 'x.x.x.x.x.x.x.x.' },
  moon: { bpm: 74, root: 60, scale: 'lydian', chords: [0, 1, 0, 1, 5, 4, 3, 1], bass: 'soft', lead: 'theremin', comp: 'glass', compPat: 'x..x..x...x..x..', bassPat: 'x...............',
    mel: '4 - - - 7 - 6 - | 5 - - - . . . . | 4 - - 3 2 - 4 - | 1 - - - . . . . | 7 - - - 9 - 8 - | 6 - - - . . . . | 5 - 4 - 3 - 2 - | 1 - - - - - . .' },
  boss: { bpm: 156, root: 50, scale: 'harm', chords: [0, 0, 5, 4, 0, 3, 1, 4], bass: 'synth', lead: 'kazoo', comp: 'organ', compPat: 'x.x...x.x.x...x.', bassPat: 'x.xxy.x.x.xxy.y.',
    mel: '7 . 4 . 7 8 7 . | 4 . 2 . 0 - - . | 5 . 7 . 9 8 7 . | 6 - - . 4 . . . | 7 . 7 7 9 . 7 . | 5 . 5 5 7 . 5 . | 1 . 3 . 5 . 8 . | 6 - - 6 8 - . .', k: 'x...x...x...x.x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx' },
  elegy: { bpm: 70, root: 57, scale: 'major', chords: [0, 4, 5, 3, 0, 4, 3, 0], bass: 'soft', lead: 'clar', comp: 'strings', compPat: 'x...............', bassPat: 'x...............',
    mel: '2 - - 3 4 - - . | 4 - 3 - 1 - - . | 0 - - 1 2 - 4 - | 3 - - - - . . . | 4 - - 5 7 - - . | 6 - 5 - 4 - - . | 3 - 2 - 1 - 2 - | 0 - - - - - . .' },
};

export class Audio {
  constructor() { this.ctx = null; this.vol = { music: 0.7, sfx: 0.9 }; this.intensity = 0; this.cur = null; }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(c.destination);
    this.mBus = c.createGain(); this.sBus = c.createGain(); this.mBus.connect(comp); this.sBus.connect(comp);
    // small room reverb, shared
    const len = c.sampleRate * 1.1, ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
    const rv = c.createConvolver(); rv.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.22;
    this.mBus.connect(rv); rv.connect(rg); rg.connect(comp);
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = n.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noiseBuf = n;
    this.setVol('music', this.vol.music); this.setVol('sfx', this.vol.sfx);
    setInterval(() => this.tick(), 40);
    document.addEventListener('visibilitychange', () => (document.hidden ? c.suspend() : c.resume()).catch(() => {}));
    if (this.want) { const w = this.want; this.want = null; this.play(w); }
  }
  setVol(k, v) { this.vol[k] = v; const b = k === 'music' ? this.mBus : this.sBus; if (b) b.gain.setTargetAtTime(v * (k === 'music' ? 0.5 : 0.8), this.ctx.currentTime, 0.05); }

  // ---- instruments ----
  tone(dest, t, f, dur, g, type = 'sine', { a = 0.005, slide, cut, cutEnd, q = 1, vib, det } = {}) {
    const c = this.ctx, o = c.createOscillator(), e = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    if (det) o.detune.value = det;
    e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    let n = o;
    if (cut) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = q; fl.frequency.setValueAtTime(cut, t); if (cutEnd) fl.frequency.exponentialRampToValueAtTime(cutEnd, t + dur); o.connect(fl); n = fl; }
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vib[0]; lg.gain.value = f * vib[1]; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
    n.connect(e); e.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dest, t, dur, g, { type = 'highpass', f = 6000, f2, q = 1, a = 0.002 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), e = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    s.connect(fl); fl.connect(e); e.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  inst(name, d, t, m, len, g) {
    const f = mtof(m);
    switch (name) {
      case 'tuba': this.tone(d, t, f, 0.32, g * 1.3, 'sawtooth', { cut: 420, cutEnd: 120, a: 0.02 }); break;
      case 'soft': this.tone(d, t, f, Math.max(0.5, len), g * 1.5, 'triangle', { a: 0.01 }); break;
      case 'synth': this.tone(d, t, f, 0.22, g, 'sawtooth', { cut: 900, cutEnd: 140, q: 6 }); break;
      case 'pluck': this.tone(d, t, f, 0.28, g * 1.1, 'triangle'); this.tone(d, t, f * 2, 0.1, g * 0.35, 'square', { cut: 2500 }); break;
      case 'pizz': this.tone(d, t, f, 0.22, g * 1.2, 'triangle'); this.noise(d, t, 0.03, g * 0.4, { f: 2500 }); break;
      case 'marimba': this.tone(d, t, f, 0.5, g * 1.4); this.tone(d, t, f * 4, 0.12, g * 0.4); break;
      case 'glass': this.tone(d, t, f * 2, 0.9, g * 0.7); this.tone(d, t, f * 5.02, 0.35, g * 0.18); break;
      case 'clar': this.tone(d, t, f, len + 0.12, g * 0.75, 'square', { a: 0.03, cut: 1100, vib: [5, 0.006] }); break;
      case 'brass': this.tone(d, t, f, len + 0.1, g * 0.8, 'sawtooth', { a: 0.02, cut: 2600, cutEnd: 700, q: 2 }); this.tone(d, t, f, len + 0.1, g * 0.5, 'sawtooth', { a: 0.02, det: 9, cut: 1800 }); break;
      case 'kazoo': this.tone(d, t, f, len + 0.08, g * 0.62, 'sawtooth', { a: 0.02, cut: 3400, q: 5, vib: [6.5, 0.012] }); this.tone(d, t, f * 1.006, len + 0.08, g * 0.3, 'square', { a: 0.03, cut: 1500 }); break;
      case 'theremin': this.tone(d, t, f, len + 0.4, g * 0.9, 'sine', { a: 0.09, vib: [5.5, 0.014] }); break;
      case 'twang': this.tone(d, t, f, 0.34, g * 0.8, 'sawtooth', { cut: 3000, cutEnd: 500, q: 3 }); break;
      case 'organ': this.tone(d, t, f, 0.14, g * 0.7, 'square', { cut: 1600 }); break;
      case 'arp': this.tone(d, t, f * 2, 0.12, g * 0.55, 'square', { cut: 1900 }); break;
      case 'strings': this.tone(d, t, f, len, g * 0.6, 'sawtooth', { a: 0.25, cut: 900 }); break;
    }
  }

  // ---- music ----
  play(name) {
    if (!this.ctx) { this.want = name; return; }
    if (this.cur?.name === name) return;
    this.stop(0.4);
    const T = TRACKS[name]; if (!T) return;
    if (!T.parsed) T.parsed = T.mel.split('|').map((b) => b.trim().split(/\s+/));
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, this.ctx.currentTime); g.gain.linearRampToValueAtTime(1, this.ctx.currentTime + 0.5); g.connect(this.mBus);
    this.cur = { name, T, g, step: 0, next: this.ctx.currentTime + 0.12 }; this.intensity = 0;
  }
  stop(fade = 0.6) {
    this.want = null; if (!this.cur) return;
    const { g } = this.cur, t = this.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.0001, t, fade / 3); setTimeout(() => g.disconnect(), fade * 1000 + 600); this.cur = null;
  }
  tick() {
    const c = this.cur; if (!c || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime; if (c.next < now - 0.3) c.next = now + 0.05;
    while (c.next < now + 0.18) { this.step(c); const s16 = 15 / c.T.bpm; c.next += s16 * (c.T.swing ? (c.step % 2 ? 1 - c.T.swing : 1 + c.T.swing) : 1); c.step++; }
  }
  step({ T, g, step, next: t }) {
    const st = step % 16, bar = Math.floor(step / 16) % T.chords.length, sc = SCALES[T.scale], s16 = 15 / T.bpm;
    const deg = (d, oct = 0) => T.root + sc[((d % sc.length) + sc.length) % sc.length] + 12 * (Math.floor(d / sc.length) + oct);
    const ch = T.chords[bar], hot = this.intensity > 0.5 && T.hot;
    const b = T.bassPat[st]; if (b && b !== '.') this.inst(T.bass, g, t, deg(ch + (b === 'y' ? 4 : b === 'z' ? 2 : 0), -1) - (T.root > 55 ? 12 : 0), s16 * 3, 0.2);
    if (T.comp && T.compPat[st] === 'x') { if (T.comp === 'arp') this.inst('arp', g, t, deg(ch + [0, 2, 4, 7][st % 4]), s16, 0.07); else for (const k of [0, 2, 4]) this.inst(T.comp, g, t, deg(ch + k), T.comp === 'strings' ? s16 * 16 : s16 * 2, 0.055); }
    if (st % 2 === 0) {
      const bars = T.parsed, line = bars[Math.floor(step / 16) % bars.length], tok = line[st / 2];
      // every other pass of a long loop leaves some air for the rhythm section
      const pass = Math.floor(step / 16 / bars.length) % 4;
      if (tok && tok !== '.' && tok !== '-' && !(pass === 3 && bar < 4)) { let n = 1; while (line[st / 2 + n] === '-') n++; this.inst(T.lead, g, t, deg(parseInt(tok, 10), T.root < 56 ? 1 : 0) + (tok.endsWith('b') ? -1 : 0), n * s16 * 2 * 0.9, 0.15); }
    }
    const hit = (k) => T[k]?.[st] === 'x' || (hot && T.hot[k]?.[st] === 'x');
    if (hit('k')) this.tone(g, t, 130, 0.16, 0.42, 'sine', { slide: 42 });
    if (hit('s')) { this.noise(g, t, 0.12, 0.16, { type: 'bandpass', f: 1900, q: 0.7 }); this.tone(g, t, 190, 0.08, 0.12, 'triangle', { slide: 120 }); }
    if (hit('h')) this.noise(g, t, 0.035, 0.06, { f: 8000 });
  }

  // ---- sound effects ----
  sfx(name, v = 1) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime, d = this.sBus, r = Math.random, T = (...a) => this.tone(d, ...a), N = (...a) => this.noise(d, ...a);
    switch (name) {
      case 'coin': T(t, 988, 0.08, 0.16 * v, 'square', { cut: 5000 }); T(t + 0.07, 1319 + r() * 60, 0.22, 0.16 * v, 'square', { cut: 5000 }); break;
      case 'cheese': [0, 4, 7, 12].forEach((k, i) => T(t + i * 0.06, mtof(72 + k), 0.2, 0.18, 'triangle')); break;
      case 'squeak': { const f = 1500 + r() * 900; T(t, f, 0.09, 0.14 * v, 'sine', { slide: f * 1.6 }); if (r() > 0.4) T(t + 0.1, f * 1.3, 0.08, 0.1 * v, 'sine', { slide: f * 0.9 }); break; }
      case 'scream': T(t, 1400, 0.7, 0.2, 'sawtooth', { slide: 2300, cut: 5000, vib: [18, 0.08] }); break;
      case 'blip': T(t, 420 * v + r() * 120, 0.045, 0.07, 'square', { cut: 2600 }); break;
      case 'jump': T(t, 300, 0.16, 0.16, 'triangle', { slide: 720 }); break;
      case 'jump2': T(t, 480, 0.18, 0.16, 'triangle', { slide: 1100 }); N(t, 0.1, 0.05, { f: 3000 }); break;
      case 'land': N(t, 0.07, 0.12 * v, { type: 'lowpass', f: 500 }); break;
      case 'step': N(t, 0.025, 0.035 * v, { type: 'bandpass', f: 2600 + r() * 1200, q: 2 }); break;
      case 'chew': for (let i = 0; i < 3; i++) N(t + i * 0.055, 0.04, 0.2, { type: 'bandpass', f: 1200 + r() * 1400, q: 2.5 }); break;
      case 'break': N(t, 0.25, 0.3, { type: 'bandpass', f: 900, f2: 300, q: 0.8 }); T(t, 220, 0.14, 0.2, 'square', { slide: 70, cut: 900 }); break;
      case 'dash': N(t, 0.24, 0.2, { type: 'bandpass', f: 700, f2: 4200, q: 1.4 }); break;
      case 'snap': N(t, 0.05, 0.6, { f: 1500 }); T(t, 900, 0.08, 0.35, 'square', { slide: 90 }); T(t + 0.03, 2200, 0.25, 0.06, 'triangle'); break;
      case 'hurt': T(t, 1900, 0.28, 0.2, 'sawtooth', { slide: 500, cut: 4500, vib: [25, 0.06] }); N(t, 0.08, 0.2, { type: 'lowpass', f: 900 }); break;
      case 'die': [0, -1, -2, -3].forEach((k, i) => this.inst('kazoo', d, t + i * 0.24, 64 + k, i === 3 ? 0.8 : 0.2, 0.28)); break;
      case 'win': [[0, 0], [4, 0.12], [7, 0.24], [12, 0.36], [7, 0.52], [12, 0.64]].forEach(([k, o], i) => { this.inst('brass', d, t + o, 60 + k, i === 5 ? 0.7 : 0.1, 0.24); this.inst('kazoo', d, t + o, 72 + k, i === 5 ? 0.7 : 0.1, 0.14); }); break;
      case 'star': T(t, 1046 * v, 0.4, 0.2, 'triangle'); T(t, 2093 * v, 0.5, 0.1); break;
      case 'buy': N(t, 0.06, 0.2, { f: 4000 }); T(t + 0.05, 1568, 0.35, 0.16, 'triangle'); T(t + 0.12, 2093, 0.45, 0.16, 'triangle'); break;
      case 'nope': T(t, 190, 0.14, 0.18, 'square', { cut: 900 }); T(t + 0.15, 150, 0.2, 0.18, 'square', { cut: 900 }); break;
      case 'ui': T(t, 660, 0.05, 0.1, 'triangle', { slide: 880 }); break;
      case 'meow': T(t, 520 * v, 0.6, 0.24, 'sawtooth', { slide: 330 * v, a: 0.09, cut: 1700, q: 5, vib: [6, 0.03] }); break;
      case 'hiss': N(t, 0.6, 0.24, { f: 3500, a: 0.04 }); break;
      case 'swat': N(t, 0.18, 0.3, { type: 'bandpass', f: 500, f2: 1900, q: 1 }); break;
      case 'stomp': T(t, 85, 0.35, 0.7 * v, 'sine', { slide: 32 }); N(t, 0.16, 0.25 * v, { type: 'lowpass', f: 300 }); break;
      case 'boom': T(t, 110, 0.7, 0.55 * v, 'sine', { slide: 26 }); N(t, 0.6, 0.45 * v, { type: 'lowpass', f: 1300, f2: 110 }); break;
      case 'horn': for (const f of [349, 440]) T(t, f, 0.45, 0.08 * v, 'square', { a: 0.02, cut: 1900 }); break;
      case 'splash': N(t, 0.4, 0.3, { type: 'bandpass', f: 1500, f2: 400, q: 0.6, a: 0.02 }); break;
      case 'laser': T(t, 1300, 0.2, 0.12, 'sawtooth', { slide: 180, cut: 4000 }); break;
      case 'zap': N(t, 0.25, 0.2, { type: 'bandpass', f: 3000, q: 6 }); T(t, 95, 0.25, 0.2, 'sawtooth', { cut: 2400 }); break;
      case 'door': T(t, 140, 0.4, 0.2, 'sawtooth', { slide: 220, cut: 800 }); T(t + 0.4, 520, 0.14, 0.12, 'square', { cut: 2000 }); break;
      case 'click': N(t, 0.02, 0.24, { f: 2600 }); T(t, 1200, 0.03, 0.12, 'square'); break;
      case 'gas': T(t, 105, 0.6, 0.38, 'sawtooth', { slide: 60, cut: 460, q: 8, vib: [31, 0.35] }); break;
      case 'grow': T(t, 60, 1.8, 0.4, 'sawtooth', { slide: 420, cut: 1400, vib: [7, 0.1] }); break;
      case 'whoosh': N(t, 0.9, 0.35, { type: 'bandpass', f: 250, f2: 3200, q: 0.9, a: 0.3 }); break;
      case 'fall': T(t, 2100, 1.6, 0.13, 'sine', { slide: 300, a: 0.1 }); break;
      case 'glass': for (let i = 0; i < 9; i++) T(t + r() * 0.35, 2400 + r() * 3600, 0.3, 0.07, 'triangle'); N(t, 0.3, 0.35, { f: 4000 }); break;
      case 'heart': T(t, 62, 0.13, 0.5, 'sine', { slide: 40 }); T(t + 0.2, 55, 0.15, 0.4, 'sine', { slide: 36 }); break;
      case 'warn': T(t, 740, 0.1, 0.12, 'square', { cut: 2200 }); T(t + 0.14, 740, 0.1, 0.12, 'square', { cut: 2200 }); break;
      case 'coo': T(t, 340, 0.3, 0.16, 'sine', { slide: 280, vib: [24, 0.07] }); T(t + 0.32, 380, 0.3, 0.14, 'sine', { slide: 290, vib: [24, 0.07] }); break;
      case 'page': N(t, 0.16, 0.16, { type: 'bandpass', f: 2400, f2: 5200, q: 0.7, a: 0.03 }); break;
      case 'trip': T(t, 300, 1.6, 0.2, 'sine', { slide: 1500, vib: [4, 0.25] }); break;
      case 'chatter': for (let i = 0; i < 7; i++) T(t + i * 0.045, 1700 + r() * 1200, 0.035, 0.06); break;
    }
  }
}
