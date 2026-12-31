// Supporting cast, built on photo scans: the cat, traffic, pigeons, the crocodile, roaches, robots, humans.
import * as THREE from 'three';
import { Builder, MAT, halo, damp, clamp, rand } from './kit.js';
import { raw, geometry, skinMaterial, model } from './models.js';

// ---------- the cat ----------
export class Cat {
  constructor({ scale = 5.2 } = {}) {
    const m = raw('cat'), g = this.root = new THREE.Group(), s = this.g = new THREE.Group(); g.add(s); s.scale.setScalar(scale); const B = this.b = {}, L = [];
    for (const [n, pa, pv] of m.bones) { const b = new THREE.Bone(), q = pa ? B[pa].userData.w : [0, 0, 0]; b.userData.w = pv; b.position.set(pv[0] - q[0], pv[1] - q[1], pv[2] - q[2]); (pa ? B[pa] : s).add(b); B[n] = b; L.push(b); }
    const N = 9, mk = (fur) => { const mt = skinMaterial('cat', '#ffffff'), obc = mt.onBeforeCompile; mt.roughness = 1; mt.emissive = new THREE.Color('#ffffff'); mt.emissiveMap = mt.map; if (fur) mt.side = THREE.FrontSide;
      mt.onBeforeCompile = (h) => { obc(h); h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH; varying vec3 vP;').replace('vRm = rm;', `vRm = rm; vP = position; vH = ${fur ? `(float(gl_InstanceID) + 1.) / ${N}.; transformed += (normal * .017 * vH + vec3(0., -.006, -.008) * vH * vH) * smoothstep(.0, .16, position.y)` : '0.'};`);
        h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; varying vec3 vP; float eye = 0.; float hh(vec3 q){ q = fract(q * .1031); q += dot(q, q.zyx + 31.32); return fract((q.x + q.y) * q.z); }').replace('#include <color_fragment>', `#include <color_fragment>\n{ vec3 e = diffuseColor.rgb; eye = smoothstep(.12, .4, e.g) * smoothstep(.0, .12, e.g - e.b) * smoothstep(-.03, .04, e.g - e.r); ${fur ? 'if (eye > .1) discard; vec3 g = vP * 150., id = floor(g), f = fract(g) - .5; float q = hh(id); if (q < vH * .95 || length(f) > .8 * (1.15 - vH * .7)) discard;' : ''} diffuseColor.rgb = mix(vec3(.03, .026, .024) + e * .5, e, eye) * ${fur ? '(.35 + vH * .95)' : '.6'}; }`)
          .replace('float roughnessFactor = max(vRm.x, .06) * roughness;', 'float roughnessFactor = mix(.88, .12, eye);').replace('float metalnessFactor = vRm.y;', 'float metalnessFactor = 0.;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = diffuseColor.rgb * eye * 2.6;').replace('#include <opaque_fragment>', '{ float r = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.5); outgoingLight += vec3(.035, .037, .045) * r; }\n#include <opaque_fragment>'); }; mt.customProgramCacheKey = () => 'cat' + fur; return mt; };
    const mt = mk(0);
    const o = new THREE.SkinnedMesh(geometry('cat'), mt), sk = new THREE.Skeleton(L, L.map((b) => new THREE.Matrix4().makeTranslation(...b.userData.w.map((v) => -v)))); o.bind(sk, new THREE.Matrix4()); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; s.add(o); if (Cat.fur) { const q = geometry('cat'), f = new THREE.InstancedBufferGeometry(); for (const k in q.attributes) f.setAttribute(k, q.attributes[k]); f.setIndex(q.index); f.instanceCount = N; const fo = new THREE.SkinnedMesh(f, mk(1)); fo.bind(sk, new THREE.Matrix4()); fo.frustumCulled = false; fo.receiveShadow = true; s.add(fo); } this.head = B.head; this.tail = Object.keys(B).filter((k) => /^tail/.test(k)).map((k) => B[k]);
    this.t = 0; this.speed = 0; this.swipe = 0; this.stun = 0; this.look = 0; this.sad = 0; this.crouch = 0; this.leap = 0;
  }
  update(dt) {
    const T = (this.t += dt), B = this.b, v = clamp(this.speed / 8, 0, 1.3), w = Math.min(1, v * 2); this.ph = (this.ph || 0) + dt * (2 + this.speed * 0.75); const ph = this.ph, run = clamp(v - 0.5, 0, 1); this.cr = damp(this.cr || 0, this.crouch, 7, dt); const cr = this.cr;
    const leg = (u, l, o, k) => { const s = Math.sin(ph + o); u.rotation.x = -s * 0.52 * w + cr * (k ? -0.7 : 0.6); l.rotation.x = Math.max(0, Math.cos(ph + o)) * 0.75 * w * (k ? 1 : 0.8) + cr * (k ? 1.1 : -0.9); }; const G = run > 0.2; leg(B.fuR, B.flR, 0, 0); leg(B.fuL, B.flL, G ? 0.6 : Math.PI, 0); leg(B.huR, B.hlR, G ? 2.7 : Math.PI * 0.9, 1); leg(B.huL, B.hlL, G ? 3.3 : -0.1, 1);
    if (this.swipe > 0) { this.swipe -= dt; const k = Math.sin(Math.min(1, this.swipe * 3) * Math.PI); B.fuL.rotation.x = -1.7 * k; B.flL.rotation.x = -0.5 * k; }
    B.hip.position.y = 0.68 + Math.abs(Math.sin(ph)) * 0.02 * w - cr * 0.2 + Math.sin(T * 1.8) * 0.003; B.hip.rotation.x = Math.sin(ph) * 0.1 * run + cr * 0.12; B.chest.rotation.x = -Math.sin(ph + 0.8) * 0.12 * run; B.chest.rotation.y = Math.sin(ph) * 0.05 * w; B.hip.rotation.z = Math.sin(ph) * 0.03 * w;
    this.lk = damp(this.lk || 0, this.look, 6, dt); B.head.rotation.y = this.lk * 0.9; B.head.rotation.x = this.sad * 0.5 + cr * 0.15 + Math.sin(T * 1.1) * 0.03 + run * 0.15; const low = clamp(cr + run, 0, 1); this.tail.forEach((t, i) => { t.rotation.z = Math.sin(T * (2.2 + cr * 5) - i * 0.7) * (0.07 + cr * 0.1); t.rotation.x = -low * (i ? 0.16 : 0.75) + Math.sin(T * 1.3 - i * 0.5) * 0.05; }); this.g.rotation.z = this.stun > 0 ? Math.sin(T * 9) * 0.05 : 0;
  }
}

