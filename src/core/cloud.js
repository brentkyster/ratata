// Email + password accounts and cloud saves on Firebase's free plan, over its REST API (no 300 KB SDK).
import { firebase } from './cloud.config.js';

const emu = import.meta.env.VITE_FIREBASE_EMULATOR === '1';
const AUTH = (emu ? 'http://127.0.0.1:9099/' : 'https://') + 'identitytoolkit.googleapis.com/v1/accounts';
const TOKEN = (emu ? 'http://127.0.0.1:9099/' : 'https://') + 'securetoken.googleapis.com/v1/token';
const STORE = (emu ? 'http://127.0.0.1:8080' : 'https://firestore.googleapis.com') + '/v1';
const KEY = 'ratata-account';
const MSG = {
  EMAIL_EXISTS: 'That email already has an account. Try signing in.', EMAIL_NOT_FOUND: 'No account with that email.', INVALID_PASSWORD: 'Wrong password.', INVALID_LOGIN_CREDENTIALS: 'Wrong email or password.', INVALID_EMAIL: 'That email does not look right.', MISSING_PASSWORD: 'Type a password.', WEAK_PASSWORD: 'Use at least 6 characters.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes.', USER_DISABLED: 'This account is switched off.', OPERATION_NOT_ALLOWED: 'Email sign-in is not enabled in Firebase yet.',
};
export class Cloud {
  constructor() { this.enabled = !!(firebase.apiKey && firebase.projectId) && !__SINGLE__; this.user = null; this.status = ''; try { this.user = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage blocked */ } }
  keep() { try { if (this.user) localStorage.setItem(KEY, JSON.stringify(this.user)); else localStorage.removeItem(KEY); } catch { /* storage blocked */ } }
  async call(url, body, headers = {}) {
    let r; try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) }); } catch { throw new Error('No connection. Your game is still saved on this device.'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) { const c = (j.error?.message || '').split(' ')[0]; throw Object.assign(new Error(MSG[c] || 'The server said no. Try again in a moment.'), { code: c }); } return j;
  }
  async auth(kind, email, password) { const j = await this.call(`${AUTH}:${kind}?key=${firebase.apiKey}`, { email, password, returnSecureToken: true }); this.user = { uid: j.localId, email: j.email || email, token: j.idToken, refresh: j.refreshToken, exp: Date.now() + j.expiresIn * 1000 - 60000 }; this.keep(); }
  signUp(e, p) { return this.auth('signUp', e, p); }
  signIn(e, p) { return this.auth('signInWithPassword', e, p); }
  reset(email) { return this.call(`${AUTH}:sendOobCode?key=${firebase.apiKey}`, { requestType: 'PASSWORD_RESET', email }); }
  signOut() { this.user = null; this.keep(); }
  async token() { const u = this.user; if (!u) throw new Error('Not signed in.'); if (Date.now() < u.exp) return u.token; const j = await this.call(`${TOKEN}?key=${firebase.apiKey}`, { grant_type: 'refresh_token', refresh_token: u.refresh }); u.token = j.id_token; u.refresh = j.refresh_token; u.exp = Date.now() + j.expires_in * 1000 - 60000; this.keep(); return u.token; }
  get doc() { return `${STORE}/projects/${firebase.projectId}/databases/(default)/documents/saves/${this.user.uid}`; }
  async pull() { const t = await this.token(), r = await fetch(this.doc, { headers: { Authorization: 'Bearer ' + t } }); if (r.status === 404) return null; if (!r.ok) throw new Error('Could not load your online save.'); const f = (await r.json()).fields; return { save: JSON.parse(f.data.stringValue), at: +f.at.integerValue }; }
  async push(save) { const t = await this.token(), at = Date.now(); const r = await fetch(this.doc, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ fields: { data: { stringValue: JSON.stringify(save) }, at: { integerValue: String(at) } } }) }); if (!r.ok) throw new Error('Could not save online.'); return at; }
  // Debounced background save. Failures are retried on the next change.
  queue(save) { if (!this.enabled || !this.user) return; this.next = save; if (this.timer) return; this.timer = setTimeout(async () => { this.timer = null; const s = this.next; try { await this.push(s); this.status = 'ok'; } catch { this.status = 'offline'; } }, 4000); }
}
