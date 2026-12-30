import * as THREE from 'three';
import { Player } from '../core/player.js';
import { Brian } from '../world/cast.js';
import { damp, clamp } from '../world/kit.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export class Level {
  constructor(game) { this.g = game; this.deaths = 0; this.coins = 0; this.bonus = 0; this.bonusMax = 0; }
  makePlayer(x, y, z, yaw, o = {}) { const p = this.player = new Player(this.g, this.world, V(x, y, z), yaw); Object.assign(p, { useNerves: false, useNeeds: true }, o); return p; }
  withBrian(x, y, z) { this.brian = new Brian(1); this.world.add(this.brian.root, x, y, z); return this.brian; }
  checkpoint(x, y, z, yaw) { this.player.spawn.set(x, y, z); if (yaw !== undefined) this.player.spawnYaw = yaw; }
  // small bonus cheeses for the second star
  crumb(x, y, z) { this.bonusMax++; return this.world.cheese(x, y, z, () => { this.bonus++; this.g.hint(`Bonus cheese ${this.bonus} of ${this.bonusMax}`); }, 0.7); }
  // glowing scent trail from player to goal while sniffing
  tickSniff(dt) { const p = this.player; if (p.sniffT <= 0 || !this.goal) return; const t = this.goal(); if (!t) return; this.sn = (this.sn || 0) + dt; while (this.sn > 0.022) { this.sn -= 0.022; const u = (this.su = ((this.su || 0) + 0.041) % 1), d = Math.hypot(t.x - p.pos.x, t.z - p.pos.z), k = Math.min(1, 13 / Math.max(d, 0.01)) * u; this.world.fx.burst(p.pos.x + (t.x - p.pos.x) * k, p.pos.y + 0.35 + (t.y - p.pos.y) * k + Math.sin(u * 9 + this.world.time * 4) * 0.25, p.pos.z + (t.z - p.pos.z) * k, ['#ffd23f', '#ff9a1a'], 1, { v: 0.2, up: 0.3, g: 0, s: 0.2, life: 0.9, spread: 0.08 }); } }
  update(dt) { if (this.brian && !this.brianHold) this.brian.follow(this.world, dt, this.player.pos); else this.brian?.update(dt); this.tickSniff(dt); this.tick?.(dt); }
  dispose() { this.player?.dispose(); this.world.dispose(); this.g.camera.up.set(0, 1, 0); }
}
export { damp, clamp, THREE };
