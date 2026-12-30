#!/usr/bin/env python3
"""Mixes src/assets/sfx.mp3 and src/data/sfx.js from CC0 recordings.

Usage: python3 tools/make-sfx.py <free-sfx-library checkout>/sounds <SoundBook checkout>/selected
Sources: github.com/Robj1925/free-sfx-library and github.com/krillinai/SoundBook (see CREDITS.md).
Needs ffmpeg and numpy. The game itself only needs the finished files.
"""
import json, os, subprocess, sys
import numpy as np
SR = 32000
LIB = {}
for root in sys.argv[1:3]:
    for d, _, fs in os.walk(root):
        for f in fs: LIB.setdefault(os.path.splitext(f)[0], os.path.join(d, f)); LIB[os.path.basename(d) + '/' + os.path.splitext(f)[0]] = os.path.join(d, f)
rng = np.random.default_rng(7); cache = {}; used = set()

def raw(name):
    if name not in cache:
        used.add(LIB[name]); b = subprocess.run(['ffmpeg', '-v', 'error', '-i', LIB[name], '-ac', '1', '-ar', str(SR), '-t', '9', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        x = np.frombuffer(b, np.float32).astype(np.float64); e = np.abs(x); on = np.argmax(e > e.max() * 0.04); cache[name] = x[max(0, on - 60):] / (e.max() + 1e-9)
    return cache[name]
def filt(x, lo=0, hi=0):  # gentle 12 dB/oct edges in the frequency domain
    n = len(x) + 2048; S = np.fft.rfft(x, n); f = np.fft.rfftfreq(n, 1 / SR)
    if hi: S /= np.sqrt(1 + (f / hi) ** 4)
    if lo: S *= np.sqrt((f / lo) ** 4 / (1 + (f / lo) ** 4))
    return np.fft.irfft(S, n)[:len(x)]
def L(name, t=0, g=1, r=1, s=0, d=None, lo=0, hi=0, fo=0.03, trem=None):
    x = raw(name)[int(s * SR):]
    if r > 1: x = filt(x, hi=SR * 0.45 / r)
    x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
    if d: x = x[:int(d * SR)]
    x = filt(x, lo, hi) if lo or hi else x.copy(); n = min(len(x), int(fo * SR)); x[-n:] *= np.linspace(1, 0, n) ** 1.5
    a = min(len(x), 48); x[:a] *= np.linspace(0, 1, a)
    if trem: x *= 1 - trem[1] * (0.5 + 0.5 * np.sin(2 * np.pi * trem[0] * np.arange(len(x)) / SR))
    return int(t * SR), g * x / (np.abs(x).max() + 1e-9)
def horn(freqs, d):  # car horns are buzzing metal reeds, so they are the one sound built from scratch
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for f in freqs:
        for k in range(1, 26):
            h = f * k
            if h < 11000: x += np.sin(2 * np.pi * h * t + rng.random() * 6.28 + 0.3 * np.sin(2 * np.pi * 5.1 * t)) * (0.25 + np.exp(-((h - 1500) / 900) ** 2) + 0.7 * np.exp(-((h - 2900) / 700) ** 2)) / k ** 0.35
    x *= np.minimum(1, t / 0.018) * np.minimum(1, (d - t) / 0.05); return 0, filt(x, 250, 4200) / np.abs(x).max()
def mix(layers, wet):
    n = max(t + len(x) for t, x in layers); o = np.zeros(n + int(0.16 * SR))
    for t, x in layers: o[t:t + len(x)] += x
    if wet:  # a little shared room, so sounds from many microphones sit together
        m = int(0.15 * SR); ir = rng.standard_normal(m) * np.exp(-np.arange(m) / (0.035 * SR)); ir /= np.sqrt((ir ** 2).sum()); N = len(o) + m
        o += wet * filt(np.fft.irfft(np.fft.rfft(o, N) * np.fft.rfft(ir, N), N)[:len(o)], 200, 5000)
    return o

# name: (loudness of the loudest 50 ms in dBFS, room, [variants of layers])
R = {
 'coin': (-27, .12, [[L(c, r=1.0 + i * .03, d=.34, hi=8500, fo=.15), L('glass_01', .012, .22, .62, d=.3, fo=.2)] for i, c in enumerate(['H101', 'H116', 'H098', 'H113'])]),
 'cheese': (-18, .15, [[L('eat_01', g=1, hi=6000), L('slime_16', .16, .5), L('jingles_PIZZI08', .22, .75)], [L('eat_04', g=1, hi=6000), L('eat_02', .14, .8), L('jingles_PIZZI16', .24, .75)]]),
 'chew': (-21, .1, [[L(a, hi=6500, d=.3), L(b, .02, .45, 1.2, hi=6000, d=.12)] for a, b in [('eat_01', 'bfh1_wood_breaking_01'), ('eat_02', 'bfh1_wood_breaking_04'), ('eat_03', 'wood_squeak_01'), ('eat_04', 'bfh1_wood_breaking_03')]]),
 'squeak': (-25, .15, [[L(n, s=s, r=r, d=d, lo=500, hi=7000, fo=.07)] for n, s, r, d in [('cute_02', .06, 2.3, .16), ('cute_03', .12, 2.5, .17), ('cute_05', .05, 1.45, .2), ('cute_09', 0, 1.9, .2), ('cute_04', 0, 1.35, .2)]]),
 'voice': (-29, .1, [[L(n, s=s, r=r, d=.24, lo=300, hi=5000, fo=.08)] for n, s, r in [('cute_01', 0, 1.7), ('cute_07', 0, 1.8), ('cute_08', 0, 1.8), ('cute_10', 0, 2.0)]]),
 'brian': (-27, .1, [[L(n, r=r, d=.34, hi=4500, fo=.1)] for n, r in [('cute_01', .95), ('cute_06', 1.0), ('cute_08', 1.0), ('cute_10', .95), ('cute_07', 1.05)]]),
 'scream': (-17, .25, [[L('scream_02', r=1.3, hi=6000, fo=.15)], [L('scream_01', r=1.15, hi=5000, fo=.15)]]),
 'jump': (-28, .08, [[L(a, r=1, hi=5000), L(b, 0, .5, 1.3, d=.16, hi=4500, fo=.08)] for a, b in [('V002', 'cloth2'), ('V003', 'cloth3'), ('V013', 'cloth1')]]),
 'jump2': (-25, .1, [[L('W08', r=1.3, hi=5000), L('cloth4', 0, .5, 1.5, d=.2), L('W22', .06, .8, 1.4, hi=5000)], [L('W05', r=1.3, hi=5000), L('cloth3', 0, .5, 1.6, d=.2), L('W18', .06, .8, 1.5, hi=5000)]]),
 'land': (-24, .08, [[L(a, r=1.15), L(b, 0, .35, 1.1)] for a, b in [('impactSoft_medium_001', 'footstep_carpet_000'), ('impactSoft_medium_003', 'footstep_carpet_001'), ('impactSoft_medium_004', 'footstep_carpet_003')]]),
 'step': (-36, 0, [[L(a, r=1.5, lo=250, hi=4500), L(b, 0, .25, 1.6, d=.03, lo=700, hi=5000, fo=.02)] for a, b in [('footstep_carpet_000', 'chipLay3'), ('footstep_carpet_001', 'diceThrow1'), ('footstep_carpet_003', 'diceThrow4'), ('impactPlank_medium_000', 'footstep_carpet_001')]]),
 'break': (-15, .2, [[L('bfh1_wood_breaking_03', hi=8000), L('bfh1_wood_hit_02', 0, .8), L('bfh1_wood_falling_01', .1, .55)], [L('bfh1_wood_breaking_04', hi=8000), L('impactPlank_medium_001', 0, .9), L('bfh1_wood_falling_02', .12, .6)], [L('bfh1_wood_breaking_01', hi=8000), L('bfh1_wood_hit_03', 0, .9), L('bfh1_wood_falling_01', .08, .55, 1.15)]]),
 'dash': (-21, .1, [[L('W17', r=1.05, hi=5500), L('V013', .03, .7)], [L('W05', r=.95, hi=5500), L('V002', .05, .7)]]),
 'snap': (-13, .2, [[L('Spring Loaded Blade 2', hi=7500, g=.8), L('chop', .015, 1), L('impactWood_heavy_003', .015, 1), L('spring_07', .05, .3, 1.2, d=.3, hi=5000, fo=.2)]]),
 'hurt': (-18, .12, [[L(p, g=1), L(n, .02, .7, r, s=s, d=.26, lo=300, hi=6000, fo=.1)] for p, n, r, s in [('impactPunch_medium_000', 'hurt_03', 2.1, 0), ('impactPunch_medium_002', 'cute_04', 1.3, 0), ('impactPunch_medium_004', 'hurt_05', 1.9, 0)]]),
 'die': (-17, .2, [[L('impactPunch_heavy_000'), L('Fast Drop 2', .1, .75, .85, hi=5000), L('impactSoft_heavy_001', 1.0, .9), L('dropLeather', 1.0, .5)], [L('impactPunch_heavy_003'), L('Flutter Drop', .1, .75, .85, hi=5000), L('impactSoft_heavy_002', 1.12, .9), L('dropLeather', 1.12, .5)]]),
 'win': (-17, .2, [[L('jingles_PIZZI07'), L('jingles_STEEL01', 0, .35)]]),
 'star': (-22, .25, [[L('jingles_STEEL16', r=1.2, d=.5, fo=.25), L('glass_02', 0, .5, .8, fo=.15)]]),
 'buy': (-19, .15, [[L('handleCoins', hi=8000), L('chipsStack1', .16, .7), L('jingles_PIZZI09', .24, .7)], [L('H097', hi=8000), L('chipsStack4', .16, .7), L('jingles_PIZZI08', .24, .7)]]),
 'nope': (-22, .12, [[L('impactPlank_medium_002', r=.85), L('impactPlank_medium_003', .13, 1, .7), L('impactWood_heavy_001', .13, .6, .8)]]),
 'ui': (-27, .05, [[L('plop_01', r=1.0, hi=4500)], [L('plop_01', r=1.12, hi=4500)], [L('plop_02', r=1.1, hi=4500)]]),
 'meow': (-19, .2, [[L('Cat Meows - Food Time ' + n, r=1, d=d, lo=250, hi=7000, fo=.2)] for n, d in [('13', 1.1), ('4', .95), ('12', .8), ('16', .8)]]),
 'purrp': (-26, .1, [[L('Cat Meows - Food Time 16', r=.9, d=.36, lo=200, hi=4500, fo=.12)], [L('Cat Meows - Food Time 12', r=.8, d=.36, lo=200, hi=4500, fo=.12)]]),
 'hiss': (-20, .1, [[L('sfx100v2_air_02', r=.75, hi=6000, fo=.2)]]),
 'swat': (-17, .12, [[L('Swish 2', hi=6000), L('Slap the Melon 2', .07, .9, hi=5000, d=.2)], [L('Swish 4', hi=6000), L('impactPunch_medium_001', .07, 1)], [L('Classic Swish 1', hi=6000), L('Slap the Melon 1', .08, .8, hi=5000, d=.2)]]),
 'stomp': (-12, .22, [[L('impactSoft_heavy_000', r=.8), L('stomp_01', 0, .8, .9), L('slam_02', .005, .35, .8, hi=3000)], [L('impactSoft_heavy_004', r=.75), L('stomp_01', 0, .8, .8), L('slam_04', .005, .35, .8, hi=3000)]]),
 'boom': (-11, .3, [[L('bang_03', r=.75), L('cannon_01', 0, .7, .75, hi=4500), L('bfh1_rock_falling_01', .18, .35, .9)], [L('bang_03', r=.68), L('cannon_04', 0, .7, .8, hi=4500), L('bfh1_rock_breaking_02', .15, .3, .85, hi=6000)]]),
 'horn': (-20, .3, [[horn([415, 523], .42)], [horn([349, 440], .5)], [horn([466], .16), (int(.22 * SR), horn([466], .3)[1])]]),
 'splash': (-19, .15, [[L('40-cc0-water-splash-slime-sfx/' + a, hi=6500), L('bubble_02', .12, .4)] for a in ('splash_02', 'splash_04', 'splash_07')]),
 'laser': (-20, .15, [[L('laserSmall_000', hi=6000, r=.9)], [L('laserSmall_002', hi=6000, r=.9)], [L('laserSmall_003', hi=6000, r=.9)]]),
 'zap': (-19, .1, [[L('Electric2', d=.4, hi=6500, fo=.15), L('impactMetal_light_001', 0, .3)], [L('Electric3', d=.4, hi=6500, fo=.15), L('impactMetal_light_002', 0, .3)]]),
 'door': (-19, .2, [[L('creak2', r=.9, g=.6), L('doorOpen_1', .1, .8), L('doorClose_1', .62, 1)]]),
 'click': (-22, .08, [[L('switch_01', hi=6500)], [L('switch_02', hi=6500)]]),
 'gas': (-17, .12, [[L('2022-09-28 Two Prayers to the Wind Goddess - Farts', r=.8, lo=70, hi=3000, fo=.15)], [L('2022-09-28 Two Prayers to the Wind Goddess - More Fart', r=.72, lo=70, hi=3000, fo=.15)]]),
 'grow': (-15, .25, [[L('Wobble Rise 2', r=.85, g=.7, hi=4500), L('roar_02', .9, .9, .6), L('creak1', .2, .3, .5), L('bfh1_rock_falling_01', 1.2, .5, .7), L('impactSoft_heavy_003', 1.65, 1, .8)]]),
 'whoosh': (-19, .2, [[L('sfx100v2_air_01', r=.8, d=1.2, hi=2200, fo=.5), L('Twirl 3', 0, .6, .8, hi=3500, d=1.2, fo=.4)]]),
 'fall': (-20, .2, [[L('Wobble Fall', r=1.25, hi=5000)]]),
 'glass': (-15, .2, [[L('bfh1_glass_breaking_06', hi=8000), L('bfh1_glass_falling_02', .12, .6, hi=8000)], [L('bfh1_glass_breaking_04', hi=8000), L('bfh1_glass_falling_01', .2, .6, hi=8000)]]),
 'heart': (-17, 0, [[L('impactSoft_heavy_003', g=1), L('impactSoft_heavy_000', .2, .7, .9)]]),
 'warn': (-22, .15, [[L('impactBell_heavy_003', r=1.9, d=.2, fo=.12), L('impactBell_heavy_003', .15, 1, 1.9, d=.3, fo=.2)]]),
 'coo': (-24, .15, [[L('ooh', 0, .7, 1.5, hi=1800, trem=(24, .6)), L('ooh', .17, 1, 1.15, hi=1800, trem=(24, .7), fo=.1), L('ooh', .46, .8, 1.3, hi=1800, trem=(24, .6), fo=.1)]]),
 'page': (-25, .06, [[L('bookFlip1', hi=7000)], [L('bookFlip3', hi=7000)], [L('B009', hi=7000)]]),
 'trip': (-19, .3, [[L('Drunk 2', d=1.7, g=.8, hi=4500, fo=.4), L('bubble_01', .3, .6, .8), L('bubble_01', .9, .5, 1.2), L('bubble_03', 1.3, .4)]]),
 'chatter': (-26, .05, [[L('Ratchet Muted 1', r=1.6, d=.35, hi=6000, fo=.05)], [L('Ratchet Muted 3', r=1.6, d=.35, hi=6000, fo=.05)]]),
}
GAP = 0.2; out = [np.zeros(int(GAP * SR))]; pos = GAP; index = {}
for name, (db, wet, vs) in R.items():
    index[name] = []
    for layers in vs:
        x = mix(layers, wet); x = filt(x, 45); w = int(.05 * SR); rms = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same')); quiet = np.where(rms > rms.max() * 0.012)[0]; x = x[:quiet[-1] + 1]; f = min(len(x), int(.02 * SR)); x[-f:] *= np.linspace(1, 0, f)
        x *= 10 ** (db / 20) / rms.max(); k = .85; x = np.where(np.abs(x) > k * .7, np.sign(x) * (k * .7 + k * .3 * np.tanh((np.abs(x) - k * .7) / (k * .3))), x)
        index[name].append([round(pos, 4), round(len(x) / SR, 3)]); pad = int(np.ceil((len(x) / SR + GAP) * 100) / 100 * SR) - len(x); out += [x, np.zeros(pad)]; pos += (len(x) + pad) / SR
a = np.concatenate(out); here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', os.path.join(here, 'src/assets/sfx.mp3')], input=a.astype(np.float32).tobytes(), check=True)
open(os.path.join(here, 'src/data/sfx.js'), 'w').write('// Written by tools/make-sfx.py: where each take sits in src/assets/sfx.mp3, as [start, length] in seconds.\nexport const TAKES = ' + json.dumps(index).replace('], "', '],\n  "').replace('{"', '{\n  "', 1).replace(']]}', ']],\n}') + ';\n')
print(f'{pos:.1f} s, {sum(map(len, index.values()))} takes of {len(index)} sounds, {os.path.getsize(os.path.join(here, "src/assets/sfx.mp3")) // 1024} KB')
