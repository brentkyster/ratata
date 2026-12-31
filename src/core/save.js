const KEY = 'ratata-save-v1';
export const fresh = () => ({
  v: 1, profile: null, coins: 0, up: {}, ab: {}, owned: {}, chapters: {}, unlocked: 1, goals: {}, flags: {}, events: [],
  stats: { coinsPicked: 0, coinsEarned: 0, cheese: 0, chewed: 0, deaths: 0, faints: 0, climbed: 0, jumps: 0, traps: 0, shifts: 0, sleeps: 0, stars: 0, roaches: 0, combo: 0, frenzies: 0, dodges: 0, run: 0, runs: 0 },
  needs: { belly: 80, teeth: 20 }, age: 1, gen: 1, ancestors: [], mineAt: 0, daily: '', introSeen: false, tips: {},
  settings: { sfx: 0.9, quality: 'auto', look: 1, shake: true, lang: 'en' },
});
export const defaultLook = () => ({ fur: '#8d8794', belly: '#efe3d6', pattern: 'hooded', eyes: '#1b1420', ear: 0.5, chonk: 0.4, tail: 0.5, snout: 0.5, hat: 'none', face: 'none', neck: 'none' });
export function load() {
  const f = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.v === 1) return { ...f, ...s, stats: { ...f.stats, ...s.stats }, settings: { ...f.settings, ...s.settings }, needs: { ...f.needs, ...s.needs } };
  } catch { /* private mode or blocked storage: play without saving */ }
  return f;
}
export function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export function wipe() { try { localStorage.removeItem(KEY); } catch { /* nothing to wipe */ } }
