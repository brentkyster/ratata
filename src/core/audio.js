// Sound effects: recorded takes packed in one file, with small random changes so repeats sound natural.
import url from '../assets/sfx.mp3?url';
import { TAKES } from '../data/sfx.js';

const RATE = 32000, WOBBLE = { ui: 0.02, win: 0, star: 0, buy: 0.01, warn: 0, heart: 0, meow: 0.05, squeak: 0.09, step: 0.12, voice: 0.08, brian: 0.05 };
const REST = { coin: 0.035, step: 0.05, land: 0.08, squeak: 0.07, chew: 0.05, horn: 0.25, stomp: 0.05, boom: 0.05, splash: 0.08, laser: 0.06, hurt: 0.1 }; // least seconds between two of the same
const PITCHED = { star: 1, meow: 1, voice: 1 }; // for these the second argument is pitch, not loudness
const MAX = 20;

export class Audio {
  static TAKES = TAKES;
  constructor() { this.ctx = null; this.buf = null; this.lag = 0; this.vol = 0.9; this.last = {}; this.take = {}; this.live = 0; this.run = 0; this.ready = this.load().catch((e) => console.warn('Sound effects did not load.', e)); }

  async load() {
    let raw; if (url.startsWith('data:')) { const s = atob(url.slice(url.indexOf(',') + 1)); raw = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) raw[i] = s.charCodeAt(i); raw = raw.buffer; } else { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); raw = await r.arrayBuffer(); }
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OC) return;
    const oc = new OC(1, 1, RATE); this.buf = await new Promise((ok, no) => { const p = oc.decodeAudioData(raw, ok, no); p?.catch?.(no); });
    // MP3 decoders differ in how much silence they add at the front, so measure it on the first take
    const d = this.buf.getChannelData(0), t0 = TAKES.coin[0][0]; let i = 0; while (i < RATE && Math.abs(d[i]) < 0.012) i++; this.lag = Math.max(0, Math.min(0.12, i / RATE - t0));
  }
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC({ latencyHint: 'interactive' }), lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.12; lim.connect(c.destination);
    this.bus = c.createGain(); this.bus.connect(lim); this.setVol(this.vol);
    document.addEventListener('visibilitychange', () => (document.hidden ? c.suspend() : c.resume()).catch(() => {}));
  }
  setVol(v) { this.vol = v; if (this.bus) this.bus.gain.setTargetAtTime(v * v * 1.6, this.ctx.currentTime, 0.03); }

  sfx(name, v = 1) {
    const T = TAKES[name], c = this.ctx; if (!T || !this.buf || !c || c.state !== 'running' || this.vol <= 0) return;
    const t = c.currentTime, since = t - (this.last[name] ?? -9); if (since < (REST[name] ?? 0.03) || this.live >= MAX) return; this.last[name] = t;
    // never the same take twice in a row
    let k = Math.floor(Math.random() * T.length); if (T.length > 1 && k === this.take[name]) k = (k + 1) % T.length; this.take[name] = k;
    let rate = 1 + (Math.random() * 2 - 1) * (WOBBLE[name] ?? 0.05), gain = 1; if (PITCHED[name]) rate *= v; else gain = v;
    if (name === 'coin') { this.run = since < 0.6 ? Math.min(this.run + 1, 10) : 0; rate *= 1 + this.run * 0.025; } // a row of coins climbs a little
    const s = c.createBufferSource(), g = c.createGain(), [at, len] = T[k]; s.buffer = this.buf; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g); g.connect(this.bus); this.live++; s.onended = () => { this.live--; g.disconnect(); }; s.start(t, at + this.lag, len);
  }
  // One short sound per line of dialogue, by who is talking.
  speak(who, pitch = 1) { if (/^(Brian|The cheese)$/.test(who)) this.sfx('brian'); else if (/^(You|Mum|Kevin|Your love)$/.test(who)) this.sfx('voice', pitch < 1 ? 0.85 : 1); else if (who === 'Gerald') this.sfx('purrp'); else this.sfx('page', 0.7); }
}
