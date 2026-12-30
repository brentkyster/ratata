// The rat. One builder for the hero and every other rat in town.
import * as THREE from 'three';
import { loft, damp, lerp, clamp, Builder, MAT, uberMaterial } from './kit.js';
import { defaultLook } from '../core/save.js';

function rim(m, k = 0.5) {
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float r = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.4); outgoingLight += diffuseColor.rgb * r * ${k.toFixed(2)}; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'rim' + k; return m;
}
const skinMat = rim(new THREE.MeshStandardMaterial({ color: '#e8959b', roughness: 0.6 }), 0.35);
const furMat = rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 0.6);
const toothMat = new THREE.MeshStandardMaterial({ color: '#fff3c9', roughness: 0.3 });
const whiskMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 });
const SHELLS = 14;
const shellMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.FrontSide });
shellMat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float furl; varying float vH; varying vec2 vF;')
    .replace('#include <begin_vertex>', `vH = (float(gl_InstanceID) + 1.) / ${SHELLS}.; vF = uv; vec3 transformed = position + (normal * vH * .045 + vec3(0., -.016, -.03) * vH * vH) * furl;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH; varying vec2 vF; float hh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }')
    .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 g = vF * vec2(110., 95.); vec2 id = floor(g); float h = hh(id); vec2 f = fract(g) - .5; if (h < vH * .95 || length(f) > .75 * (1.15 - vH)) discard; diffuseColor.rgb *= (.62 + vH * .5) * (.86 + h * .28); }`);
};
const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _c3 = new THREE.Color();
const hsh = (a, b) => { const v = Math.sin(a * 12.99 + b * 78.2) * 43758.5; return v - Math.floor(v); };

