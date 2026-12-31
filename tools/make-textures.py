"""Packs CC0 Poly Haven scans into the two texture sheets the game uses, and shrinks the room-light captures.
Usage: python3 -I tools/make-textures.py <folder with *_diff_1k.jpg etc> <folder with .hdr files>
Layers follow MAT in src/world/kit.js. Colour is stored relative to its own average, so the level's tint decides the hue."""
import sys, os, glob
import numpy as np
from PIL import Image
SRC, HDR = sys.argv[1], sys.argv[2]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'assets'); S = 512; COLS = 4
L = ['painted_plaster_wall', 'oak_veneer_01', 'rough_linen', '*brushed', 'white_plaster_02', 'red_brick_03', 'interior_tiles', 'damp_sand', 'leafy_grass', 'asphalt_02', 'laminate_floor_02', '*enamel', 'brown_mud_02', 'scuffed_cement', 'floral_jacquard', 'long_white_tiles', 'wood_table_worn', 'velour_velvet', 'mossy_brick', 'brick_wall_001']
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055)
rs = np.random.RandomState(4)
def load(n, k):
    f = [p for p in glob.glob(f'{SRC}/{n}_{k}*_1k.jpg')][0]; return np.asarray(Image.open(f).convert('RGB').resize((S, S), Image.LANCZOS), np.float64) / 255
def blur(a, w, ax):
    f = np.fft.rfft(a, axis=ax); q = np.fft.rfftfreq(a.shape[ax]) * w; g = np.exp(-(q ** 2) * 6); g = g[:, None] if ax == 0 else g[None]; return np.fft.irfft(f * g, a.shape[ax], axis=ax)
def norm(a): return (a - a.mean()) / a.std()
def synth(kind):
    if kind == '*brushed':
        h = norm(blur(rs.randn(S, S), 160, 1)) * .7 + norm(blur(blur(rs.randn(S, S), 60, 1), 60, 0)) * .5; c = .5 + h * .035; r = .34 + h * .06; dy = np.gradient(h, axis=0) * .02; dx = np.gradient(h, axis=1) * .02
    else:
        h = norm(blur(blur(rs.randn(S, S), 90, 1), 90, 0)); f = norm(blur(blur(rs.randn(S, S), 3, 1), 3, 0)); c = .5 + h * .012; r = .16 + np.clip(h, 0, 3) * .07 + f * .012; dy = np.gradient(h, axis=0) * .03; dx = np.gradient(h, axis=1) * .03
    return np.repeat(c[..., None], 3, 2), np.stack([.5 - dx, .5 + dy, np.clip(r, .03, 1)], 2)
R = (len(L) + COLS - 1) // COLS; A = Image.new('RGB', (S * COLS, S * R)); B = Image.new('RGB', (S * COLS, S * R))
for i, n in enumerate(L):
    if n[0] == '*': c, q = synth(n)
    else:
        a = lin(load(n, 'diff')); m = a.reshape(-1, 3).mean(0); lum = (a @ [.2126, .7152, .0722])[..., None]; rel = a / m; g = lum / lum.mean()
        k = {'leafy_grass': .6, 'mossy_brick': .9, 'red_brick_03': .7, 'brick_wall_001': .9, 'damp_sand': .2}.get(n, .5); c = np.clip((rel * k + g * (1 - k)) * .5 * {'damp_sand': 1}.get(n, 1), 0, 1)
        nn = load(n, 'nor_gl'); q = np.stack([nn[..., 0], nn[..., 1], load(n, 'rough')[..., 0]], 2)
    at = ((i % COLS) * S, (i // COLS) * S); A.paste(Image.fromarray((np.clip(srgb(c), 0, 1) * 255).round().astype(np.uint8)), at); B.paste(Image.fromarray((np.clip(q, 0, 1) * 255).round().astype(np.uint8)), at)
A.save(f'{OUT}/mat-color.webp', quality=76, method=6); B.save(f'{OUT}/mat-surface.webp', quality=80, method=6)
def rgbe(p):
    d = open(p, 'rb').read(); i = d.index(b'\n\n') + 2; j = d.index(b'\n', i); t = d[i:j].split(); h, w = int(t[1]), int(t[3]); b = np.frombuffer(d, np.uint8, offset=j + 1); o = np.zeros((h, 4, w), np.uint8); k = 0
    for y in range(h):
        assert b[k] == 2 and b[k + 1] == 2; k += 4
        for c in range(4):
            x = 0
            while x < w:
                n = int(b[k]); k += 1
                if n > 128: o[y, c, x:x + n - 128] = b[k]; k += 1; x += n - 128
                else: o[y, c, x:x + n] = b[k:k + n]; k += n; x += n
    o = o.transpose(0, 2, 1).astype(np.float64); return o[..., :3] * (2.0 ** (o[..., 3:] - 136))
buf = b''
for n in sys.argv[3:]:
    a = rgbe(f'{HDR}/{n}.hdr'); h, w, _ = a.shape; a = a.reshape(128, h // 128, 256, w // 256, 3).mean((1, 3)); a = a / a.mean() * .5; m = np.maximum(a.max(2), 1e-9); e = np.ceil(np.log2(m)); q = np.concatenate([np.clip(a / 2 ** e[..., None] * 255.99, 0, 255), (e + 128)[..., None]], 2).astype(np.uint8); buf += q.tobytes()
open(f'{OUT}/lights.bin', 'wb').write(buf); print({f: os.path.getsize(f'{OUT}/{f}') for f in ('mat-color.webp', 'mat-surface.webp', 'lights.bin')})
