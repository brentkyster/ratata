import * as THREE from 'three';
import { Rat } from '../world/rat.js';
import { clamp, damp, angDelta } from '../world/kit.js';

const UP = new THREE.Vector3(0, 1, 0), w0 = (p) => p.w.foes?.list.some((q) => q.on && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 1.9), G = 23, _a = new THREE.Vector3(), _b = new THREE.Vector3();
export class Player {
  constructor(game, world, spawn, yaw = 0) {
    this.g = game; this.w = world; const s = game.save, u = s.up, tr = s.profile?.trait;
    this.rat = new Rat(s.profile?.look, { fur: game.q.fur }); world.scene.add(this.rat.root); this.pos = this.rat.root.position; this.pos.copy(spawn); this.spawn = spawn.clone(); this.spawnYaw = yaw; this.yaw = yaw; this.vel = new THREE.Vector3();
    this.base = 6.2 * (1 + 0.08 * (u.speed || 0)) * (tr === 'anxious' ? 1.08 : 1); this.jumpV = 8.9 * Math.sqrt(1 + 0.09 * (u.jump || 0)); this.maxHp = 3 + (u.hearts || 0) + (tr === 'dramatic' ? 1 : 0); this.hp = this.maxHp; this.magnet = this.magnet0 = 1.5 + 0.9 * (u.magnet || 0); this.jaws = 1 + (u.jaws || 0); this.calm = (1 - 0.2 * (u.calm || 0)) * (tr === 'anxious' ? 1.25 : tr === 'deluded' ? 0.65 : 1);
    this.nerves = 10; this.coy = 0; this.buf = 0; this.jumps = 0; this.dashT = 0; this.dashCd = 0; this.gasCd = 0; this.inv = 0; this.faintT = 0; this.chewCd = 0; this.sniffT = 0; this.idle = 0; this.grounded = true; this.climbing = false; this.dead = false; this.gravity = 1; this.scaleV = 1; this.useNerves = false; this.moveMul = 1; this.stepT = 0; this.boost = 0; this.lock = 0; this.knock = new THREE.Vector3(); this.hits = 0;
    this.cam = { yaw: yaw + Math.PI, pitch: 0.36, dist: 5.4, want: 5.4, pos: new THREE.Vector3(), look: new THREE.Vector3(), snap: true, h: 0.75 }; this.gas = [];
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  tele(p, yaw = this.yaw) { this.pos.copy(p); this.vel.set(0, 0, 0); this.yaw = yaw; this.cam.yaw = yaw + Math.PI; this.cam.snap = true; }
  hurt(n, cause, fx, fz, kb = 7) {
    if (this.dead || this.g.busy) return false; if (this.dashT > 0 || this.graceT > 0) { if (!(this.missT > 0)) { this.missT = 0.9; this.g.closeCall(); } return false; } if (this.inv > 0 || this.g.frenzy > 0) return false; this.g.breakCombo(); this.unhook(); this.inv = 1.5; this.hp -= n; this.hits++; this.g.audio.sfx('hurt'); this.g.shake(0.5); this.g.vibrate(60); if (fx !== undefined) { const dx = this.pos.x - fx, dz = this.pos.z - fz, d = Math.hypot(dx, dz) || 1; this.knock.set((dx / d) * kb, 0, (dz / d) * kb); this.vel.y = 5; this.grounded = false; } this.w.fx.burst(this.pos.x, this.pos.y + 0.5, this.pos.z, ['#7a1a14', '#b9a88c'], 10, { v: 4, up: 4 }); this.g.hud(); this.g.flash('hurt');
    if (this.hp <= 0) { this.dead = true; this.g.die(cause); } return true;
  }
  update(dt) {
    if (this.custom) { this.custom(dt); return; }
    const g = this.g, w = this.w, inp = g.input, p = this.pos, r = this.rat, sc = this.scaleV; for (const k of ['dashCd', 'gasCd', 'inv', 'chewCd', 'buf', 'boost', 'lock', 'graceT', 'missT']) if (this[k] > 0) this[k] -= dt;
    this.camera(dt); let ix = inp.x, iy = inp.y; const can = !g.busy && !this.dead && this.faintT <= 0 && this.lock <= 0; if (!can) ix = iy = 0;
    if (this.faintT > 0) { this.faintT -= dt; if (this.faintT <= 0) { this.nerves = 30; g.hud(); } } r.faint = this.faintT > 0 || this.dead ? 1 : 0;
    const s = Math.sin(this.cam.yaw), c = Math.cos(this.cam.yaw); let dx = -s * iy + c * ix, dz = -c * iy - s * ix; const mag = Math.min(1, Math.hypot(dx, dz)); let sp = this.base * this.moveMul * sc ** 0.6; if (this.boost > 0) sp *= 1.45; if (g.frenzy > 0) sp *= 1.3; if (this.useNeeds && g.save.needs.belly < 12) sp *= 0.82; if (this.nerves > 75 && this.useNerves) sp *= 1.08;
    this.dashN = this.dashN ?? 1; const dm = g.save.ab.dash ? 2 : 1; if (this.dashCd <= 0) this.dashN = dm; if (can && inp.hit('dash') && this.dashN > 0 && this.dashT <= 0) { this.unhook(); this.dashN--; this.dashT = 0.24; this.graceT = 0.32; this.dashCd = 0.85; const y = mag > 0.1 ? Math.atan2(dx, dz) : this.yaw; this.yaw = y; this.dir = [Math.sin(y), Math.cos(y)]; g.audio.sfx('dash'); this.vel.y = Math.max(this.vel.y, 0.5); w.fx.burst(p.x, p.y + 0.2, p.z, '#b8a888', 6, { v: 2, up: 0.6, g: 1, s: 0.22 }); g.smash?.(p, 1.6); }
    if (this.hook) { if (can && inp.hit('jump')) this.buf = 0.14; this.swing(dt, dx, dz); this.after(dt, null); return; }
    if (this.dashT > 0) { this.dashT -= dt; this.vel.x = this.dir[0] * sp * 2.9; this.vel.z = this.dir[1] * sp * 2.9; this.bash(); w.foes?.hit(p.x, p.y, p.z, 0.9); }
    else { const acc = this.grounded ? 14 : 6 * (this.gravity < 0.6 ? 0.5 : 1); this.vel.x = damp(this.vel.x, dx * sp, acc * (this.slip || 1), dt); this.vel.z = damp(this.vel.z, dz * sp, acc * (this.slip || 1), dt); }
    if (mag > 0.08) { this.yaw += angDelta(this.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-13 * dt)); this.idle = 0; } else this.idle += dt;
    // jump: coyote time, buffer, optional second jump
    if (can && inp.hit('jump')) this.buf = 0.14; if (this.grounded) { this.coy = 0.12; this.jumps = 0; } else this.coy -= dt;
    if (this.buf > 0 && (this.coy > 0 || this.climbing)) { this.jump(1); if (this.climbing) { this.knock.set((this.wall?.nx || 0) * 4, 0, (this.wall?.nz || 0) * 4); this.climbing = false; this.noClimb = 0.25; } } else if (this.buf > 0 && !this.grounded && this.nearH) this.grab(this.nearH); else if (this.buf > 0 && g.save.ab.double && this.jumps < 2 && !this.grounded) { this.jump(0.92); this.jumps = 2; g.audio.sfx('jump2'); w.fx.burst(p.x, p.y, p.z, '#cfc6b4', 5, { v: 2, up: -1, g: 1, s: 0.18 }); }
    if (!inp.down.jump && this.vel.y > 3 && this.rising && !this.climbing) { this.vel.y *= 0.74; this.rising = false; }
    r.glide = g.save.ab.glide && inp.down.jump && this.vel.y < 0 && !this.grounded && can; const grav = G * this.gravity * sc ** 0.5; this.vel.y -= grav * dt * (this.vel.y < 0 ? 1.15 : 1); if (r.glide) this.vel.y = Math.max(this.vel.y, -2.1); this.vel.y = Math.max(this.vel.y, -26 * Math.sqrt(sc));
    this.noClimb = (this.noClimb || 0) - dt; this.knock.multiplyScalar(Math.exp(-5 * dt)); const oldY = p.y;
    p.x += (this.vel.x + this.knock.x) * dt; p.z += (this.vel.z + this.knock.z) * dt; const wall = w.resolve(p, 0.3 * sc, 0.6 * sc, 0.35 * sc); this.wall = wall;
    // rats climb curtains, cables and legs of furniture
    const push = wall && mag > 0.2 && dx * wall.nx + dz * wall.nz < -0.25; this.climbing = !!(push && wall.climb && this.noClimb <= 0 && p.y < wall.top - 0.05); if (this.climbing) { this.vel.y = 4.3 + this.base * 0.12; g.bump('climbed', this.vel.y * dt);  }
    p.y += this.vel.y * dt; if (this.vel.y > 0 && !this.climbing) { const ce = w.ceiling(p.x, p.z, oldY + 0.55 * sc, p.y + 0.62 * sc); if (ce < Infinity) { p.y = ce - 0.62 * sc; this.vel.y = 0; } }
    const gr = w.ground(p.x, p.z, Math.max(oldY, p.y)); const was = this.grounded; this.grounded = false;
    if (p.y <= gr.y + (was && this.vel.y <= 0 ? 0.3 : 0.001) && this.vel.y <= 0.01) { const imp = -this.vel.y; p.y = this.vel.y > -3 && p.y < gr.y ? Math.min(gr.y, damp(p.y, gr.y, 30, dt) + 0.02) : gr.y; if (Math.abs(p.y - gr.y) < 0.03) p.y = gr.y; this.vel.y = 0; this.grounded = true; this.on = gr.on; if (gr.on) { p.x += gr.on.vx * dt; p.z += gr.on.vz * dt; } if (!was && imp > 4) { r.squash = Math.min(1, imp / 14); g.audio.sfx('land', clamp(imp / 12, 0.4, 1.5)); w.fx.burst(p.x, p.y + 0.05, p.z, w.dust || '#a8977a', 5, { v: 2, up: 0.5, g: 0.6, s: 0.2 * sc }); g.level?.onLand?.(imp); } }
    if (p.y < -9) { this.inv = 0; this.hp = 1; this.hurt(1, 'fall'); }
    this.after(dt, wall);
  }
  after(dt, wall) {
    const g = this.g, w = this.w, inp = g.input, p = this.pos, r = this.rat, sc = this.scaleV, can = !g.busy && !this.dead && this.faintT <= 0 && this.lock <= 0; this.findHook();
    if (can && (inp.hit('chew') || (inp.down.chew && this.chewCd <= -0.12 && !this.nearI))) this.act(); if (this.chewCd <= 0) this.chewCd -= dt;
    if (can && inp.hit('sniff')) { this.sniffT = 5; g.audio.sfx('chatter'); g.sniff(); } if (this.sniffT > 0) this.sniffT -= dt;
    if (can && inp.hit('gas')) { if (!g.save.ab.gas) g.hint('Biological Weapon is for sale in the shop.'); else if (this.gasCd <= 0) { this.gasCd = 9; g.audio.sfx('gas'); g.vibrate(120); const cl = { x: p.x, y: p.y, z: p.z, t: 4.5 }; this.gas.push(cl); w.fx.burst(p.x, p.y + 0.5, p.z, ['#a6d64a', '#d6c84a'], 26, { v: 4, up: 1.6, g: 0.4, s: 0.6, life: 2.6 }); } }
    for (const cl of this.gas) { cl.t -= dt; if (Math.random() < dt * 9) w.fx.burst(cl.x, cl.y + 0.4, cl.z, '#a6d64a', 1, { v: 3, up: 0.8, g: 0, s: 0.6, life: 1.6, spread: 1.6 }); } this.gas = this.gas.filter((q) => q.t > 0);
    this.context(); if (this.useNerves && !g.busy) this.tickNerves(dt);
    // animation
    r.speed = this.climbing ? 5 : this.grounded ? this.speed / sc ** 0.6 : 0; r.air = damp(r.air, this.grounded || this.climbing ? 0 : 1, 12, dt); r.wantStand = this.forceStand ?? (this.idle > 2.2 && this.grounded ? 1 : 0); r.teeth = this.teethOverride ?? g.save.needs.teeth / 100; if (this.spin > 0) this.spin -= dt; r.root.rotation.y = this.yaw + (this.spin > 0 ? Math.sin((0.3 - this.spin) / 0.3 * Math.PI) * 2.2 * (r.whipS || 1) : 0); if (g.frenzy > 0) { this.bash(); w.foes?.hit(p.x, p.y, p.z, 1.1); if (Math.random() < dt * 40) w.fx.burst(p.x, p.y + 0.3, p.z, ['#ffb02a', '#ff5a1a'], 1, { v: 0.6, up: 0.8, g: 0, s: 0.3, life: 0.5 }); } this.magnet = this.magnet0 + (g.frenzy > 0 ? 5 : 0); r.climb = damp(r.climb, this.climbing ? 1 : 0, 14, dt); r.root.rotation.x = -r.climb * 1.35; if (this.climbing) { const a = Math.atan2(-wall.nx, -wall.nz); this.yaw += angDelta(this.yaw, a) * 0.2; }
    r.root.visible = !(this.inv > 0 && !this.dead && Math.sin(this.inv * 38) > 0.3); r.pose(dt);
    if (r.speed > 1 && this.grounded) { this.stepT -= dt * r.speed; if (this.stepT <= 0) { this.stepT = 1.5; if (sc > 3) { g.audio.sfx('stomp', 0.4); g.shake(0.12); } else g.audio.sfx('step'); } }
    if (this.idle > 0 && this.idle < 0.02 + dt) this.g.lastMove = 0;
  }
  jump(k) { this.vel.y = this.jumpV * k * this.scaleV ** 0.55 * (this.gravity < 1 ? this.gravity ** 0.35 : 1); this.grounded = false; this.coy = 0; this.buf = 0; this.jumps = 1; this.rising = true; this.g.audio.sfx('jump'); this.g.bump('jumps');  }
  nearest(list, ok) { let b = null, bd = 1e9; for (const c of list) { if (!c.on || (ok && !ok(c))) continue; const d = Math.hypot(c.x - this.pos.x, c.z - this.pos.z), dy = Math.abs(c.y - this.pos.y - 0.3 * this.scaleV); if (d < c.r + (this.scaleV - 1) * 0.8 && dy < 1.5 * this.scaleV + (c.h || 0) && d < bd) { b = c; bd = d; } } return b; }
  context() { this.nearI = this.nearest(this.w.interacts); this.nearC = this.nearI ? null : this.nearest(this.w.chewables); this.g.setPrompt(this.nearI ? this.nearI.label : this.nearC ? this.nearC.label : null, this.nearI || this.nearC); }
  act() {
    const g = this.g; if (this.nearI) { if (this.chewCd > 0) return; this.chewCd = 0.4; const i = this.nearI; g.input.reset(); i.fn(i); return; } if (this.chewCd > 0) return; this.chewCd = 0.28; const c = this.nearC; if (!c || (w0(this) && Math.hypot(c.x - this.pos.x, c.z - this.pos.z) > c.r * 0.9)) return this.whip();
    this.rat.chew = 0.25; g.audio.sfx('chew'); this.yaw = Math.atan2(c.x - this.pos.x, c.z - this.pos.z); this.bite(c, this.jaws);
  }
  // ---- tail: whip things, or swing from hooks ----
  whip() { const g = this.g, p = this.pos, w = this.w, sc = this.scaleV; this.chewCd = 0.34; this.rat.whip = 1; this.rat.whipS = -(this.rat.whipS || 1); this.spin = 0.3; g.audio.sfx('dash', 0.45); let n = w.foes?.hit(p.x, p.y, p.z, 1.9 * sc) || 0; for (const t of w.traps) if (t.state === 0 && Math.hypot(t.bx - p.x, t.bz - p.z) < 2.1 && Math.abs(t.y - p.y) < 1) { t.state = 2; t.t = 5; t.bait.visible = false; g.audio.sfx('snap'); g.bump('traps'); g.combo(1, 'Disarmed'); w.dropCoin(t.bx, t.y, t.bz, 3); n++; } n += g.level?.onWhip?.(p, 2.1) || 0; if (n) { g.shake(0.2); g.vibrate(25); g.hitStop(0.05); } }
  findHook() { this.nearH = null; if (this.grounded) this.lastH = null; if (this.grounded || this.hook || !this.w.hooks.length) { for (const h of this.w.hooks) h.h.material.opacity = 0.3; return; } let bd = 4.6; for (const h of this.w.hooks) { const d = Math.hypot(h.x - this.pos.x, h.y - this.pos.y, h.z - this.pos.z); h.h.material.opacity = 0.3; if (d < bd && this.pos.y < h.y - 0.4 && !(h === this.lastH && this.relT > this.w.time - 2.5)) { bd = d; this.nearH = h; } } if (this.nearH) this.nearH.h.material.opacity = 1; }
  grab(h) { const p = this.pos; this.hook = h; this.hangT = 0; this.ropeL = clamp(Math.hypot(h.x - p.x, h.y - p.y, h.z - p.z), 1.6, 3.4); this.buf = 0; this.vel.multiplyScalar(1.15); if (Math.hypot(this.vel.x, this.vel.z) < 5) { this.vel.x += Math.sin(this.yaw) * 4; this.vel.z += Math.cos(this.yaw) * 4; } this.rat.hang = true; this.g.audio.sfx('swat', 0.5); if (!this.rope) { this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.045, 1, 8), new THREE.MeshStandardMaterial({ color: '#8d6a60', roughness: 0.6 })); this.rope.castShadow = true; this.w.scene.add(this.rope); } this.rope.visible = true; this.g.combo(1, 'Swing'); }
  unhook() { if (!this.hook) return; this.lastH = this.hook; this.relT = this.w.time; this.hook = null; this.rat.hang = false; this.rope.visible = false; }
  swing(dt, dx, dz) {
    const h = this.hook, p = this.pos, v = this.vel, g = this.g; this.climbing = false; if ((this.hangT += dt) > 5) { this.unhook(); this.nearH = null; return; } v.y -= G * this.gravity * dt; v.x += dx * 9 * dt; v.z += dz * 9 * dt; p.addScaledVector(v, dt); const rx = p.x - h.x, ry = p.y + 0.45 - h.y, rz = p.z - h.z, d = Math.hypot(rx, ry, rz) || 1, nx = rx / d, ny = ry / d, nz = rz / d; if (d > this.ropeL) { const k = this.ropeL / d; p.set(h.x + rx * k, h.y + ry * k - 0.45, h.z + rz * k); const vr = v.x * nx + v.y * ny + v.z * nz; if (vr > 0) { v.x -= vr * nx; v.y -= vr * ny; v.z -= vr * nz; } } const sp = v.length(); if (sp > 15) v.multiplyScalar(15 / sp); const wall = this.w.resolve(p, 0.3, 0.6); if (wall) { v.x *= 0.5; v.z *= 0.5; } if (this.speed > 1) this.yaw += angDelta(this.yaw, Math.atan2(v.x, v.z)) * Math.min(1, dt * 8);
    const gy = this.w.ground(p.x, p.z, p.y).y; if (p.y < gy + 0.05) { p.y = gy; this.unhook(); return; } _a.set(h.x, h.y - 0.2, h.z); _b.set(p.x - Math.sin(this.yaw) * 0.2, p.y + 0.55, p.z - Math.cos(this.yaw) * 0.2); this.rope.position.copy(_a).add(_b).multiplyScalar(0.5); this.rope.scale.y = _a.distanceTo(_b); this.rope.quaternion.setFromUnitVectors(UP, _a.sub(_b).normalize());
    if (this.buf > 0) { this.unhook(); v.x *= 1.25; v.z *= 1.25; v.y = Math.max(v.y, 0) + 8.2; this.buf = 0; this.rising = true; this.jumps = 1; g.audio.sfx('jump2'); }
  }
  bite(c, dmg) { const g = this.g; if (c.need && this.jaws < c.need) { g.hint(`Too tough. Needs Jaws level ${c.need - 1}.`); g.audio.sfx('nope'); return; } c.hp -= dmg; g.needs('teeth', -5);  this.w.fx.burst(c.x, c.y, c.z, c.color, 6, { v: 3, up: 3, s: 0.13 * this.scaleV }); if (c.obj) { c.obj.rotation.z = (Math.random() - 0.5) * 0.12; const s = 1 - 0.1 * (1 - c.hp / c.max); c.obj.scale.setScalar(clamp(s, 0.7, 1)); } if (c.hp <= 0) { c.on = false; if (c.obj) c.obj.visible = false; if (c.col) c.col.on = false; g.audio.sfx('break'); g.shake(0.15); g.bump('chewed'); g.combo(1, 'Crunch'); this.w.fx.burst(c.x, c.y, c.z, c.color, 14, { v: 5, up: 4, s: 0.2 * this.scaleV }); if (c.coins) this.w.dropCoin(c.x, c.col?.bot ?? c.y - 0.3, c.z, c.coins); c.fn?.(c); } }
  bash() { for (const c of this.w.chewables) if (c.on && !c.need && c.col && Math.hypot(c.x - this.pos.x, c.z - this.pos.z) < c.r && Math.abs(c.y - this.pos.y) < 1.6) this.bite(c, 99); }
  tickNerves(dt) {
    const p = this.pos; let near = false; for (const c of this.w.colliders) { if (!c.on || c.top < p.y + 0.3 || c.bot > p.y + 0.7) continue; if (this.w.inside(c, p.x, p.z, 0.95)) { near = true; break; } } const b = this.w.bounds; if (b && (p.x - b[0] < 1.3 || b[1] - p.x < 1.3 || p.z - b[2] < 1.3 || b[3] - p.z < 1.3)) near = true; const cov = near || this.w.covered(p.x, p.z, p.y); this.cover = cov; const old = this.nerves;
    this.nerves = clamp(this.nerves + (cov ? -16 : 2.3 * this.calm + (this.scare || 0) * 14) * dt, 0, 100);   if (this.nerves >= 100) { this.nerves = 99; this.faintT = 1.5; this.g.audio.sfx('scream'); this.g.bump('faints'); }
    if (this.nerves > 70) { this.hb = (this.hb || 0) - dt; if (this.hb <= 0) { this.hb = 1.1 - this.nerves / 200; this.g.audio.sfx('heart', 0.8); } }
  }
  camera(dt) {
    const g = this.g, c = this.cam, inp = g.input, sc = this.scaleV; if (this.fixedCam) { this.fixedCam(dt, g.camera); return; }
    const sens = 1; if (!g.busy) { c.yaw -= inp.lookX * sens; c.pitch = clamp(c.pitch + inp.lookY * sens, -0.12, 1.3); c.want = clamp(c.want + inp.zoom, 3.2, 9); }
    // gently swing behind the rat when the player isn't steering the camera
    const since = performance.now() - (inp.dragged || 0); if (since > 900 && this.speed > 1.5 && !g.busy && !this.climbing) { const d = angDelta(c.yaw, this.yaw + Math.PI); if (Math.abs(d) < 2.5) c.yaw += d * Math.min(1, dt * 1.5) * Math.min(1, Math.abs(Math.sin(d)) + 0.2); }
    _a.set(this.pos.x, this.pos.y + c.h * sc, this.pos.z); if (c.snap) { c.look.copy(_a); c.dist = c.want * sc; } c.look.x = damp(c.look.x, _a.x, 18, dt); c.look.z = damp(c.look.z, _a.z, 18, dt); c.look.y = damp(c.look.y, _a.y, 9, dt);
    const cp = Math.cos(c.pitch), D = c.want * sc * (g.portrait ? 1.22 : 1); _b.set(c.look.x + Math.sin(c.yaw) * cp * D, c.look.y + Math.sin(c.pitch) * D, c.look.z + Math.cos(c.yaw) * cp * D); let k = this.camFree ? 1 : this.w.cast(c.look, _b, false); const want = Math.max(0.9 * sc, D * k - 0.35); c.dist = want < c.dist ? damp(c.dist, want, 22, dt) : damp(c.dist, want, 4, dt); if (c.snap) c.dist = want;
    g.camera.position.set(c.look.x + Math.sin(c.yaw) * cp * c.dist, c.look.y + Math.sin(c.pitch) * c.dist, c.look.z + Math.cos(c.yaw) * cp * c.dist); const b = this.w.camBounds || this.w.bounds; if (b) { g.camera.position.x = clamp(g.camera.position.x, b[0] + 0.4, b[1] - 0.4); g.camera.position.z = clamp(g.camera.position.z, b[2] + 0.4, b[3] - 0.4); } g.camera.position.y = Math.max(g.camera.position.y, 0.35); g.camera.up.set(0, 1, 0); g.camera.lookAt(c.look); c.snap = false;
  }
  dispose() { this.rat.dispose(); }
}
Player.prototype.cover0 = function () { return this.w.covered(this.pos.x, this.pos.z, this.pos.y) || this.pos.z > 22; };
