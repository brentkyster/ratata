// The rat: a photo-scanned brown rat on a skeleton, with real fur. One builder for the hero and every other rat in town.
import * as THREE from 'three';
import { damp, lerp, clamp, Builder, MAT, uberMaterial } from './kit.js';
import { raw } from './models.js';
import { defaultLook } from '../core/save.js';

const SHELLS = 11, toothMat = new THREE.MeshStandardMaterial({ color: '#e9d59a', roughness: 0.35 }), whiskMat = new THREE.LineBasicMaterial({ color: '#d8cfc4', transparent: true, opacity: 0.45 });
toothMat.userData.keep = whiskMat.userData.keep = true;
let R, mats; // shared once the scan has loaded
function prep() {
  R = raw('rat'); const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(R.map.image, 0, 0, 128, 128); const d = x.getImageData(0, 0, 128, 128).data, uv = R.A.uv, P = R.A.position; let sum = 0, k = 0; const L = (v) => (v / 255) ** 2.2;
  for (let i = 0; i < R.n; i++) if (P.getZ(i) > -0.45 && P.getZ(i) < 0.6 && P.getY(i) > 0.15) { const o = (Math.min(127, Math.floor(uv.getY(i) * 128)) * 128 + Math.min(127, Math.floor(uv.getX(i) * 128))) * 4; sum += 0.2126 * L(d[o]) + 0.7152 * L(d[o + 1]) + 0.0722 * L(d[o + 2]); k++; } const mean = sum / k;
  const bi = {}; R.bones.forEach(([n], i) => (bi[n] = i)); R.bi = bi;
  const mk = (shell) => { const m = new THREE.MeshStandardMaterial({ map: R.map, roughness: 0.92 }); m.userData.keep = true; m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tint; attribute vec2 fx; varying vec4 vT; varying float vR, vH;').replace('#include <begin_vertex>', `vT = tint; vR = fx.y; ${shell ? `vH = (float(gl_InstanceID) + 1.) / ${SHELLS}.; vec3 transformed = position + (normal * vH * .034 + vec3(0., -.010, -.026) * vH * vH) * fx.x;` : 'vH = 0.; vec3 transformed = position;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vT; varying float vR, vH; float hh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }')
      .replace('#include <color_fragment>', `{ vec3 tx = diffuseColor.rgb; vec3 rel = mix(vec3(dot(tx, vec3(.2126, .7152, .0722))), tx, .55) / ${mean.toFixed(4)}; rel = pow(rel, vec3(.8)); diffuseColor.rgb = mix(tx * 1.5 * vT.rgb, rel * vT.rgb, vT.a); ${shell ? 'if (vT.a < .4) discard; vec2 g = vMapUv * vec2(330., 330.), id = floor(g), f = fract(g) - .5; float h = hh(id); if (h < vH * .97 || length(f) > .72 * (1.1 - vH * .8)) discard; diffuseColor.rgb *= (.55 + vH * .75) * (.8 + h * .4);' : 'diffuseColor.rgb *= mix(1., .8, vT.a);'} }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vR;'); }; m.customProgramCacheKey = () => 'rat' + shell; return m; };
  mats = [mk(false), mk(true)];
}
const _c = new THREE.Color(), hsh = (a, b) => { const v = Math.sin(a * 12.99 + b * 78.2) * 43758.5; return v - Math.floor(v); };

const soft = (h) => { const c = new THREE.Color(h), k = {}; c.getHSL(k); return c.setHSL(k.h, k.s * 0.62, k.l * 0.92); };
export class Rat {
  constructor(look = {}, { fur = false, shadow = true, hi = true } = {}) {
    if (!R) prep(); this.root = new THREE.Group(); this.fur = fur; this.shadow = shadow; this.hi = hi;
    this.t = Math.random() * 10; this.phase = 0; this.stand = 0; this.wantStand = 0; this.speed = 0; this.teeth = 0.15; this.blink = 2; this.air = 0; this.climb = 0; this.squash = 0; this.faint = 0; this.chew = 0; this.lean = 0; this.lookY = 0; this.arms = 0; this.whip = 0; this.swing = 0;
    this.setLook(look);
  }
  clear() { this.root.traverse((o) => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); }); for (const o of this.mine || []) o.removeFromParent(); }
  setLook(l) {
    const L = this.look = { ...defaultLook(), ...l }; this.clear(); this.mine = [];
    const n = R.n, P0 = R.A.position.array, SI = R.A.skinIndex.array, SW = R.A.skinWeight.array, bi = R.bi, P = new Float32Array(P0), T = new Float32Array(n * 4), X = new Float32Array(n * 2);
    const fat = lerp(0.9, 1.42, L.chonk), ear = lerp(0.8, 1.75, L.ear), sn = lerp(0.88, 1.3, L.snout), tl = this.tl = lerp(0.55, 1.2, L.tail), cF = soft(L.fur), cB = new THREE.Color(L.belly), cE = new THREE.Color(L.eyes), white = new THREE.Color('#e9e2d6'), dark = _c.clone().copy(cF).multiplyScalar(0.3), pat = L.pattern, c = new THREE.Color(), wt = (i, a) => { let s = 0; for (let k = 0; k < 4; k++) if (a.includes(SI[i * 4 + k])) s += SW[i * 4 + k] / 255; return s; };
    const body = [bi.hip, bi.chest, bi.huL, bi.huR], ears = [bi.earL, bi.earR], tails = Object.keys(bi).filter((k) => /^tail/.test(k)).map((k) => bi[k]);
    for (let i = 0; i < n; i++) {
      const x0 = P0[i * 3], y0 = P0[i * 3 + 1], z0 = P0[i * 3 + 2], ax = Math.abs(x0), wb = wt(i, body), we = wt(i, ears), wT = wt(i, tails); let x = x0, y = y0, z = z0;
      const f = 1 + (fat - 1) * wb; x *= f; y = 0.3 + (y - 0.3) * (1 + (fat - 1) * 0.45 * wb); if (y0 < 0.12) y = y0; const s = Math.sign(x0); if (we > 0) { x += (x0 - s * 0.09) * (ear - 1) * we; y += (y0 - 0.45) * (ear - 1) * we; } if (z0 > 0.6 && !we) z = 0.6 + (z0 - 0.6) * sn; if (z0 < -0.56) z = -0.56 + (z0 + 0.56) * tl; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
      // coat pattern, painted on the real shape
      c.copy(cF); const bz = (z0 + 0.6) / 1.4; if (pat === 'hooded') c.copy(z0 > 0.22 || (y0 > 0.52 && ax < 0.07) ? cF : white); if (pat === 'patches' && hsh(Math.floor(bz * 6), Math.floor((x0 * 2 + y0) * 5)) > 0.52) c.copy(white); if (pat === 'stripe' && ax < 0.045 && y0 > 0.36) c.copy(dark); if (pat === 'mask' && z0 > 0.52 && z0 < 0.72 && y0 > 0.24) c.copy(dark); if (pat === 'socks' && y0 < 0.13) c.copy(white);
      c.lerp(cB, clamp((0.235 - y0) * 9, 0, 1) * clamp(wb * 1.5, 0, 1) * 0.9); if (z0 > 0.5 && y0 < 0.24) c.lerp(cB, 0.6);
      let a = 1 - clamp(wT * 1.6 - 0.25, 0, 1); a *= clamp((y0 - 0.03) * 16, 0, 1); if (z0 > 0.79) a *= clamp((0.825 - z0) * 28, 0, 1); a *= 1 - clamp(we * 1.3, 0, 1) * 0.65; const de = Math.hypot(ax - 0.112, y0 - 0.318, z0 - 0.655), eye = de < 0.036; if (eye) { a = 1; c.copy(cE).multiplyScalar(0.12); }
      if (a < 1 && !eye) c.lerp(white, (1 - a) * 0.7); T[i * 4] = lerp(1, c.r, eye ? 1 : a); T[i * 4 + 1] = lerp(0.86, c.g, eye ? 1 : a); T[i * 4 + 2] = lerp(0.84, c.b, eye ? 1 : a); T[i * 4 + 3] = a; X[i * 2] = eye ? 0 : a * clamp((de - 0.035) * 14, 0, 1) * (z0 > 0.45 ? 0.45 : y0 < 0.2 ? 0.55 : 1) * (1 - we); X[i * 2 + 1] = eye ? 0.05 : lerp(0.55, 0.95, a);
    }
    const geo = (part, inst) => { const g = inst ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); for (const k of ['normal', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(k, R.A[k]); g.setAttribute('tint', new THREE.BufferAttribute(T, 4)); g.setAttribute('fx', new THREE.BufferAttribute(X, 2)); g.setIndex(new THREE.BufferAttribute(R.idx[part], 1)); if (inst) g.instanceCount = SHELLS; return g; };
    // skeleton
    const B = this.bones = {}, list = []; for (const [nm, pa, pv] of R.bones) { const b = new THREE.Bone(), v = [...pv]; if (/^tail/.test(nm)) v[2] = -0.56 + (v[2] + 0.56) * tl; b.userData.w = v; const q = pa ? B[pa].userData.w : [0, 0, 0]; b.position.set(v[0] - q[0], v[1] - q[1], v[2] - q[2]); (pa ? B[pa] : this.root).add(b); B[nm] = b; list.push(b); } this.mine.push(B.hip);
    const inv = list.map((b) => new THREE.Matrix4().makeTranslation(-b.userData.w[0], -b.userData.w[1], -b.userData.w[2])), sk = new THREE.Skeleton(list, inv), I = new THREE.Matrix4(); const mesh = (g, m) => { const o = new THREE.SkinnedMesh(g, m); o.bind(sk, I); o.frustumCulled = false; o.castShadow = this.shadow; o.receiveShadow = true; this.root.add(o); this.mine.push(o); return o; };
    mesh(geo(this.hi ? 0 : 1), mats[0]); if (this.fur) mesh(geo(0, true), mats[1]).castShadow = false;
    this.hip = B.hip; this.torso = B.chest; this.head = B.head; this.fl = [B.fuR, B.fuL]; this.hl = [B.huR, B.huL]; this.ears = [B.earR, B.earL]; this.tail = Object.keys(B).filter((k) => /^tail/.test(k)).map((k) => B[k]);
    const an = (p, y, z, s, rx = 0) => { const g = new THREE.Group(); g.position.set(0, y, z); g.scale.setScalar(s); g.rotation.x = rx; p.add(g); return g; }; this.hatA = an(B.head, 0.145, 0.085, 0.72, 0.12); this.faceA = an(B.head, -0.05, 0.06, 0.8); this.neckA = an(B.chest, -0.19, -0.17, 1.04 + L.chonk * 0.14);
    this.teethG = new THREE.Group(); this.teethG.position.set(0, -0.158, 0.13 + 0.2 * sn); B.head.add(this.teethG); for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.011, 0.034, 0.008); g.translate(s * 0.0062, -0.017, 0); this.teethG.add(new THREE.Mesh(g, toothMat)); }
    const wp = [], tz = 0.17 + 0.2 * sn; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const y = -0.12 + (i % 3) * 0.012, e = 0.17 + (i % 3) * 0.03, dy = (i - 2.5) * 0.028, dz = -0.03 - i * 0.022; wp.push(s * 0.035, y, tz, s * (0.035 + e * 0.55), y + dy * 0.8, tz + dz * 0.4, s * (0.035 + e * 0.55), y + dy * 0.8, tz + dz * 0.4, s * (0.035 + e), y + dy * 1.1 - 0.012, tz + dz * 1.4); } const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); this.whisk = new THREE.LineSegments(wg, whiskMat); B.head.add(this.whisk);
    this.dress(L); this.pose(0);
  }
  dress(L) {
    const put = (b, parent, x = 0, y = 0, z = 0) => { const g = b.build(); g.position.set(x, y, z); parent.add(g); return g; };
    const b = new Builder(), hd = this.hatA, hy = 0, hz = 0; this.spin = null;
    switch (L.hat) {
      case 'cap': b.cyl(0.13, 0.05, '#d8352f', 0, 0, 0, { mat: MAT.metal, seg: 21 }).cyl(0.145, 0.02, '#e9c24b', 0, 0, 0, { mat: MAT.metal, seg: 21 }); break;
      case 'party': b.cone(0.11, 0.28, '#ff5fa2', 0, 0, 0).torus(0.075, 0.012, '#ffd23f', 0, 0.09, 0, { rx: Math.PI / 2 }).torus(0.045, 0.012, '#4ad6c0', 0, 0.17, 0, { rx: Math.PI / 2 }).ball(0.035, '#fff', 0, 0.29, 0, { mat: MAT.fabric }); break;
      case 'thimble': b.cyl(0.14, 0.19, '#cfd6de', 0, -0.02, 0, { rt: 0.1, mat: MAT.metal }).torus(0.142, 0.016, '#e9edf2', 0, -0.01, 0, { rx: Math.PI / 2, mat: MAT.metal }).ball(0.1, '#cfd6de', 0, 0.165, 0, { sy: 0.4, mat: MAT.metal }); break;
      case 'beanie': b.ball(0.165, '#3f8fd2', 0, 0.01, 0, { mat: MAT.fabric, sy: 0.95 }).torus(0.155, 0.032, '#f4f0e6', 0, 0.0, 0, { rx: Math.PI / 2, mat: MAT.fabric }).ball(0.05, '#f4f0e6', 0, 0.18, 0, { mat: MAT.fabric }); break;
      case 'cone': b.box(0.32, 0.03, 0.32, '#ff6a1a', 0, 0, 0).cone(0.12, 0.36, '#ff6a1a', 0, 0.02, 0).cyl(0.086, 0.07, '#fff', 0, 0.12, 0, { rt: 0.063 }); break;
      case 'chef': b.cyl(0.13, 0.13, '#ffffff', 0, 0, 0, { mat: MAT.fabric }); for (let i = 0; i < 6; i++) b.ball(0.085, '#ffffff', Math.cos(i) * 0.09, 0.18, Math.sin(i) * 0.09, { mat: MAT.fabric }); b.ball(0.11, '#fff', 0, 0.21, 0, { mat: MAT.fabric }); break;
      case 'top': b.cyl(0.21, 0.02, '#1d1a24', 0, 0, 0, { mat: MAT.fabric }).cyl(0.125, 0.25, '#1d1a24', 0, 0.01, 0, { rt: 0.145, mat: MAT.fabric }).cyl(0.13, 0.05, '#d8352f', 0, 0.02, 0); break;
      case 'propeller': b.ball(0.15, '#f04a3a', 0, 0, 0, { sy: 0.8 }).torus(0.148, 0.02, '#ffd23f', 0, 0, 0, { rx: Math.PI / 2 }).cyl(0.012, 0.09, '#ddd', 0, 0.11, 0); { const p = new Builder(); p.box(0.4, 0.012, 0.06, '#36b7e8', 0, 0, 0, { rx: 0.2 }); this.spin = put(p, hd, 0, 0.2, hz); } break;
      case 'wizard': b.cyl(0.24, 0.02, '#4a3aa8', 0, 0, 0, { mat: MAT.fabric }).cone(0.14, 0.4, '#4a3aa8', 0, 0.01, -0.01, { mat: MAT.fabric, rx: -0.12 }).ball(0.022, '#ffd23f', 0.05, 0.12, 0.09, { glow: true }).ball(0.016, '#ffd23f', -0.05, 0.2, 0.05, { glow: true }); break;
      case 'crown': b.cyl(0.13, 0.08, '#d9dde4', 0, 0, 0, { mat: MAT.metal, open: true, rt: 0.145 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; b.cone(0.045, 0.1, '#e8ecf2', Math.cos(a) * 0.135, 0.07, Math.sin(a) * 0.135, { mat: MAT.metal, seg: 4 }); } b.ball(0.026, '#e8364a', 0, 0.045, 0.145, { mat: MAT.gloss }); break;
      case 'moon': b.torus(0.16, 0.022, '#ffd95a', 0, 0.2, 0, { rx: Math.PI / 2, glow: true }); break;
    }
    if (b.parts.length || b.glows.length) put(b, hd, 0, hy, hz);
    const f = new Builder(), ey = 0.095, ez = 0.18;
    if (L.face === 'round') for (const s of [-1, 1]) f.torus(0.07, 0.01, '#e2a63b', s * 0.13, ey, ez, { ry: s * 0.6, mat: MAT.metal }).cyl(0.007, 0.11, '#e2a63b', 0, ey - 0.055 + 0.055, ez + 0.05, { rz: Math.PI / 2, mat: MAT.metal });
    if (L.face === 'shades') { for (const s of [-1, 1]) f.box(0.15, 0.1, 0.03, '#14121a', s * 0.125, ey - 0.05, ez, { ry: s * 0.6, mat: MAT.gloss, r: 0.02 }); f.box(0.12, 0.025, 0.025, '#14121a', 0, ey, ez + 0.055, { mat: MAT.gloss }); }
    if (L.face === 'monocle') f.torus(0.078, 0.012, '#e9c24b', 0.135, ey, ez, { ry: 0.6, mat: MAT.metal }).cyl(0.004, 0.2, '#e9c24b', 0.17, ey - 0.27, ez - 0.02, { mat: MAT.metal });
    if (L.face === 'patch') { f.ball(0.075, '#1a1620', 0.14, ey, 0.13, { sz: 0.75, ry: 0.75 }).torus(0.2, 0.01, '#1a1620', 0, 0.07, 0.02, { rx: 1.3, rz: 0.1 }); }
    if (L.face === 'tash') for (const s of [-1, 1]) f.ball(0.05, '#3a2418', s * 0.05, -0.065, 0.36, { sx: 1.5, sy: 0.55, sz: 0.6, rz: s * 0.35, mat: MAT.fabric }).ball(0.022, '#3a2418', s * 0.13, -0.03, 0.33, { mat: MAT.fabric });
    if (f.parts.length) put(f, this.faceA);
    const n = new Builder(), ny = 0.08, nz = 0.45;
    if (L.neck === 'bow') { for (const s of [-1, 1]) n.cone(0.075, 0.13, '#e0342f', s * 0.068, ny - 0.21, nz + 0.07, { rz: s * Math.PI / 2, mat: MAT.fabric }); n.ball(0.035, '#a81f1c', 0, ny - 0.15, nz + 0.07); }
    if (L.neck === 'tie') n.torus(0.15, 0.022, '#f4f0e6', 0, ny, nz, { rx: 0.15, mat: MAT.fabric }).box(0.07, 0.05, 0.04, '#2456a8', 0, ny - 0.19, nz + 0.03).box(0.09, 0.03, 0.28, '#2456a8', 0, ny - 0.24, nz - 0.13, { mat: MAT.fabric });
    if (L.neck === 'scarf') n.torus(0.165, 0.055, '#d8432f', 0, ny, nz, { rx: 0.15, mat: MAT.fabric }).box(0.1, 0.04, 0.3, '#d8432f', 0.13, ny - 0.03, nz - 0.2, { rz: -0.9, mat: MAT.fabric });
    if (L.neck === 'chain') { n.torus(0.175, 0.018, '#f0b92e', 0, ny - 0.01, nz, { rx: 0.2, mat: MAT.metal }).cyl(0.06, 0.02, '#f0b92e', 0, ny - 0.22, nz + 0.04, { rx: 1.2, mat: MAT.metal }); }
    if (L.neck === 'cape') { n.torus(0.16, 0.025, '#e0342f', 0, ny, nz, { rx: 0.15, mat: MAT.fabric }).box(0.44, 0.025, 0.62, '#e0342f', 0, ny + 0.17, nz - 0.36, { rx: -0.12, mat: MAT.fabric }); }
    if (n.parts.length) put(n, this.neckA);
  }
  // Animate. `speed` in units/s on the ground.
  pose(dt) {
    const T = (this.t += dt), run = clamp(this.speed / 5, 0, 1.6), B = this.bones; this.phase += dt * (5 + this.speed * 2.6) * (run > 0.03 ? 1 : 0); const ph = this.phase, air = this.air;
    this.stand = damp(this.stand, this.wantStand, 7, dt); const st = this.stand; this.squash = damp(this.squash, 0, 9, dt); this.chew = Math.max(0, this.chew - dt); this.faintA = damp(this.faintA || 0, this.faint ? 1 : 0, 9, dt); this.whip = Math.max(0, this.whip - dt * 3.2); this.swing = damp(this.swing, this.hang ? 1 : 0, 10, dt);
    const g = Math.min(run, 1) * (1 - air), gal = clamp(run - 0.55, 0, 1) * (1 - air), sw = this.swing; // walk, then bound
    B.hip.position.set(0, 0.32 + Math.abs(Math.sin(ph)) * (0.02 * g + 0.05 * gal) + Math.sin(T * 2.6) * 0.003 + st * 0.05, -0.24); B.hip.rotation.x = -st * 1.02 + Math.sin(ph) * (0.03 * g + 0.13 * gal) - air * 0.1 - sw * 1.2; B.hip.rotation.y = Math.sin(ph * 0.5) * 0.05 * g;
    B.chest.rotation.x = -Math.sin(ph + 0.9) * 0.16 * gal - st * 0.12; B.chest.rotation.y = -B.hip.rotation.y * 1.6; const br = 1 + Math.sin(T * 6.5) * 0.012; B.chest.scale.set((1 + this.squash * 0.2) * br, (1 - this.squash * 0.25) * br, 1);
    B.head.rotation.x = st * 1.0 - Math.sin(ph + 0.5) * 0.07 * g + (this.chew > 0 ? Math.sin(T * 45) * 0.12 : 0) + air * 0.08 + (run < 0.05 ? Math.sin(T * 1.1) * 0.05 + Math.sin(T * 13) * 0.012 : 0); this.lookC = damp(this.lookC || 0, this.lookY + (run < 0.05 ? Math.sin(T * 0.7) * Math.sin(T * 0.31) * 0.5 : 0), 6, dt); B.head.rotation.y = this.lookC; B.head.rotation.z = Math.sin(T * 0.9) * 0.04 * (1 - g);
    const s1 = (o) => Math.sin(ph + o), am = 0.62 * g + 0.25 * gal, up = Math.max(st, 0), arm = this.arms;
    const F = (u, l, o, k) => { const s = s1(o); u.rotation.x = lerp(-s * am, -0.55 + arm * Math.sin(T * 9 + k) * 0.5, up) - air * 0.75 - sw * 1.5; l.rotation.x = lerp(Math.max(0, Math.cos(ph + o)) * am * 1.1, -0.35, up) + air * 0.35; }; F(B.fuR, B.flR, 0, 0); F(B.fuL, B.flL, lerp(Math.PI, 0.7, gal), 3);
    const H = (u, l, o) => { const s = s1(o); u.rotation.x = -s * am * 0.95 + st * 1.02 + air * 0.75 + sw * 0.9; l.rotation.x = Math.max(0, Math.cos(ph + o)) * am * 0.9 + s * am * 0.4 + air * 0.5; }; H(B.huR, B.hlR, lerp(Math.PI, 2.6, gal)); H(B.huL, B.hlL, lerp(0, 3.1, gal));
    B.earL.rotation.z = -(Math.sin(T * 1.7) * 0.05 + (this.glide ? 0.8 + Math.sin(T * 30) * 0.25 : 0)); B.earR.rotation.z = Math.sin(T * 1.9) * 0.05 + (this.glide ? 0.8 + Math.sin(T * 30) * 0.25 : 0); B.earL.rotation.x = B.earR.rotation.x = -run * 0.25 * g; this.whisk.rotation.y = Math.sin(T * 17) * 0.05; this.teethG.scale.y = 0.6 + this.teeth * 1.3; if (this.spin) this.spin.rotation.y += dt * (3 + run * 25 + air * 20);
    const w = this.whip > 0 ? Math.sin(this.whip * Math.PI) : 0; this.tail.forEach((b, i) => { b.rotation.y = Math.sin(T * (1.4 + g * 8) - i * 0.7) * (0.07 + g * 0.09) + w * 0.75 * (this.whipS || 1); b.rotation.x = (i ? 0 : -B.hip.rotation.x * 0.95 + 0.06) + Math.sin(T * 1.1 - i * 0.5) * 0.02 - air * 0.12 + g * (i ? -0.02 : 0.12) + (i > 3 ? -0.05 : 0.02) - sw * 0.3; });
    this.root.rotation.z = this.lean + this.faintA * 1.5;
  }
  dispose() { this.clear(); this.root.removeFromParent(); }
}
export const LOOKS = {
  mum: { fur: '#a08d84', pattern: 'solid', chonk: 0.95, ear: 0.6, neck: 'scarf', belly: '#efe3d6' },
  shop: { fur: '#5a4a44', pattern: 'mask', chonk: 0.7, ear: 0.35, face: 'monocle', hat: 'top', belly: '#d9b59a' },
  clem: { fur: '#c9a27a', pattern: 'patches', chonk: 0.2, ear: 0.8, hat: 'thimble' },
  pup: { fur: '#e8b9a8', pattern: 'solid', chonk: 0.6, ear: 0.3, tail: 0.1, snout: 0, belly: '#f3c9cf' },
  love: { fur: '#f1ebe2', pattern: 'solid', chonk: 0.4, ear: 0.7, eyes: '#2f6bd8', neck: 'bow' },
};
export { uberMaterial };
