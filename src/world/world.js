import * as THREE from 'three';
import { Builder, MAT, halo, rand, clamp, glowMat, uberMaterial } from './kit.js';

const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();

// Pooled chunky particles.
class Fx {
  constructor(scene, n = 220) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, g: 9, max: 1 }));
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.92 }), n); this.mesh.frustumCulled = false;
    _m.makeScale(0, 0, 0); for (let i = 0; i < n; i++) { this.mesh.setMatrixAt(i, _m); this.mesh.setColorAt(i, _c.set('#fff')); } scene.add(this.mesh); this.dirty = true;
  }
  burst(x, y, z, color, n = 8, { v = 3, up = 2, s = 0.16, g = 9, life = 0.7, spread = 0.2 } = {}) {
    for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.n, p = this.p[i], a = Math.random() * 6.283, r = Math.random() * v; p.x = x + rand(-spread, spread); p.y = y + rand(-spread, spread); p.z = z + rand(-spread, spread); p.vx = Math.cos(a) * r; p.vz = Math.sin(a) * r; p.vy = up * rand(0.4, 1.2); p.g = g; p.s = s * rand(0.6, 1.4); p.life = p.max = life * rand(0.6, 1.2); this.mesh.setColorAt(i, _c.set(Array.isArray(color) ? color[k % color.length] : color)); }
    this.mesh.instanceColor.needsUpdate = true;
  }
  update(dt) { let any = false; for (let i = 0; i < this.n; i++) { const p = this.p[i]; if (p.life <= 0) continue; any = true; p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = p.life <= 0 ? 0 : p.s * Math.min(1, (p.life / p.max) * 1.8); _m.makeScale(s, s, s).setPosition(p.x, p.y, p.z); this.mesh.setMatrixAt(i, _m); } if (any) this.mesh.instanceMatrix.needsUpdate = true; }
}

