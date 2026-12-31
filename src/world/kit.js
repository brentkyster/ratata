// Geometry + material toolkit. Static scenery is merged into one mesh per level and textured in the
// shader (wood grain, brick, fabric, metal...) from a per-vertex material id, so a whole room is ~1 draw call.
import * as THREE from 'three';
import { tex } from './models.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const MAT = { paint: 0, wood: 1, fabric: 2, metal: 3, stone: 4, brick: 5, tile: 6, cheese: 7, leaf: 8, asphalt: 9, planks: 10, gloss: 11, dirt: 12, card: 13, wallpaper: 14, lab: 15, table: 16, velvet: 17, moss: 18, oldbrick: 19 };

let noiseTex;
export function getNoise() {
  if (noiseTex) return noiseTex;
  // tileable value noise, 3 octave mixes in RGB
  const S = 128, data = new Uint8Array(S * S * 4);
  const layer = (n, seed) => { const g = []; for (let i = 0; i < n * n; i++) { const v = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453; g.push(v - Math.floor(v)); }
    return (x, y) => { const fx = (x / S) * n, fy = (y / S) * n, ix = Math.floor(fx), iy = Math.floor(fy), s = (t) => t * t * (3 - 2 * t), u = s(fx - ix), v = s(fy - iy), at = (a, b) => g[(b % n) * n + (a % n)];
      return (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v; }; };
  const a = layer(8, 1), b = layer(16, 2), c = layer(32, 3), d = layer(64, 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4; data[i] = 255 * (a(x, y) * 0.55 + b(x, y) * 0.3 + c(x, y) * 0.15); data[i + 1] = 255 * (b(x, y) * 0.5 + c(x, y) * 0.3 + d(x, y) * 0.2); data[i + 2] = 255 * d(x, y); data[i + 3] = 255;
  }
  noiseTex = new THREE.DataTexture(data, S, S); noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true; noiseTex.anisotropy = 4; noiseTex.needsUpdate = true;
  return noiseTex;
}

let uber; export const shaderFlags = { bump: true };
// Per material: tile size in world units, how much of the level's colour survives, relief, roughness scale.
const LOOK = ['6.,.62,.8,1.', '3.2,.7,.7,.85', '1.5,.72,1.,1.', '3.,.35,.6,1.', '5.,.5,1.,1.', '4.6,.62,1.2,1.', '5.2,.6,1.,.75', '3.4,.8,1.1,.8', '2.6,.7,1.2,1.', '7.,.4,1.,1.', '7.,.62,.9,.7', '4.,.75,.35,1.', '4.5,.6,1.3,1.', '3.,.65,.7,1.', '4.5,.6,1.,1.', '3.4,.5,.9,.7', '5.,.7,.6,.6', '2.4,.8,1.,1.', '4.6,.7,1.3,1.', '5.,.6,1.2,1.'];
export function uberMaterial() {
  if (uber) return uber;
  uber = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  uber.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: getNoise() }; s.uniforms.uCol = { value: tex.color }; s.uniforms.uSurf = { value: tex.surface };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float mat; varying float vMat; varying vec3 vLP; varying vec3 vLN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = mat; vLP = position; vLN = normal;\n#ifdef USE_INSTANCING\nvLP *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2D uNoise; uniform sampler2DArray uCol, uSurf; varying float vMat; varying vec3 vLP; varying vec3 vLN; float gRough = 1., gMetal = 0.; vec2 gN = vec2(0.), gUx, gUy;
      const vec4 LK[20] = vec4[20](${LOOK.map((l) => `vec4(${l})`).join(',')});`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an = abs(vLN), X = dFdx(vLP), Y = dFdy(vLP); vec2 p, a, b; if (an.y > .6) { p = vLP.xz; a = X.xz; b = Y.xz; } else if (an.x > an.z) { p = vLP.zy; a = X.zy; b = Y.zy; } else { p = vLP.xy; a = X.xy; b = Y.xy; }
        int m = int(vMat + .5); vec4 k = LK[m]; vec3 v = diffuseColor.rgb; float l = dot(v, vec3(.2126, .7152, .0722)); v = mix(vec3(l), v, k.y); v = min(v, vec3(.86)) * .9;
        if (m == 10 && an.y > .6) { p = p.yx; a = a.yx; b = b.yx; } vec2 q = p / k.x; gUx = a / k.x; gUy = b / k.x; float L = float(m);
        vec3 t = textureGrad(uCol, vec3(q, L), gUx, gUy).rgb * 2., s = textureGrad(uSurf, vec3(q, L), gUx, gUy).rgb; vec3 n1 = texture2D(uNoise, p * .035).rgb;
        gN = (s.xy * 2. - 1.) * k.z; gRough = s.z * k.w; v *= t * (.86 + n1.r * .3);
        if (m == 3) { gMetal = .9; gRough = s.z + n1.g * .12; v = v * .8 + .06; }
        else if (m == 7) { vec3 g = texture2D(uNoise, p * .16).rgb; float hole = smoothstep(.34, .29, g.r); v *= mix(vec3(1.), vec3(.6, .45, .28), hole); gRough = .42 + s.z * .2; v += vec3(.05, .025, .0); }
        else if (m == 9) { float wet = smoothstep(.53, .64, texture2D(uNoise, p * .021).r); v *= 1. - wet * .5; gRough = mix(gRough, .07, wet); gN *= 1. - wet * .85; }
        diffuseColor.rgb = v; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough, .05, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <normal_fragment_maps>', shaderFlags.bump ? `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), N = normal, r1 = cross(q1, N), r0 = cross(N, q0); vec3 T = r1 * gUx.x + r0 * gUy.x, B = r1 * gUx.y + r0 * gUy.y; float det = max(dot(T, T), dot(B, B)), sc = det == 0. ? 0. : inversesqrt(det); normal = normalize(T * gN.x * sc + B * gN.y * sc + N); }` : '');
  };
  uber.customProgramCacheKey = () => 'uber' + shaderFlags.bump;
  return uber;
}
export function resetUber() { uber?.dispose(); uber = null; }

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3();

// Real paint, cloth and wood are far less vivid than hex codes. Pull every surface colour towards nature.
const _h = {}; export const natural = (c, mat = 0) => { c.getHSL(_h); const cap = [0.42, 0.5, 0.42, 0.2, 0.22, 0.5, 0.3, 0.8, 0.42, 0.14, 0.5, 0.5, 0.45, 0.45, 0.3, 0.12, 0.5, 0.5, 0.4, 0.5][mat] ?? 0.45; const dark = _h.l < 0.3 ? 1 : mat === 7 ? 0.86 : 0.8; return c.setHSL(_h.h, Math.min(_h.s * 0.62, cap), Math.min(0.78, _h.l * dark)); };
export class Builder {
  constructor() { this.parts = []; this.glows = []; }
  // y is the BOTTOM for box/cyl/cone helpers, centre for add().
  add(geo, color, x, y, z, { mat = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, ao = 0.25, glow = false, order } = {}) {
    if (order) _e.set(rx, ry, rz, order); else _e.set(rx, ry, rz, 'YXZ');
    const m = new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(sx, sy, sz));
    (glow ? this.glows : this.parts).push({ geo: geo.index ? geo.toNonIndexed() : geo, m, c: glow ? new THREE.Color(color) : natural(new THREE.Color(color), mat), mat, ao });
    return this;
  }
  box(w, h, d, color, x, y, z, o = {}) {
    const r = Math.min(o.r ?? 0.12, w / 2.05, h / 2.05, d / 2.05);
    const g = r >= 0.05 ? new RoundedBoxGeometry(w, h, d, r > 0.13 ? 2 : 1, r) : new THREE.BoxGeometry(w, h, d);
    return this.add(g, color, x, y + h / 2, z, o);
  }
  cyl(r, h, color, x, y, z, o = {}) { return this.add(new THREE.CylinderGeometry(o.rt ?? r, r, h, o.seg ?? 20, 1, !!o.open), color, x, y + h / 2, z, o); }
  cone(r, h, color, x, y, z, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.seg ?? 18), color, x, y + h / 2, z, o); }
  ball(r, color, x, y, z, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 18, o.seg2 ?? 12), color, x, y, z, o); }
  torus(r, t, color, x, y, z, o = {}) { return this.add(new THREE.TorusGeometry(r, t, 8, o.seg ?? 24, o.arc ?? Math.PI * 2), color, x, y, z, o); }
  lathe(pts, color, x, y, z, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), o.seg ?? 24), color, x, y, z, o); }
  plane(w, d, color, x, y, z, o = {}) { const g = new THREE.PlaneGeometry(w, d, 1, 1); g.rotateX(-Math.PI / 2); return this.add(g, color, x, y, z, { ao: 0, ...o }); }

  static merge(parts) {
    let n = 0; for (const p of parts) n += p.geo.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), mat = new Float32Array(n); let k = 0;
    for (const { geo, m, c, mat: mt, ao } of parts) {
      const P = geo.attributes.position, N = geo.attributes.normal; geo.computeBoundingBox(); const b = geo.boundingBox, h = Math.max(1e-4, b.max.y - b.min.y);
      _n3.getNormalMatrix(m);
      for (let i = 0; i < P.count; i++, k++) {
        _v.fromBufferAttribute(P, i); const t = (_v.y - b.min.y) / h, sh = 1 - ao * (1 - t) ** 2;
        _v.applyMatrix4(m); pos[k * 3] = _v.x; pos[k * 3 + 1] = _v.y; pos[k * 3 + 2] = _v.z;
        _v.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); nor[k * 3] = _v.x; nor[k * 3 + 1] = _v.y; nor[k * 3 + 2] = _v.z;
        col[k * 3] = c.r * sh; col[k * 3 + 1] = c.g * sh; col[k * 3 + 2] = c.b * sh; mat[k] = mt;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('mat', new THREE.BufferAttribute(mat, 1));
    return g;
  }
  geometry() { return Builder.merge(this.parts); }
  // Returns a Group holding one lit mesh and one self-lit mesh.
  build({ cast = true, receive = true } = {}) {
    const g = new THREE.Group();
    if (this.parts.length) { const m = new THREE.Mesh(this.geometry(), uberMaterial()); m.castShadow = cast; m.receiveShadow = receive; g.add(m); }
    if (this.glows.length) g.add(new THREE.Mesh(Builder.merge(this.glows), glowMat));
    this.parts = []; this.glows = []; return g;
  }
}
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });

let haloTex;
export function halo(color, size, opacity = 0.6) {
  if (!haloTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); haloTex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s;
}
// Text painted on a plane: shop signs, labels, paperwork.
export function sign(text, { w = 4, h = 1.5, bg = '#fff', fg = '#222', font = 'Anton', size = 0.55, glow = false, align = 'center' } = {}) {
  const c = document.createElement('canvas'), px = 256; c.width = Math.round((px * w) / Math.max(w, h) * 2); c.height = Math.round((px * h) / Math.max(w, h) * 2);
  const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.fillStyle = fg; x.textAlign = align; x.textBaseline = 'middle'; const lines = String(text).split('\n'); let fs = (c.height * size) / lines.length; x.font = `${fs}px ${font}, sans-serif`;
  const mw = Math.max(...lines.map((l) => x.measureText(l).width)); if (mw > c.width * 0.9) { fs *= (c.width * 0.9) / mw; x.font = `${fs}px ${font}, sans-serif`; }
  lines.forEach((l, i) => x.fillText(l, align === 'left' ? c.width * 0.06 : c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * fs * 1.2));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const M = glow ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial; if (!glow && bg) { x.globalCompositeOperation = 'multiply'; for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(90,70,45,${Math.random() * 0.09})`; x.beginPath(); x.arc(Math.random() * c.width, Math.random() * c.height, Math.random() * 26, 0, 7); x.fill(); } x.fillStyle = 'rgb(214,200,178)'; x.fillRect(0, 0, c.width, c.height); t.needsUpdate = true; }
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new M({ map: t, transparent: !bg }));
}
// Smooth tube through elliptical rings. Used for every animal body part.
export function loft(rings, seg, sub, colorFn) {
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  const R = []; const at = (i) => rings[Math.max(0, Math.min(rings.length - 1, i))];
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sub; j++) { const t = j / sub; R.push([0, 1, 2, 3].map((k) => cr(at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k], t))); }
  R.push(rings[rings.length - 1]);
  const pos = [], col = [], uv = [], idx = [], c = new THREE.Color();
  R.forEach(([z, y, rx, ry], i) => { for (let a = 0; a <= seg; a++) { const th = (a / seg) * Math.PI * 2 - Math.PI / 2, cx = Math.cos(th), sy = Math.sin(th); pos.push(cx * Math.max(rx, 0.002), y + sy * Math.max(ry, 0.002), z); uv.push(a / seg, i / (R.length - 1)); if (colorFn) { colorFn(c, i / (R.length - 1), sy, cx, z); col.push(c.r, c.g, c.b); } } });
  const w = seg + 1; for (let i = 0; i < R.length - 1; i++) for (let a = 0; a < seg; a++) { const p = i * w + a; idx.push(p, p + 1, p + w, p + 1, p + w + 1, p + w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (colorFn) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  // weld the seam normals
  const N = g.attributes.normal; for (let i = 0; i < R.length; i++) { const a = i * w, b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angDelta = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
// deterministic random for scenery
export function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
