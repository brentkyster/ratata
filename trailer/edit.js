// The cut: what plays when, and the Tagalog words on screen. Times in seconds. CAPS words: [text, when it is spoken, highlighted].
import cut from './cut.json' with { type: 'json' };
let at = 0; export const CUTS = cut.map(([id, from, len]) => { const c = { id, from, len, at: +at.toFixed(3) }; at += len; return c; });
const S = Object.fromEntries(CUTS.map((c) => [c.id, c.at])), cap = (a, to, w, right) => ({ at: a - 0.05, to, right, w: w.map(([t, d, k]) => [t, a + d, k]) });
// voice lines: [key, start]
export const VOICE = [['a1_1', 0.12], ['a2_1', 2.95], ['b_1', 5.25], ['c_0', 7.62], ['d_1', 9.12], ['e_2', 10.75], ['f_2', 12.22], ['g_0', 13.95], ['h_0', 16.5], ['k_0', 21.45], ['l_2', 23.12], ['i_0', 25.25], ['j_0', 26.1]];
const V = Object.fromEntries(VOICE.map(([k, t]) => [k[0] + (/\d_/.test(k) ? k[1] : ''), t]));
export const CAPS = [
  cap(V.a1, S.hungry, [['Maliit', 0, 1], ['ka.', 0.64]]), cap(V.a1 + 1.45, S.hunted, [['Gutom', 0, 1], ['ka.', 0.34]]),
  cap(V.a2, S.life, [['At', 0], ['may', 0.3], ['gustong', 0.5], ['kumain', 0.98, 1], ["sa'yo.", 1.5, 1]], 3),
  cap(V.b, S.born, [['Ito', 0], ['ang', 1.15], ['buhay', 1.36, 1], ['ng', 1.7], ['isang', 1.86], ['daga.', 2.12, 1]]),
  cap(V.c, S.cheese, [['Ipinanganak', 0], ['sa', 0.6], ['loob', 0.76], ['ng', 0.98], ['pader.', 1.08, 1]]),
  cap(V.d, S.cat, [['Nagnanakaw', 0], ['ng', 0.96], ['keso.', 1.12, 1]], 1), cap(V.e, S.pizza, [['Tumatakas', 0], ['sa', 0.62], ['pusa.', 0.8, 1]]),
  cap(V.f, S.giant, [['Nagsu-surf', 0], ['sa', 0.74], ['pizza.', 0.98, 1]]), cap(V.g, S.swing, [['Minsan,', 0], ['lumalaki', 1.1], ['nang', 1.52], ['sobra.', 1.7, 1]]),
  cap(V.h, V.h + 0.82, [['Tumalon!', 0, 1]]), cap(V.h + 0.88, V.h + 1.59, [['Mag-dash!', 0, 1]]), cap(V.h + 1.65, S.car - 0.1, [['Huwag', 0], ['kang', 0.2], ['papahuli!', 0.38, 1]]),
  cap(V.k, S.dress, [['Pati', 0], ['sa', 0.36], ['buwan,', 0.5, 1], ['may', 1.1], ['kalaban.', 1.22, 1]]), cap(V.l, S.end, [['Bihisan', 0, 1], ['mo.', 0.48], ['Palakasin', 1.2, 1], ['mo.', 1.5]]),
];
export const FLASH = [S.swing, S.frenzy, S.end], END = { logo: V.i - 0.05, free: V.j, on: V.j + 0.95 };