export class World {
  constructor(game, o = {}) {
    this.game = game; this.scene = new THREE.Scene(); this.b = new Builder(); this.colliders = []; this.updates = []; this.pickups = []; this.chewables = []; this.interacts = []; this.triggers = []; this.traps = []; this.time = 0;
    const { sky = '#1a2338', fog = [20, 70], hemi = ['#9fb8ff', '#3a2c22', 0.9], sun = ['#ffe2b0', 2.2], dir = [0.5, 1, 0.35], env = 0.35, reach = 22 } = o;
    this.scene.background = new THREE.Color(sky); this.scene.fog = new THREE.Fog(sky, fog[0], fog[1]); this.scene.environment = game.env; this.scene.environmentIntensity = env;
    this.hemi = new THREE.HemisphereLight(...hemi); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(...sun); this.sunDir = new THREE.Vector3(...dir).normalize(); const sh = this.sun.shadow; sh.mapSize.setScalar(game.q.shadow || 512); sh.camera.left = sh.camera.bottom = -reach; sh.camera.right = sh.camera.top = reach; sh.camera.near = 1; sh.camera.far = 110; sh.bias = -0.0006; sh.normalBias = 0.05; sh.radius = 3;
    this.sun.castShadow = game.q.shadow > 0; this.scene.add(this.sun, this.sun.target);
    this.fx = new Fx(this.scene); this.bounds = null;
    this.coinGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18); this.coinGeo.rotateX(Math.PI / 2);
  }
  on(fn) { this.updates.push(fn); return fn; }
  off(fn) { const i = this.updates.indexOf(fn); if (i >= 0) this.updates.splice(i, 1); }
  add(o, x, y, z) { if (x !== undefined) o.position.set(x, y, z); this.scene.add(o); return o; }
  light(color, power, dist, x, y, z, glow = 0) { const l = new THREE.PointLight(color, power, dist, 1.7); l.position.set(x, y, z); this.scene.add(l); if (glow) this.add(halo(color, glow, 0.5), x, y, z); return l; }

  // ---- collision shapes ----
  col(w, h, d, x, y, z, o = {}) { const ry = o.ry || 0; const c = { box: true, x, z, hx: w / 2, hz: d / 2, c: Math.cos(ry), s: Math.sin(ry), bot: y, top: y + h, r: Math.hypot(w, d) / 2, vx: 0, vz: 0, on: true, ...o }; this.colliders.push(c); return c; }
  round(r, h, x, y, z, o = {}) { const c = { box: false, x, z, r, bot: y, top: y + h, vx: 0, vz: 0, on: true, ...o }; this.colliders.push(c); return c; }
  // scenery helpers: draw + collide
  box(w, h, d, color, x, y, z, o = {}) { this.b.box(w, h, d, color, x, y, z, o); return this.col(w, h, d, x, y, z, { ry: o.ry, climb: o.climb, cover: o.cover, see: o.see }); }
  cyl(r, h, color, x, y, z, o = {}) { this.b.cyl(r, h, color, x, y, z, o); return this.round(r, h, x, y, z, { climb: o.climb, cover: o.cover, see: o.see }); }
  finalize(opt) { const g = this.b.build(opt); this.scene.add(g); return g; }

  resolve(p, r, h, step = 0.35) { // push a cylinder out of solids; returns last thing touched
    let hit = null;
    for (const c of this.colliders) {
      if (!c.on || p.y >= c.top - step || p.y + h <= c.bot) continue; const dx = p.x - c.x, dz = p.z - c.z, rr = c.r + r; if (dx * dx + dz * dz > rr * rr) continue;
      if (!c.box) { const d = Math.hypot(dx, dz) || 1e-3, k = rr - d; p.x += (dx / d) * k; p.z += (dz / d) * k; hit = c; c.nx = dx / d; c.nz = dz / d; continue; }
      const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c; const qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz); let ox = lx - qx, oz = lz - qz; let d = Math.hypot(ox, oz), k;
      if (d < 1e-5) { const px = c.hx - Math.abs(lx), pz = c.hz - Math.abs(lz); if (px < pz) { ox = Math.sign(lx) || 1; oz = 0; k = px + r; } else { ox = 0; oz = Math.sign(lz) || 1; k = pz + r; } d = 1; } else { if (d >= r) continue; k = r - d; }
      ox /= d; oz /= d; const nx = ox * c.c + oz * c.s, nz = -ox * c.s + oz * c.c; p.x += nx * k; p.z += nz * k; c.nx = nx; c.nz = nz; hit = c;
    }
    if (this.bounds) { const b = this.bounds; p.x = clamp(p.x, b[0] + r, b[1] - r); p.z = clamp(p.z, b[2] + r, b[3] - r); }
    return hit;
  }
  inside(c, x, z, pad = 0) { const dx = x - c.x, dz = z - c.z; if (!c.box) return dx * dx + dz * dz < (c.r + pad) ** 2; return Math.abs(dx * c.c - dz * c.s) < c.hx + pad && Math.abs(dx * c.s + dz * c.c) < c.hz + pad; }
  ground(x, z, y, pad = 0.12) { let g = this.floorAt ? this.floorAt(x, z) : 0, on = null; for (const c of this.colliders) if (c.on && c.top <= y + 0.36 && c.top > g && this.inside(c, x, z, pad)) { g = c.top; on = c; } return { y: g, on }; }
  ceiling(x, z, y0, y1) { let m = Infinity; for (const c of this.colliders) if (c.on && c.bot >= y0 && c.bot < m && c.bot <= y1 && this.inside(c, x, z, 0.1)) m = c.bot; return m; }
  covered(x, z, y) { return this.ceiling(x, z, y + 0.4, y + 14) < Infinity; }
  // segment test. Returns 0..1 of first hit, 1 if clear.
  cast(a, b, sight = false) {
    let best = 1; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    for (const c of this.colliders) {
      if (!c.on || (sight && c.see)) continue; let t0 = 0, t1 = best; const ox = a.x - c.x, oz = a.z - c.z;
      if (Math.abs(dy) < 1e-6) { if (a.y < c.bot || a.y > c.top) continue; } else { let u = (c.bot - a.y) / dy, v = (c.top - a.y) / dy; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) continue; }
      const cs = c.box ? c.c : 1, sn = c.box ? c.s : 0, hx = c.box ? c.hx : c.r * 0.9, hz = c.box ? c.hz : c.r * 0.9; const lx = ox * cs - oz * sn, lz = ox * sn + oz * cs, ex = dx * cs - dz * sn, ez = dx * sn + dz * cs; let ok = true;
      for (const [o, d, h] of [[lx, ex, hx], [lz, ez, hz]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o) > h) { ok = false; break; } } else { let u = (-h - o) / d, v = (h - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) { ok = false; break; } } }
      if (ok && t0 > 0.001 && t0 < best) best = t0;
    }
    return best;
  }

  // ---- things to collect ----
  coin(x, y, z, value = 1) { this.pickups.push({ kind: 'coin', x, y: y + 0.45, z, value, on: true, ph: Math.random() * 6 }); }
  coinLine(x0, y0, z0, x1, y1, z1, n, arc = 0) { for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1); this.coin(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * arc, z0 + (z1 - z0) * t); } }
  coinRing(x, y, z, r, n) { for (let i = 0; i < n; i++) this.coin(x + Math.cos((i / n) * 6.283) * r, y, z + Math.sin((i / n) * 6.283) * r); }
  item(kind, x, y, z, make, fn, { r = 0.85, spin = true, bob = true, glow } = {}) { const g = make instanceof Builder ? make.build() : make; const h = new THREE.Group(); h.add(g); h.position.set(x, y, z); if (glow) { const s = halo(glow, 2.4, 0.5); s.position.y = 0.4; h.add(s); } this.scene.add(h); const p = { kind, x, y, z, obj: h, on: true, fn, r, spin, bob, ph: Math.random() * 6 }; this.pickups.push(p); return p; }
  cheeseMesh(s = 1) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.62 * s, -0.24 * s); sh.lineTo(0.62 * s, 0.24 * s); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.34 * s, bevelEnabled: true, bevelSize: 0.03 * s, bevelThickness: 0.03 * s, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); g.translate(-0.35 * s, 0, 0); const b = new Builder(); b.add(g, '#ffc22e', 0, 0, 0, { mat: MAT.cheese, ao: 0.3 }); for (const [x, y, z, r] of [[0.0, 0.2, 0.13, 0.05], [0.16, 0.13, 0.2, 0.06], [0.29, 0.24, 0.05, 0.055], [0.31, 0.11, -0.1, 0.045]]) b.ball(r * s, '#c98412', x * s, y * s, z * s, { seg: 10, seg2: 8 }); return b; }
  cheese(x, y, z, cb, s = 1) { const p = this.item('cheese', x, y + 0.15, z, this.cheeseMesh(s), () => { this.game.eatCheese(p); cb?.(p); }, { glow: '#ffb629', r: 0.95 }); return p; }
  buildCoins() {
    const cs = this.pickups.filter((p) => p.kind === 'coin'); if (!cs.length) return; const m = this.coinMesh = new THREE.InstancedMesh(this.coinGeo, new THREE.MeshStandardMaterial({ color: '#ffcf3a', metalness: 0.9, roughness: 0.25, emissive: '#8a4b00', emissiveIntensity: 0.55 }), cs.length + 60); m.frustumCulled = false; m.count = cs.length; m.castShadow = false; this.scene.add(m); this.coins = cs; cs.forEach((c, i) => (c.i = i));
  }
  dropCoin(x, y, z, n = 3) { for (let k = 0; k < n; k++) { const c = { kind: 'coin', x: x + rand(-0.8, 0.8), y: y + 0.5, z: z + rand(-0.8, 0.8), value: 1, on: true, ph: Math.random() * 6 }; if (!this.coinMesh) this.buildCoins0(); let i = this.coins.length; if (i >= this.coinMesh.instanceMatrix.count) { i = this.coins.findIndex((q) => !q.on); if (i < 0) return; this.pickups.splice(this.pickups.indexOf(this.coins[i]), 1); } c.i = i; this.coins[i] = c; this.coinMesh.count = this.coins.length; this.pickups.push(c); } }
  buildCoins0() { this.pickups.push({ kind: 'coin', x: 0, y: -99, z: 0, value: 0, on: true, ph: 0 }); this.buildCoins(); }

  // ---- things to chew ----
  chewable(obj, x, y, z, hp, { r = 1.1, col, coins = 3, color = '#c49a62', fn, need = 0, label = 'Chew', cheese } = {}) { const c = { obj, x, y, z, hp, max: hp, r, col, coins, color, fn, need, label, on: true, cheese }; this.chewables.push(c); return c; }
  crate(x, y, z, s = 1.1, o = {}) { const b = new Builder(); if (o.kind === 'matchbox') { b.box(s * 1.3, s * 0.5, s * 0.85, '#d8432f', 0, 0, 0, { mat: MAT.card }).box(s * 1.32, s * 0.36, s * 0.6, '#ffd23f', 0, s * 0.07, 0, { mat: MAT.card }); } else { b.box(s, s, s, '#b98a54', 0, 0, 0, { mat: MAT.wood, r: 0.04 }); for (const k of [-1, 1]) b.box(s * 1.06, s * 0.14, s * 1.06, '#8f6536', 0, s * 0.43 + k * s * 0.4, 0, { mat: MAT.wood, r: 0.02 }); b.box(s * 0.14, s, s * 1.06, '#8f6536', -s * 0.46, 0, 0, { mat: MAT.wood, r: 0.02 }).box(s * 0.14, s, s * 1.06, '#8f6536', s * 0.46, 0, 0, { mat: MAT.wood, r: 0.02 }); } const g = b.build(); g.rotation.y = o.ry || 0; this.add(g, x, y, z); const h = o.kind === 'matchbox' ? s * 0.5 : s; return this.chewable(g, x, y + h / 2, z, o.hp ?? 2, { r: s * 0.75 + 0.75, col: this.col(s, h, s, x, y, z, { ry: o.ry }), ...o }); }

  trap(x, z, y = 0, ry = 0) {
    const b = new Builder(); b.box(1.3, 0.14, 2.3, '#c79a5e', 0, 0, 0, { mat: MAT.wood, r: 0.04 }).cyl(0.1, 0.95, '#b9c0c8', 0, 0.2, 0, { mat: MAT.metal, seg: 10, rz: Math.PI / 2 }).box(0.42, 0.05, 0.5, '#d9a531', 0, 0.16, 0.62, { mat: MAT.metal, r: 0.02 }); b.parts[1].m.setPosition(0, 0.22, 0); const base = b.build(); base.position.set(x, y, z); base.rotation.y = ry; this.scene.add(base);
    const a = new Builder(); a.box(0.07, 0.07, 1.05, '#d5dbe2', -0.5, 0, -0.52, { mat: MAT.metal, r: 0.02 }).box(0.07, 0.07, 1.05, '#d5dbe2', 0.5, 0, -0.52, { mat: MAT.metal, r: 0.02 }).box(1.07, 0.08, 0.08, '#d5dbe2', 0, 0, -1.04, { mat: MAT.metal, r: 0.02 }); const arm = a.build(); arm.position.set(0, 0.2, 0); base.add(arm);
    const w = this.cheeseMesh(0.5).build(); w.position.set(0, 0.2, 0.62); base.add(w); const t = { x, y, z, ry, base, arm, bait: w, on: true, state: 0, t: 0, bx: x + Math.sin(ry) * 0.62, bz: z + Math.cos(ry) * 0.62 }; this.traps.push(t); return t;
  }
  interact(x, y, z, r, label, fn) { const i = { x, y, z, r, label, fn, on: true }; this.interacts.push(i); return i; }
  trigger(x, z, r, fn, { once = true, y } = {}) { const t = { x, z, r, fn, once, y, on: true }; this.triggers.push(t); return t; }

  update(dt) {
    this.time += dt; const T = this.time, pl = this.game.player, p = pl?.pos;
    if (p) {
      const mag = pl.magnet;
      for (const k of this.pickups) {
        if (!k.on) continue; const dx = p.x - k.x, dy = p.y + 0.4 - k.y, dz = p.z - k.z, d2 = dx * dx + dy * dy + dz * dz;
        if (k.kind === 'coin') { if (d2 < mag * mag && !pl.dead) { const d = Math.sqrt(d2) || 1, s = Math.min(d, (14 + (mag - d) * 6) * dt); k.x += (dx / d) * s; k.y += (dy / d) * s; k.z += (dz / d) * s; if (d < 0.55) { k.on = false; this.game.pickCoin(k); } } }
        else { if (k.bob) k.obj.children[0].position.y = Math.sin(T * 2.5 + k.ph) * 0.12 + 0.1; if (k.spin) k.obj.children[0].rotation.y += dt * 1.6; if (d2 < (k.r + 0.35) ** 2 && !pl.dead && !this.game.busy) { k.on = false; k.obj.visible = false; k.fn(k); } }
      }
      if (this.coinMesh) { for (const c of this.coins) { if (c.on) { _q.setFromEuler(_e.set(0, T * 2.6 + c.x * 0.5 + c.z * 0.5, 0)); _s.setScalar(1.15); _v.set(c.x, c.y + Math.sin(T * 2 + c.ph) * 0.05, c.z); } else { _s.setScalar(0); } _m.compose(_v, _q, _s); this.coinMesh.setMatrixAt(c.i, _m); } this.coinMesh.instanceMatrix.needsUpdate = true; }
      for (const t of this.triggers) if (t.on && (p.x - t.x) ** 2 + (p.z - t.z) ** 2 < t.r * t.r && (t.y === undefined || Math.abs(p.y - t.y) < 1.5) && !pl.dead && !this.game.busy) { if (t.once) t.on = false; t.fn(t); }
      for (const t of this.traps) this.tickTrap(t, dt, p, pl);
    }
    for (const f of [...this.updates]) f(dt, T);
    this.fx.update(dt);
    const c = p || this.focus || _v.set(0, 0, 0); this.sun.target.position.set(Math.round(c.x), c.y || 0, Math.round(c.z)); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 50);
  }
  tickTrap(t, dt, p, pl) {
    if (t.state === 0) { t.arm.rotation.x = 0; const d = Math.hypot(p.x - t.bx, p.z - t.bz); if (d < 0.62 && Math.abs(p.y - t.y) < 0.9) { t.state = 1; t.t = pl.dashT > 0 ? 0.42 : 0.26; this.game.audio.sfx('click'); } else if (d < 3 && Math.random() < dt * 0.5) this.game.think('trap'); }
    else if (t.state === 1) { t.t -= dt; t.arm.rotation.z = Math.sin(t.t * 90) * 0.04; if (t.t <= 0) { t.state = 2; t.t = 5; t.bait.visible = false; this.game.audio.sfx('snap'); this.game.shake(0.35); this.game.bump('traps'); this.fx.burst(t.bx, t.y + 0.3, t.bz, '#e8d9b8', 10); if (Math.hypot(p.x - t.bx, p.z - t.bz) < 0.8 && p.y < t.y + 0.75) pl.hurt(1, 'trap', t.bx, t.bz, 8); else { this.dropCoin(t.bx, t.y, t.bz, 3); } } }
    else { t.arm.rotation.z = 0; t.arm.rotation.x = Math.min(Math.PI * 0.99, t.arm.rotation.x + dt * 40); }
  }
  dispose() { const seen = new Set(); this.scene.traverse((o) => { o.geometry?.dispose?.(); const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) if (m && !seen.has(m) && m !== glowMat && m !== uberMaterial()) { seen.add(m); if (m.map && m.map.image && !m.isSpriteMaterial) m.map.dispose(); } }); this.sun.shadow.map?.dispose(); }
}
