// Geometry + material toolkit. Static scenery is merged into one mesh per level and textured in the
// shader (wood grain, brick, fabric, metal...) from a per-vertex material id, so a whole room is ~1 draw call.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const MAT = { paint: 0, wood: 1, fabric: 2, metal: 3, stone: 4, brick: 5, tile: 6, cheese: 7, leaf: 8, asphalt: 9, planks: 10, gloss: 11, dirt: 12, card: 13, wallpaper: 14, lab: 15 };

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
export function uberMaterial() {
  if (uber) return uber;
  uber = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  uber.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: getNoise() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float mat; varying float vMat; varying vec3 vLP; varying vec3 vLN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = mat; vLP = position; vLN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uNoise; varying float vMat; varying vec3 vLP; varying vec3 vLN; float gRough = 1.; float gMetal = 0.; float gH = 0.;
      float line(float x, float w){ float f = abs(fract(x) - .5); float a = fwidth(x) * 1.2; return smoothstep(.5 - w - a, .5 - w + a, f) * clamp(1.6 - a * 5., 0., 1.); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4371.7); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an = abs(vLN); vec2 p = an.y > .6 ? vLP.xz : (an.x > an.z ? vLP.zy : vLP.xy); int m = int(vMat + .5); vec3 c = diffuseColor.rgb;
        vec3 n1 = texture2D(uNoise, p * .06).rgb; float mott = n1.r - .5;
        if (m == 1) { vec2 q = an.y > .6 ? p.yx : p; vec3 g = texture2D(uNoise, vec2(q.x * .55, q.y * .035) + n1.rg * .06).rgb; float r = sin((q.x * 5. + g.r * 9.) ) * .5 + .5; gH = g.g * .4 + r * .3; c *= .74 + g.g * .42 + r * .12; gRough = .62 + g.g * .2; }
        else if (m == 2) { float w = sin(p.x * 46.) * sin(p.y * 46.); vec3 g = texture2D(uNoise, p * .9).rgb; gH = w * .5 + g.b * .8; c *= .82 + w * .07 + g.g * .3; gRough = 1.; }
        else if (m == 3) { float g = texture2D(uNoise, vec2(p.x * .05, p.y * 2.2)).g; c *= .86 + g * .25; gRough = .28 + g * .2 + n1.r * .1; gMetal = .85; }
        else if (m == 4) { vec3 g = texture2D(uNoise, p * .5).rgb; c *= .74 + g.g * .35 + mott * .35; gH = g.g; gRough = .95; }
        else if (m == 5) { vec2 b = p * vec2(.62, 1.25); b.x += step(1., mod(b.y, 2.)) * .5; float ml = max(line(b.x, .035), line(b.y, .07)); float h = hash(floor(b)); vec3 g = texture2D(uNoise, p * .7).rgb; c = mix(c * (.68 + h * .42 + g.g * .22), vec3(.32, .3, .3), ml); gH = (1. - ml) * 1.6 + g.g * .6; gRough = .95; }
        else if (m == 6) { vec2 b = p * .4; float ml = max(line(b.x, .018), line(b.y, .018)); vec2 id = floor(b); float ck = mod(id.x + id.y, 2.); float h = hash(id); c = mix(c * mix(1., .34 , ck) * (.93 + h * .1 + mott * .18), vec3(.16,.15,.15), ml); gH = (1. - ml) * 1.2; gRough = mix(.24 + n1.g * .3, .95, ml); }
        else if (m == 7) { vec3 g = texture2D(uNoise, p * .16).rgb; float hole = smoothstep(.36, .28, g.r); c = mix(c * (.9 + n1.g * .2), c * vec3(.72, .55, .28), hole); gH = -hole * 2.; gRough = .5; }
        else if (m == 8) { vec3 g = texture2D(uNoise, p * .8).rgb; c *= .6 + g.g * .75; gH = g.g; gRough = .85; }
        else if (m == 9) { vec3 g = texture2D(uNoise, p * 1.7).rgb; vec3 l = texture2D(uNoise, p * .021).rgb; float crack = smoothstep(.012, .0, abs(texture2D(uNoise, p * .045 + .37).r - .5)); float wet = smoothstep(.55, .66, l.r); c *= .82 + g.b * .3 + mott * .3; c *= 1. - crack * .5; c = mix(c, c * .5, wet); gH = g.b * .5 * (1. - wet); gRough = mix(.92, .12, wet); }
        else if (m == 10) { vec2 b = vec2(p.x * .5, p.y * .1); float row = floor(b.x); b.y += hash(vec2(row, 3.)) * 5.; float ml = max(line(p.x * .5, .012), line(b.y, .004)); float h = hash(vec2(row, floor(b.y))); vec3 g = texture2D(uNoise, vec2(p.x * .7 + h * 3., p.y * .04)).rgb; c *= (.66 + h * .34 + g.g * .34); c *= 1. - ml * .75; gH = g.g * .5 - ml * 2.; gRough = .42 + g.g * .35; }
        else if (m == 11) { gRough = .16; }
        else if (m == 12) { vec3 g = texture2D(uNoise, p * .33).rgb; vec3 g2 = texture2D(uNoise, p * 1.3).rgb; c *= .55 + g.g * .55 + g2.b * .3; gH = g.g * 2. + g2.b; gRough = 1.; }
        else if (m == 13) { float g = texture2D(uNoise, p * vec2(.4, 1.4)).g; float cor = sin(p.x * 30.) * .02; c *= .85 + g * .24 + cor; gRough = .95; gH = g * .4; }
        else if (m == 14) { float st = step(.5, fract(p.x * .28)); vec2 d = vec2(p.x * .28 * 2., p.y * .3); d.y += floor(d.x) * .5; float dot_ = smoothstep(.2, .16, length(fract(d) - .5)); c *= mix(1., .86, st) * (.93 + mott * .22); c = mix(c, c * 1.5 + .03, dot_ * .55); gRough = .93; }
        else if (m == 15) { vec2 b = p * .3; float ml = max(line(b.x, .01), line(b.y, .01)); c *= (.95 + mott * .12) * (1. - ml * .35); gRough = .2 + n1.g * .15; }
        else { c *= .94 + mott * .22; gRough = .6 + n1.g * .15; }
        diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough, .05, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <normal_fragment_maps>', shaderFlags.bump ? `{ vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(gH), hy = dFdy(gH); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1); vec3 gr = sign(det) * (hx * r1 + hy * r2); normal = normalize(abs(det) * normal - gr * .02 * clamp(1.4 - length(vViewPosition) * .03, 0., 1.)); }` : '');
  };
  uber.customProgramCacheKey = () => 'uber' + shaderFlags.bump;
  return uber;
}
export function resetUber() { uber?.dispose(); uber = null; }

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3();

