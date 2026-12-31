// Household props shared by the indoor chapters. Sizes are rat-relative: a counter is nine rats tall.
import { MAT, sign, rng } from '../world/kit.js';
import { model } from '../world/models.js';
// A scanned object, scaled to a height, with a matching solid box.
export function put(w, name, x, y, z, h, { ry = 0, solid = 1, shrink = 0.92, tint, cast } = {}) { const g = model(name, { tint, cast }), [a, b, c] = g.userData.size, s = h / b; g.scale.setScalar(s); g.rotation.y = ry; w.add(g, x, y, z); if (solid) w.col(a * s * shrink, h * shrink, c * s * shrink, x, y, z, { ry }); return g; }
export function chair(w, x, z, ry = 0, c = '#c98a4a', cush = '#f2402f') {
  const co = Math.cos(ry), s = Math.sin(ry), P = (a, d) => [x + a * co + d * s, z - a * s + d * co]; for (const a of [-1.9, 1.9]) for (const d of [-1.9, 1.9]) { const [px, pz] = P(a, d); w.cyl(0.26, d < 0 ? 10.5 : 4.4, c, px, 0, pz, { mat: MAT.wood }); }
  w.box(4.6, 0.45, 4.6, c, x, 4.4, z, { ry, mat: MAT.wood }); const b = P(0, 0); w.b.box(4.1, 0.4, 4.1, cush, b[0], 4.8, b[1], { ry, mat: MAT.fabric, r: 0.18 }); w.col(4.1, 0.3, 4.1, x, 4.85, z, { ry }); for (const y of [6.6, 8.2, 9.7]) { const [px, pz] = P(0, -1.9); w.b.box(3.8, 0.6, 0.28, c, px, y, pz, { ry, mat: MAT.wood }); }
}
export function table(w, x, z, W, D, H, c, o = {}) { for (const a of [-1, 1]) for (const d of [-1, 1]) w.cyl(o.leg || 0.5, H, c, x + a * (W / 2 - 1), 0, z + d * (D / 2 - 1), { mat: MAT.wood, rt: (o.leg || 0.5) * 1.25 }); return w.box(W, 0.6, D, o.top || c, x, H, z, { mat: MAT.wood, r: 0.16 }); }
export function books(w, x, y, z, n, along = 'x', seed = 3) { const r = rng(seed), C = ['#e8432f', '#12b3a2', '#3a6fd8', '#ffc928', '#9a57d0', '#f0e2c4', '#2f9b5b']; let u = 0; for (let i = 0; i < n; i++) { const t = 0.4 + r() * 0.5, h = 2.4 + r() * 1.1, lean = r() > 0.88 ? 0.14 : 0; w.b.box(along === 'x' ? t : 1.9, h, along === 'x' ? 1.9 : t, C[Math.floor(r() * C.length)], along === 'x' ? x + u : x, y, along === 'x' ? z : z + u, { mat: MAT.card, r: 0.05, rz: lean }); u += t + 0.03; } return u; }
export function plant(w, x, y, z, s = 1, pot = '#e8623f') { w.cyl(1.1 * s, 1.9 * s, pot, x, y, z, { rt: 1.35 * s, mat: MAT.stone }); const b = w.b; b.cyl(1.2 * s, 0.1, '#3a2418', x, y + 1.85 * s, z, { mat: MAT.dirt }); for (let i = 0; i < 15; i++) { const a = i * 2.4, t = 0.35 + (i % 5) * 0.16; b.ball(0.55 * s, ['#2f9b5b', '#3fbf6a', '#1f7a4a'][i % 3], x + Math.cos(a) * (0.7 + t) * s, y + (2.7 + (i % 4) * 0.6) * s, z + Math.sin(a) * (0.7 + t) * s, { mat: MAT.leaf, sx: 0.5, sy: 0.18, sz: 1.9, ry: -a + Math.PI / 2, rx: -0.6 + t, seg: 10, seg2: 7 }); } }
export function hole(w, x, z, ry) { const b = w.b, dx = Math.sin(ry), dz = Math.cos(ry); b.torus(1.3, 0.2, '#fff0d2', x, 1, z, { ry, mat: MAT.wood }); }
export { MAT, sign, rng };