// ---------- traffic ----------
const KIND = { hatch: ['smart', 'pickup'], taxi: ['taxi'], van: ['truck'], bus: ['bus'], moto: ['moto'] }; let nth = 0;
export function vehicle(kind) {
  const o = KIND[kind] || KIND.hatch, n = o[nth++ % o.length], g = model(n), [W, H, L] = g.userData.size, m = raw(n), wr = m.piv[1][1], root = new THREE.Group(); root.add(g); for (const w of g.userData.wheels) w.rotation.order = 'YXZ';
  const b = new Builder(), y = { smart: 1.35, pickup: 1.45, taxi: 1.35, truck: 1.2, bus: 1, moto: 1.65 }[n], xs = n === 'moto' ? [0] : [-W * 0.33, W * 0.33]; for (const x of xs) { b.ball(n === 'moto' ? 0.2 : 0.17, '#fff3d6', x, y, L / 2 - 0.12, { glow: true, sz: 0.4, seg: 10, seg2: 8 }); if (n !== 'moto') b.ball(0.12, '#ff2a1a', x * 1.1, y + 0.05, -L / 2 + 0.1, { glow: true, sz: 0.4, seg: 8, seg2: 6 }); const h = halo('#ffe2a0', n === 'moto' ? 2.2 : 2.6, 0.5); h.position.set(x, y, L / 2 + 0.25); root.add(h); } root.add(b.build({ cast: false }));
  return { root, wheels: g.userData.wheels, L, W: Math.min(W, 4.4), H, wr, spin(d) { for (const w of g.userData.wheels) w.rotation.x += d / wr; } };
}

export function pigeon() { const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.add(model('pigeon')); let t = Math.random() * 9; return { root: g, head: body, body, update(dt, walk = 0) { t += dt; const p = Math.max(0, Math.sin(t * 0.9)) > 0.93 ? Math.abs(Math.sin(t * 9)) : 0; body.rotation.x = walk ? Math.sin(t * 14) * 0.09 : p * 0.5 + Math.sin(t * 2.2) * 0.02; body.rotation.y = Math.sin(t * 0.7) * 0.2; body.position.y = walk ? Math.abs(Math.sin(t * 14)) * 0.05 : 0; } }; }