export class Builder {
  constructor() { this.parts = []; this.glows = []; }
  // y is the BOTTOM for box/cyl/cone helpers, centre for add().
  add(geo, color, x, y, z, { mat = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, ao = 0.25, glow = false, order } = {}) {
    if (order) _e.set(rx, ry, rz, order); else _e.set(rx, ry, rz, 'YXZ');
    const m = new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(sx, sy, sz));
    (glow ? this.glows : this.parts).push({ geo: geo.index ? geo.toNonIndexed() : geo, m, c: new THREE.Color(color), mat, ao });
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
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

let haloTex;
export function halo(color, size, opacity = 0.6) {
  if (!haloTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); haloTex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s;
}
// Text painted on a plane: shop signs, labels, paperwork.
export function sign(text, { w = 4, h = 1.5, bg = '#fff', fg = '#222', font = 'Chango', size = 0.55, glow = false, align = 'center' } = {}) {
  const c = document.createElement('canvas'), px = 256; c.width = Math.round((px * w) / Math.max(w, h) * 2); c.height = Math.round((px * h) / Math.max(w, h) * 2);
  const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.fillStyle = fg; x.textAlign = align; x.textBaseline = 'middle'; const lines = String(text).split('\n'); let fs = (c.height * size) / lines.length; x.font = `${fs}px ${font}, sans-serif`;
  const mw = Math.max(...lines.map((l) => x.measureText(l).width)); if (mw > c.width * 0.9) { fs *= (c.width * 0.9) / mw; x.font = `${fs}px ${font}, sans-serif`; }
  lines.forEach((l, i) => x.fillText(l, align === 'left' ? c.width * 0.06 : c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * fs * 1.2));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const M = glow ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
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