const NB = 11, NS = 7;
export class Rat {
  constructor(look = {}, { fur = false, shadow = true } = {}) {
    this.root = new THREE.Group(); this.fur = fur; this.shadow = shadow;
    this.t = Math.random() * 10; this.phase = 0; this.stand = 0; this.wantStand = 0; this.speed = 0; this.teeth = 0.15; this.blink = 2; this.air = 0; this.climb = 0; this.squash = 0; this.faint = 0; this.chew = 0; this.lean = 0; this.lookY = 0; this.arms = 0;
    this.setLook(look);
  }
  setLook(l) {
    const L = this.look = { ...defaultLook(), ...l };
    this.root.traverse((o) => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); this.root.clear();
    const fat = lerp(0.82, 1.5, L.chonk), cF = new THREE.Color(L.fur), cB = new THREE.Color(L.belly), pat = L.pattern;
    const white = new THREE.Color('#f3ece2');
    const body = (c, t, sy, cx) => {
      c.copy(cF); if (pat === 'hooded') c.copy(t > 0.68 || (sy > 0.72 && Math.abs(cx) < 0.6) ? cF : white);
      if (pat === 'patches' && hsh(Math.floor(t * 5), Math.floor((cx + sy) * 2.2)) > 0.55) c.copy(white);
      if (pat === 'stripe' && sy > 0.86) c.copy(_c1.copy(cF).multiplyScalar(0.35));
      if (sy < -0.32) c.lerp(cB, clamp((-0.32 - sy) * 4, 0, 1)); c.multiplyScalar(0.9 + hsh(t * 40, cx * 9) * 0.14);
    };
    const head = (c, t, sy, cx) => {
      c.copy(cF); if (pat === 'mask' && t > 0.36 && t < 0.62 && sy > -0.2) c.copy(_c1.copy(cF).multiplyScalar(0.3));
      if (pat === 'stripe' && sy > 0.86) c.copy(_c1.copy(cF).multiplyScalar(0.35));
      if (pat === 'patches' && t < 0.5 && cx > 0.2) c.copy(white);
      if (t > 0.7) c.lerp(cB, (t - 0.7) * 1.6); if (sy < -0.35) c.lerp(cB, clamp((-0.35 - sy) * 4, 0, 1));
    };
    // fur is short around the eyes, nose and mouth
    const furl = (g, hd) => { const P = g.attributes.position, a = new Float32Array(P.count); for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)), y = P.getY(i), z = P.getZ(i); a[i] = hd ? clamp((Math.hypot(x - 0.15, y - 0.095, (z - 0.13) * 0.9) - 0.075) * 9, 0.02, 0.8) * clamp((0.36 - z) * 5, 0.05, 1) : 1; } g.setAttribute('furl', new THREE.BufferAttribute(a, 1)); return g; };
    const mesh = (g, m, p, shell) => { const o = new THREE.Mesh(g, m); o.castShadow = this.shadow; p.add(o); if (shell && this.fur) { const s = new THREE.InstancedMesh(g, shellMat, SHELLS); const I = new THREE.Matrix4(); for (let i = 0; i < SHELLS; i++) s.setMatrixAt(i, I); s.receiveShadow = true; s.frustumCulled = false; p.add(s); } return o; };
    // body pivots at the hips so he can stand up
    const hip = this.hip = new THREE.Group(); hip.position.set(0, 0.3, -0.24); this.root.add(hip);
    const torso = this.torso = new THREE.Group(); hip.add(torso);
    const f = fat, tg = loft([[-0.31, 0.0, 0.02, 0.02], [-0.27, 0.01, 0.13 * f, 0.13], [-0.14, 0.02, 0.235 * f, 0.225 * f ** 0.6], [0.05, 0.03, 0.27 * f, 0.25 * f ** 0.6], [0.25, 0.04, 0.23 * f, 0.215 * f ** 0.5], [0.42, 0.06, 0.175 * f ** 0.5, 0.17], [0.55, 0.08, 0.12, 0.12], [0.6, 0.08, 0.02, 0.02]], 20, 3, body);
    mesh(furl(tg), furMat, torso, true);
    // head
    const hd = this.head = new THREE.Group(); hd.position.set(0, 0.13, 0.52); torso.add(hd);
    const sn = lerp(0.85, 1.25, L.snout), jw = lerp(1, 1.12, L.chonk);
    const hg = loft([[-0.17, 0.0, 0.02, 0.02], [-0.13, 0.01, 0.13 * jw, 0.13], [0.0, 0.03, 0.205 * jw, 0.19], [0.12, 0.02, 0.185 * jw, 0.165], [0.12 + 0.13 * sn, -0.02, 0.115, 0.105], [0.12 + 0.24 * sn, -0.035, 0.066, 0.062], [0.12 + 0.285 * sn, -0.035, 0.035, 0.035], [0.12 + 0.3 * sn, -0.035, 0.005, 0.005]], 18, 3, head);
    mesh(furl(hg, true), furMat, hd, true);
    const tipZ = 0.12 + 0.295 * sn, sph = (r, s = 14) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7));
    const nose = this.nose = mesh(sph(0.036), new THREE.MeshStandardMaterial({ color: '#f07a8c', roughness: 0.2 }), hd); nose.position.set(0, -0.012, tipZ); nose.scale.set(1.15, 0.85, 0.8);
    // eyes: glossy, with a proper catch light and lids
    this.eyes = []; const eyeM = new THREE.MeshPhysicalMaterial({ color: L.eyes, roughness: 0.04, clearcoat: 1 }), hi = new THREE.MeshBasicMaterial({ color: '#fff' }), lidM = rim(new THREE.MeshStandardMaterial({ color: pat === 'mask' ? _c2.copy(cF).multiplyScalar(0.3) : cF, roughness: 0.95 }), 0.4);
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.146 * jw, 0.1, 0.128); e.rotation.y = s * 0.75; hd.add(e);
      const b = mesh(sph(0.068, 18), eyeM, e); b.scale.z = 0.8; const h = mesh(sph(0.017, 8), hi, e); h.position.set(-s * 0.02, 0.028, 0.046); h.castShadow = false; const h2 = mesh(sph(0.008, 6), hi, e); h2.position.set(s * 0.018, -0.02, 0.052); h2.castShadow = false;
      const lid = mesh(new THREE.SphereGeometry(0.073, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), lidM, e); lid.scale.z = 0.86; lid.rotation.x = -0.75; this.eyes.push(lid);
    }
    // ears
    this.ears = []; const er = lerp(0.1, 0.25, L.ear);
    for (const s of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(s * 0.135, 0.155, -0.015); e.rotation.set(-0.15, s * 0.45, -s * 0.42); hd.add(e);
      const og = new THREE.SphereGeometry(er, 18, 12); og.scale(0.92, 1.05, 0.22); og.translate(0, er * 0.85, 0); const o = mesh(og, new THREE.MeshStandardMaterial({ color: cF, roughness: 0.9 }), e); rim(o.material, 0.5);
      const ig = new THREE.SphereGeometry(er * 0.8, 16, 10); ig.scale(0.9, 1.05, 0.16); ig.translate(0, er * 0.84, er * 0.13); mesh(ig, skinMat, e).castShadow = false; e.userData.r = e.rotation.clone(); this.ears.push(e);
    }
    // teeth, lengthened by neglect
    this.teethG = new THREE.Group(); this.teethG.position.set(0, -0.075, tipZ - 0.065); hd.add(this.teethG);
    for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(0.026, 0.08, 0.014); g.translate(s * 0.0145, -0.04, 0); mesh(g, toothMat, this.teethG); }
    // whiskers
    const wp = []; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = -0.02 + i * 0.012; wp.push(s * 0.05, y, tipZ - 0.05, s * (0.2 + i * 0.02), y + (i - 1.5) * 0.045, tipZ - 0.02 - i * 0.02); wp.push(s * (0.2 + i * 0.02), y + (i - 1.5) * 0.045, tipZ - 0.02 - i * 0.02, s * (0.3 + i * 0.015), y + (i - 1.8) * 0.075, tipZ - 0.07 - i * 0.03); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); this.whisk = new THREE.LineSegments(wg, whiskMat); hd.add(this.whisk);
    // legs
    const leg = (p, x, y, z, r, len, foot) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); const lg = loft([[0.06, 0, r, r], [0, 0, r * 1.25, r * 1.3], [-len * 0.6, 0, r * 0.62, r * 0.62], [-len, 0, r * 0.42, r * 0.42]], 10, 2, (c) => c.copy(pat === 'socks' ? white : pat === 'hooded' && foot > 0.1 ? white : cF)); lg.rotateX(-Math.PI / 2); mesh(lg, furMat, g); const fg = new THREE.SphereGeometry(0.045, 10, 8); fg.scale(0.95, 0.5, foot > 0.1 ? 2.1 : 1.35); fg.translate(0, -len, foot > 0.1 ? 0.05 : 0.025); mesh(fg, skinMat, g); return g; };
    this.fl = [leg(torso, -0.13 * f ** 0.5, 0.0, 0.4, 0.062, 0.29, 0.05), leg(torso, 0.13 * f ** 0.5, 0.0, 0.4, 0.062, 0.29, 0.05)];
    this.hl = [leg(this.root, -0.185 * f ** 0.7, 0.26, -0.22, 0.1, 0.24, 0.2), leg(this.root, 0.185 * f ** 0.7, 0.26, -0.22, 0.1, 0.24, 0.2)];
    // tail: a tube we bend every frame
    const tg2 = new THREE.BufferGeometry(); tg2.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NB + 1) * NS * 3), 3)); tg2.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((NB + 1) * NS * 3), 3));
    const ti = []; for (let i = 0; i < NB; i++) for (let a = 0; a < NS; a++) { const b = (a + 1) % NS, p = i * NS; ti.push(p + a, p + NS + a, p + b, p + b, p + NS + a, p + NS + b); } tg2.setIndex(ti);
    this.tail = mesh(tg2, skinMat, this.root); this.tail.frustumCulled = false; this.tailLen = lerp(0.55, 1.35, L.tail);
    this.dress(L); this.pose(0);
  }
  dress(L) {
    const put = (b, parent, x = 0, y = 0, z = 0) => { const g = b.build(); g.position.set(x, y, z); parent.add(g); return g; };
    const b = new Builder(), hd = this.head, hy = 0.19, hz = 0.0; this.spin = null;
    switch (L.hat) {
      case 'cap': b.cyl(0.13, 0.05, '#d8352f', 0, 0, 0, { mat: MAT.metal, seg: 21 }).cyl(0.145, 0.02, '#e9c24b', 0, 0, 0, { mat: MAT.metal, seg: 21 }); break;
      case 'party': b.cone(0.11, 0.28, '#ff5fa2', 0, 0, 0).torus(0.075, 0.012, '#ffd23f', 0, 0.09, 0, { rx: Math.PI / 2 }).torus(0.045, 0.012, '#4ad6c0', 0, 0.17, 0, { rx: Math.PI / 2 }).ball(0.035, '#fff', 0, 0.29, 0, { mat: MAT.fabric }); break;
      case 'thimble': b.cyl(0.14, 0.19, '#cfd6de', 0, -0.02, 0, { rt: 0.1, mat: MAT.metal }).torus(0.142, 0.016, '#e9edf2', 0, -0.01, 0, { rx: Math.PI / 2, mat: MAT.metal }).ball(0.1, '#cfd6de', 0, 0.165, 0, { sy: 0.4, mat: MAT.metal }); break;
      case 'beanie': b.ball(0.165, '#3f8fd2', 0, 0.01, 0, { mat: MAT.fabric, sy: 0.95 }).torus(0.155, 0.032, '#f4f0e6', 0, 0.0, 0, { rx: Math.PI / 2, mat: MAT.fabric }).ball(0.05, '#f4f0e6', 0, 0.18, 0, { mat: MAT.fabric }); break;
      case 'cone': b.box(0.32, 0.03, 0.32, '#ff6a1a', 0, 0, 0).cone(0.12, 0.36, '#ff6a1a', 0, 0.02, 0).cyl(0.086, 0.07, '#fff', 0, 0.12, 0, { rt: 0.063 }); break;
      case 'chef': b.cyl(0.13, 0.13, '#ffffff', 0, 0, 0, { mat: MAT.fabric }); for (let i = 0; i < 6; i++) b.ball(0.085, '#ffffff', Math.cos(i) * 0.09, 0.18, Math.sin(i) * 0.09, { mat: MAT.fabric }); b.ball(0.11, '#fff', 0, 0.21, 0, { mat: MAT.fabric }); break;
      case 'top': b.cyl(0.21, 0.02, '#1d1a24', 0, 0, 0, { mat: MAT.fabric }).cyl(0.125, 0.25, '#1d1a24', 0, 0.01, 0, { rt: 0.145, mat: MAT.fabric }).cyl(0.13, 0.05, '#d8352f', 0, 0.02, 0); break;
      case 'propeller': b.ball(0.15, '#f04a3a', 0, 0, 0, { sy: 0.8 }).torus(0.148, 0.02, '#ffd23f', 0, 0, 0, { rx: Math.PI / 2 }).cyl(0.012, 0.09, '#ddd', 0, 0.11, 0); { const p = new Builder(); p.box(0.4, 0.012, 0.06, '#36b7e8', 0, 0, 0, { rx: 0.2 }); this.spin = put(p, hd, 0, hy + 0.2, hz); } break;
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
    if (f.parts.length) put(f, hd);
    const n = new Builder(), ny = 0.08, nz = 0.45;
    if (L.neck === 'bow') { for (const s of [-1, 1]) n.cone(0.075, 0.13, '#e0342f', s * 0.068, ny - 0.21, nz + 0.07, { rz: s * Math.PI / 2, mat: MAT.fabric }); n.ball(0.035, '#a81f1c', 0, ny - 0.15, nz + 0.07); }
    if (L.neck === 'tie') n.torus(0.15, 0.022, '#f4f0e6', 0, ny, nz, { rx: 0.15, mat: MAT.fabric }).box(0.07, 0.05, 0.04, '#2456a8', 0, ny - 0.19, nz + 0.03).box(0.09, 0.03, 0.28, '#2456a8', 0, ny - 0.24, nz - 0.13, { mat: MAT.fabric });
    if (L.neck === 'scarf') n.torus(0.165, 0.055, '#d8432f', 0, ny, nz, { rx: 0.15, mat: MAT.fabric }).box(0.1, 0.04, 0.3, '#d8432f', 0.13, ny - 0.03, nz - 0.2, { rz: -0.9, mat: MAT.fabric });
    if (L.neck === 'chain') { n.torus(0.175, 0.018, '#f0b92e', 0, ny - 0.01, nz, { rx: 0.2, mat: MAT.metal }).cyl(0.06, 0.02, '#f0b92e', 0, ny - 0.22, nz + 0.04, { rx: 1.2, mat: MAT.metal }); }
    if (L.neck === 'cape') { n.torus(0.16, 0.025, '#e0342f', 0, ny, nz, { rx: 0.15, mat: MAT.fabric }).box(0.44, 0.025, 0.62, '#e0342f', 0, ny + 0.17, nz - 0.36, { rx: -0.12, mat: MAT.fabric }); }
    if (n.parts.length) put(n, this.torso);
    // rider scaffold for scooters and rafts is added by levels
  }
  // Animate. `speed` in units/s on the ground.
  pose(dt) {
    const T = (this.t += dt), run = clamp(this.speed / 5, 0, 1.6);
    this.phase += dt * (4 + this.speed * 2.3) * (run > 0.03 ? 1 : 0); const ph = this.phase, air = this.air;
    this.stand = damp(this.stand, this.wantStand, 7, dt); const st = this.stand;
    this.squash = damp(this.squash, 0, 9, dt); this.chew = Math.max(0, this.chew - dt); this.faintA = damp(this.faintA || 0, this.faint ? 1 : 0, 9, dt);
    const g = Math.min(run, 1) * (1 - air);
    this.hip.position.y = 0.3 + Math.abs(Math.sin(ph)) * 0.05 * g + Math.sin(T * 2.2) * 0.006;
    this.hip.rotation.x = -st * 1.15 + Math.sin(ph * 1) * 0.11 * g - air * 0.12;
    this.torso.scale.set(1 + this.squash * 0.25, 1 - this.squash * 0.3 + Math.sin(T * 5) * 0.008, 1);
    this.head.rotation.x = st * 1.0 - Math.sin(ph + 0.5) * 0.09 * g + (this.chew > 0 ? Math.sin(T * 45) * 0.13 : 0) + air * 0.1;
    this.head.rotation.y = damp(this.head.rotation.y, this.lookY + (run < 0.05 ? Math.sin(T * 0.7) * Math.sin(T * 0.31) * 0.5 : 0), 6, dt);
    this.head.rotation.z = Math.sin(T * 0.9) * 0.04 * (1 - g);
    const sw = (o) => Math.sin(ph + o) * 0.95 * g;
    this.fl[0].rotation.x = lerp(sw(0), -1.15 + this.arms * Math.sin(T * 9) * 0.6, Math.max(st, 0)) - air * 0.9; this.fl[1].rotation.x = lerp(sw(0.6), -1.15 - this.arms * Math.sin(T * 9) * 0.6, st) - air * 0.9;
    this.hl[0].rotation.x = -sw(2.7) + air * 0.8; this.hl[1].rotation.x = -sw(3.2) + air * 0.8;
    this.nose.scale.y = 0.85 + Math.sin(T * 17) * 0.09 * (Math.sin(T * 1.3) > 0 ? 1 : 0); this.whisk.rotation.y = Math.sin(T * 17) * 0.05;
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 4; const cl = this.blink < 0 || this.faint ? 1 : 0; for (const l of this.eyes) l.rotation.x = damp(l.rotation.x, cl ? 0.75 : -0.75, 40, dt || 1);
    this.ears.forEach((e, i) => { const r = e.userData.r, s = i ? 1 : -1; e.rotation.z = r.z - s * (Math.sin(T * 1.7 + i) * 0.05 + (this.glide ? 0.75 + Math.sin(T * 26) * 0.25 : 0)); e.rotation.x = r.x - run * 0.3 * g; });
    this.teethG.scale.y = 0.45 + this.teeth * 2.4; if (this.spin) this.spin.rotation.y += dt * (3 + run * 25 + air * 20);
    this.root.rotation.z = this.lean + this.faintA * 1.5; // timber
    this.bendTail(T, g, st);
  }
  bendTail(T, g, st) {
    const P = this.tail.geometry.attributes.position, N = this.tail.geometry.attributes.normal, L = this.tailLen / NB; let x = 0, y = lerp(0.3, 0.1, st), z = lerp(-0.5, -0.34, st), yaw = Math.PI, pit = -0.35 + st * 0.2 + this.air * 0.5;
    for (let i = 0; i <= NB; i++) {
      const u = i / NB, r = lerp(0.045, 0.009, u ** 0.8); const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
      for (let a = 0; a < NS; a++) { const th = (a / NS) * 6.2832, c = Math.cos(th), s = Math.sin(th); const nx = cy * c - sy * sp * s, ny = cp * s, nz = -sy * c - cy * sp * s, k = i * NS + a; P.setXYZ(k, x + nx * r, y + ny * r, z + nz * r); N.setXYZ(k, nx, ny, nz); }
      x += sy * cp * L; y += sp * L; z += cy * cp * L; if (y < 0.03) { y = 0.03; pit = Math.max(pit, 0.02); }
      yaw += Math.sin(T * (2 + g * 7) - i * 0.6) * (0.1 + g * 0.09); pit += 0.09 + Math.sin(T * 1.6 - i * 0.4) * 0.05 + g * 0.02;
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  dispose() { this.root.traverse((o) => { o.geometry?.dispose?.(); }); this.root.removeFromParent(); }
}
export const LOOKS = {
  mum: { fur: '#a08d84', pattern: 'solid', chonk: 0.95, ear: 0.6, neck: 'scarf', belly: '#efe3d6' },
  shop: { fur: '#5a4a44', pattern: 'mask', chonk: 0.7, ear: 0.35, face: 'monocle', hat: 'top', belly: '#d9b59a' },
  clem: { fur: '#c9a27a', pattern: 'patches', chonk: 0.2, ear: 0.8, hat: 'thimble' },
  pup: { fur: '#e8b9a8', pattern: 'solid', chonk: 0.6, ear: 0.3, tail: 0.1, snout: 0, belly: '#f3c9cf' },
  love: { fur: '#f1ebe2', pattern: 'solid', chonk: 0.4, ear: 0.7, eyes: '#2f6bd8', neck: 'bow' },
};
export { uberMaterial };