export function crocodile() { const g = new THREE.Group(), m = model('croc'), h = new THREE.Group(); m.position.z = -3.6; h.add(m); g.add(h); let t = 0; return { root: g, update(dt, open = 0.5) { t += dt; h.rotation.y = Math.sin(t * 3.4) * 0.07; h.rotation.z = Math.sin(t * 3.4 + 1) * 0.06; h.rotation.x = -0.05 - Math.abs(Math.sin(t * 5)) * 0.1 * open; g.position.y = -0.35 + Math.sin(t * 3) * 0.12; } }; }

export function roomba() { const g = new THREE.Group(), b = new Builder(); b.cyl(1.7, 0.55, '#1d1f24', 0, 0.12, 0, { mat: MAT.gloss, seg: 44 }).cyl(1.5, 0.06, '#3a3d44', 0, 0.66, 0, { mat: MAT.gloss, seg: 44 }).cyl(0.42, 0.12, '#15161a', 0, 0.7, -0.5, { mat: MAT.gloss, seg: 28 }).torus(1.71, 0.08, '#0c0d10', 0, 0.38, 0, { rx: Math.PI / 2, seg: 44 }).cyl(0.16, 0.04, '#c9ced6', 0, 0.72, 0.75, { mat: MAT.metal }).ball(0.07, '#ff3a2a', 0, 0.76, 1.1, { glow: true }); g.add(b.build()); return g; }

const slip = (b) => b.box(2.4, 0.32, 5, '#4a3626', 0, 0, 0.8, { r: 0.15, mat: MAT.fabric }).ball(1.24, '#5c2f2a', 0, 0.42, 1.9, { sz: 1.25, sy: 0.78, mat: MAT.velvet, seg: 28, seg2: 18 }).torus(1.0, 0.16, '#cdbfa8', 0, 0.85, 0.75, { rx: -0.95, mat: MAT.fabric, seg: 30, arc: Math.PI });
export function humanLegs(col = '#46566e') { const g = new THREE.Group(); const legs = [-1, 1].map((s) => { const b = new Builder(); b.lathe([[1.3, 1.7], [1.42, 2.1], [1.36, 3], [1.5, 6], [1.62, 10], [1.95, 18], [2.2, 30]], col, 0, 0, 0, { mat: MAT.fabric, seg: 30 }).ball(1.02, '#b98a70', 0, 1.0, -0.45, { sy: 1.0, sz: 1.1, seg: 24, seg2: 16 }).cyl(0.72, 1.3, '#b98a70', 0, 1.0, -0.4, { rt: 0.8 }); slip(b); const l = b.build(), h = new THREE.Group(); h.add(l); h.position.x = s * 2.2; g.add(h); return h; }); return { root: g, legs }; }
export function slipper() { return slip(new Builder()).build(); }

