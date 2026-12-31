// Loads the scanned models, material sheets and light captures. Everything is ready before the first scene.
import * as THREE from 'three';
import packUrl from '../assets/models.bin?url'; import lightsUrl from '../assets/lights.bin?url'; import colUrl from '../assets/mat-color.webp?url'; import surfUrl from '../assets/mat-surface.webp?url';
const skins = import.meta.glob('../assets/skins/*.webp', { eager: true, query: '?url', import: 'default' });

export async function bytes(url) { // works from a server and from the single-file build, where fetch is not allowed
  if (url.startsWith('data:')) { const s = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
  const r = await fetch(url); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer();
}
const image = (url) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('image')); i.src = url; });

const M = {}; export const tex = { size: 512, layers: 20 }; let lights;
export async function loadArt(step, small) {
  const names = Object.keys(skins), [pack, li, col, surf, ...sk] = await Promise.all([bytes(packUrl), bytes(lightsUrl), image(colUrl), image(surfUrl), ...names.map((n) => image(skins[n]))]); step?.(0.6); lights = new Uint8Array(li);
  const S = tex.size = small ? 256 : 512, sheet = (img, srgb) => { const n = tex.layers, d = new Uint8Array(S * S * 4 * n), c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }); const q = img.width / 4; for (let i = 0; i < n; i++) { x.drawImage(img, (i % 4) * q, Math.floor(i / 4) * q, q, q, 0, 0, S, S); d.set(x.getImageData(0, 0, S, S).data, i * S * S * 4); } const t = new THREE.DataArrayTexture(d, S, S, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = small ? 2 : 6; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  tex.color = sheet(col, true); tex.surface = sheet(surf, false); step?.(0.8);
  const hl = new DataView(pack).getUint32(0, true), heads = JSON.parse(new TextDecoder().decode(new Uint8Array(pack, 4, hl))); let o = 4 + hl; const take = (T, n) => { const a = new T(pack, o, n); o += Math.ceil((n * T.BYTES_PER_ELEMENT) / 4) * 4; return a; };
  for (const h of heads) {
    const n = h.n, q = take(Uint16Array, n * 3), uv = take(Uint16Array, n * 2), idx = h.groups.map((k) => take(Uint16Array, k)), nor = take(Int8Array, n * 3), c = take(Uint8Array, n * 3), rm = take(Uint8Array, n * 2), ji = h.bones ? take(Uint8Array, n * 4) : null, jw = h.bones ? take(Uint8Array, n * 4) : null; const p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = h.lo[i % 3] + (q[i] / 65535) * (h.hi[i % 3] - h.lo[i % 3]);
    const A = { position: new THREE.BufferAttribute(p, 3), normal: new THREE.BufferAttribute(nor, 3, true), uv: new THREE.BufferAttribute(uv, 2, true), color: new THREE.BufferAttribute(c, 3, true), rm: new THREE.BufferAttribute(rm, 2, true) }; if (ji) { A.skinIndex = new THREE.BufferAttribute(ji, 4); A.skinWeight = new THREE.BufferAttribute(jw, 4, true); }
    const url = names.findIndex((x) => x.endsWith(`/${h.name}.webp`)), t = new THREE.Texture(sk[url]); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; M[h.name] = { ...h, A, idx, map: t };
  }
  step?.(0.9);
}
export const raw = (name) => M[name];
export function geometry(name, part = 0) { const m = M[name], k = 'g' + part; if (m[k]) return m[k]; const g = new THREE.BufferGeometry(); for (const a in m.A) g.setAttribute(a, m.A[a]); g.setIndex(new THREE.BufferAttribute(m.idx[part], 1)); g.boundingBox = new THREE.Box3(new THREE.Vector3(...m.lo), new THREE.Vector3(...m.hi)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); g.userData.keep = true; return (m[k] = g); }
// every part in one piece, for instancing
export function whole(name) { const m = M[name]; if (m.whole) return m.whole; const g = new THREE.BufferGeometry(); for (const a in m.A) g.setAttribute(a, m.A[a]); const n = m.idx.reduce((a, b) => a + b.length, 0), I = new Uint16Array(n); let o = 0; for (const i of m.idx) { I.set(i, o); o += i.length; } g.setIndex(new THREE.BufferAttribute(I, 1)); g.userData.keep = true; return (m.whole = g); }
// roughness and metalness come from the scan, per vertex
export function skinMaterial(name, tint) { const m = M[name], mk = (o) => { const t = new THREE.MeshStandardMaterial({ map: m.map, vertexColors: true, ...o }); t.userData.keep = !tint; t.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rm; varying vec2 vRm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm = rm;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRm;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(vRm.x, .06) * roughness;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRm.y;'); }; t.customProgramCacheKey = () => 'scan'; return t; }; return tint ? mk({ color: tint }) : (m.mat ||= mk({})); }
// A ready-to-place copy. Parts after the first (wheels) sit in their own groups, on their axles.
export function model(name, { tint, cast = true } = {}) {
  const m = M[name], g = new THREE.Group(), mt = skinMaterial(name, tint); g.userData.wheels = []; const n = m.piv.length;
  for (let i = 0; i < n; i++) { const o = new THREE.Mesh(geometry(name, i), mt); o.castShadow = cast; o.receiveShadow = true; if (i) { const h = new THREE.Group(); h.position.set(...m.piv[i]); o.position.set(...m.piv[i].map((v) => -v)); h.add(o); g.add(h); g.userData.wheels.push(h); } else g.add(o); }
  g.userData.size = [0, 1, 2].map((k) => m.hi[k] - m.lo[k]); return g;
}

// Real rooms and streets, captured as light. Used for reflections and soft light.
const ENV = ['room', 'warm', 'lab', 'street', 'tunnel'], made = {};
export function light(renderer, name) {
  if (made[name]) return made[name]; const i = Math.max(0, ENV.indexOf(name)), W = 256, H = 128, d = new Float32Array(W * H * 4), o = i * W * H * 4; for (let k = 0; k < W * H; k++) { const y = H - 1 - Math.floor(k / W), s = o + (y * W + (k % W)) * 4, e = 2 ** (lights[s + 3] - 136); for (let c = 0; c < 3; c++) d[k * 4 + c] = Math.min(60, lights[s + c] * e); d[k * 4 + 3] = 1; }
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const pm = new THREE.PMREMGenerator(renderer), r = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return (made[name] = r);
}