// ---------- roaches ----------
let roachMat; const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export function roachMaterial() { if (roachMat) return roachMat; roachMat = skinMaterial('roach', '#ffffff'); roachMat.userData.keep = true; roachMat.roughness = 0.75; const u = (roachMat.userData.t = { value: 0 }), o = roachMat.onBeforeCompile; roachMat.onBeforeCompile = (s) => { o(s); s.uniforms.uT = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm = rm; { float k = smoothstep(.34, .1, position.y) * smoothstep(.08, .3, abs(position.x)); float id = position.x > 0. ? 1. : -1.; transformed.z += sin(uT * 34. + position.z * 9. + id * 1.57) * .09 * k; transformed.y += max(0., cos(uT * 34. + position.z * 9. + id * 1.57)) * .05 * k; float an = smoothstep(.42, .6, position.z) * smoothstep(.3, .5, position.y); transformed.x += sin(uT * 7. + position.z * 4.) * .05 * an; }'); }; roachMat.customProgramCacheKey = () => 'roach'; return roachMat; }
// A pack. They scatter, circle, then rush. Whip, pounce or dash them.
export class Roaches {
  constructor(level, max = 14) { this.L = level; this.w = level.world; this.list = []; const m = this.mesh = new THREE.InstancedMesh(geometry('roach'), roachMaterial(), max); m.frustumCulled = false; m.castShadow = true; m.count = 0; this.w.add(m); this.max = max; this.w.foes = this; }
  add(x, z, n = 1, o = {}) { for (let i = 0; i < n; i++) if (this.list.length < this.max || this.reuse()) this.list.push({ x: x + rand(-1, 1) * (n > 1), y: o.y || 0, z: z + rand(-1, 1) * (n > 1), vy: 0, a: rand(0, 6.28), hp: 1, t: rand(0, 2), st: 'idle', on: true, s: rand(0.75, 1.05) * (o.s || 1), hx: x, hz: z, leash: o.leash || 14, kx: 0, kz: 0, spin: 0, hunt: o.hunt }); }
  reuse() { const i = this.list.findIndex((q) => !q.on && q.t < 0); if (i < 0) return false; this.list.splice(i, 1); return true; }
  get alive() { return this.list.filter((q) => q.on).length; }
  hit(x, y, z, r, dir) { let n = 0; for (const q of this.list) if (q.on && Math.hypot(q.x - x, q.z - z) < r + 0.3 && Math.abs(q.y - y) < 1.4) { this.kill(q, x, z); n++; } return n; }
  kill(q, x, z) { q.on = false; q.t = 1.1; const d = Math.hypot(q.x - x, q.z - z) || 1; q.kx = ((q.x - x) / d) * rand(6, 11); q.kz = ((q.z - z) / d) * rand(6, 11); q.vy = rand(5, 9); q.spin = rand(-16, 16); const g = this.L.g; this.w.fx.burst(q.x, q.y + 0.2, q.z, ['#7a3a18', '#c9b89a'], 7, { v: 4, up: 3, s: 0.09 }); this.w.dropCoin(q.x, q.y, q.z, 2); g.bump('roaches'); g.combo(1, 'Squash'); g.audio.sfx('swat', 0.7); }
  update(dt) {
    roachMaterial().userData.t.value += dt; const g = this.L.g, p = this.L.player, P = p.pos, busy = g.busy || p.dead; let i = 0;
    for (const q of this.list) {
      if (!q.on) { q.t -= dt; if (q.t > 0) { q.x += q.kx * dt; q.z += q.kz * dt; q.vy -= 22 * dt; q.y += q.vy * dt; q.roll = (q.roll || 0) + q.spin * dt; } } else {
        const dx = P.x - q.x, dz = P.z - q.z, d = Math.hypot(dx, dz), home = Math.hypot(P.x - q.hx, P.z - q.hz) < q.leash; q.t -= dt; let sp = 0, want = q.a;
        if (!busy && (q.hunt || (d < 7.5 && home)) && Math.abs(P.y - q.y) < 2.2) { if (q.st === 'idle') { q.st = 'circle'; q.t = rand(0.3, 1.4); } want = Math.atan2(dx, dz); if (q.st === 'circle') { sp = d > 3.2 ? 4.6 : 3.2; want += d > 3.2 ? 0.35 : 1.35; if (q.t <= 0 && d < 5) { q.st = 'rush'; q.t = 0.75; } } else { sp = 7.4; if (q.t <= 0) { q.st = 'circle'; q.t = rand(1, 2.4); } } if (d < 0.62 && Math.abs(P.y - q.y) < 0.6) { if (g.frenzy > 0 || p.dashT > 0) { this.kill(q, P.x, P.z); continue; } if (p.vel.y < -2 && P.y > q.y + 0.15) { this.kill(q, P.x, P.z); p.vel.y = 7.5; continue; } if (p.hurt(1, 'roach', q.x, q.z, 6)) { q.st = 'circle'; q.t = 2; } } if (p.vel.y < -3 && d < 0.85 && P.y > q.y + 0.2 && P.y < q.y + 1) { this.kill(q, P.x, P.z); p.vel.y = 7.5; continue; } }
        else { q.st = 'idle'; if (q.t <= 0) { q.t = rand(0.6, 2.4); q.go = Math.random() < 0.6; q.a = Math.hypot(q.x - q.hx, q.z - q.hz) > 4 ? Math.atan2(q.hx - q.x, q.hz - q.z) : rand(0, 6.28); } sp = q.go ? 2.2 : 0; want = q.a; }
        q.a += Math.atan2(Math.sin(want - q.a), Math.cos(want - q.a)) * Math.min(1, dt * 9); q.x += Math.sin(q.a) * sp * dt; q.z += Math.cos(q.a) * sp * dt; _p.set(q.x, q.y, q.z); if (sp) { this.w.resolve(_p, 0.22, 0.3, 0.2); q.x = _p.x; q.z = _p.z; } const gy = this.w.ground(q.x, q.z, q.y + 0.2).y; if (gy < -5) q.on = false; q.y += (gy - q.y) * Math.min(1, dt * 14);
      }
      const s = q.on ? q.s : q.t > 0 ? q.s * Math.min(1, q.t * 3) : 0; _q.setFromEuler(_e.set(q.on ? 0 : q.roll || 0, q.a, q.on ? 0 : (q.roll || 0) * 0.6)); _m.compose(_p.set(q.x, q.y, q.z), _q, _s.setScalar(s)); this.mesh.setMatrixAt(i++, _m);
    }
    this.mesh.count = i; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
export { model };
