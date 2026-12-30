// One input model for keyboard + mouse/trackpad, touch and gamepad.
export class Input {
  constructor(el) {
    this.x = 0; this.y = 0; this.down = {}; this.pressed = {}; this.lookX = 0; this.lookY = 0; this.zoom = 0; this.keys = {}; this.touch = matchMedia('(pointer: coarse)').matches; this.sens = 1; this.joy = null; this.enabled = true;
    this.map = { Space: 'jump', KeyE: 'chew', Enter: 'chew', KeyJ: 'chew', ShiftLeft: 'dash', ShiftRight: 'dash', KeyK: 'dash', KeyQ: 'sniff', KeyF: 'gas', Escape: 'pause', KeyP: 'pause' };
    const typing = (e) => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range';
    addEventListener('keydown', (e) => { if (typing(e)) return; if (this.touch && !this.sawTouch) this.setTouch(false); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !document.querySelector('.sheet')) e.preventDefault(); this.keys[e.code] = true; const a = this.map[e.code]; if (a && !e.repeat) this.press(a); });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; const a = this.map[e.code]; if (a) this.release(a); });
    addEventListener('blur', () => this.reset()); addEventListener('contextmenu', (e) => { if (e.target.closest?.('#game,#touch')) e.preventDefault(); });
    // drag anywhere to look
    let look = null; el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { this.sawTouch = true; this.setTouch(true); } else if (this.touch && !this.sawTouch) this.setTouch(false); if (look) return; look = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } });
    el.addEventListener('pointermove', (e) => { if (!look || e.pointerId !== look.id) return; const k = (e.pointerType === 'touch' ? 0.0062 : 0.0045) * this.sens; this.lookX += (e.clientX - look.x) * k; this.lookY += (e.clientY - look.y) * k; look.x = e.clientX; look.y = e.clientY; this.dragged = performance.now(); });
    const up = (e) => { if (look && e.pointerId === look.id) look = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    // two-finger trackpad swipe / wheel turns the camera too
    el.addEventListener('wheel', (e) => { e.preventDefault(); if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { this.lookX -= e.deltaX * 0.004; this.dragged = performance.now(); } else this.zoom += e.deltaY * 0.004; }, { passive: false });
  }
  setTouch(v) { if (this.touch === v) return; this.touch = v; document.body.classList.toggle('touch', v); this.onmode?.(v); }
  bindTouch(stick, buttons) {
    document.body.classList.toggle('touch', this.touch); const knob = stick.querySelector('i'); let id = null, ox = 0, oy = 0;
    const zone = stick.parentElement; const R = () => stick.offsetWidth * 0.36;
    zone.addEventListener('pointerdown', (e) => { if (id !== null) return; e.preventDefault(); this.sawTouch = true; id = e.pointerId; try { zone.setPointerCapture(id); } catch { /* synthetic */ } const z = zone.getBoundingClientRect(), h = stick.offsetWidth / 2; ox = Math.max(z.left + h, Math.min(z.right - h * 0.6, e.clientX)); oy = Math.max(z.top + h, Math.min(z.bottom - h, e.clientY)); stick.style.left = ox - z.left - h + 'px'; stick.style.top = oy - z.top - h + 'px'; stick.classList.add('on'); move(e); });
    const move = (e) => { if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const r = R(), d = Math.hypot(dx, dy); if (d > r) { dx *= r / d; dy *= r / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, d / r), dz = m < 0.14 ? 0 : (m - 0.14) / 0.86, a = Math.atan2(dy, dx); this.joy = { x: Math.cos(a) * dz, y: -Math.sin(a) * dz }; };
    const end = (e) => { if (e.pointerId !== id) return; id = null; this.joy = null; knob.style.transform = ''; stick.classList.remove('on'); stick.style.left = stick.style.top = ''; };
    zone.addEventListener('pointermove', move); zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    for (const b of buttons) { const a = b.dataset.act; b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.sawTouch = true; b.classList.add('on'); this.press(a); try { b.setPointerCapture(e.pointerId); } catch { /* synthetic */ } }); const u = () => { b.classList.remove('on'); this.release(a); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); }
  }
  press(a) { this.down[a] = true; this.pressed[a] = true; } release(a) { this.down[a] = false; }
  hit(a) { const v = this.pressed[a]; this.pressed[a] = false; return !!v; }
  reset() { this.keys = {}; this.down = {}; this.pressed = {}; this.joy = null; this.x = this.y = 0; }
  poll() {
    const k = this.keys; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0); if (this.joy) { x = this.joy.x; y = this.joy.y; }
    const pads = navigator.getGamepads?.() || []; for (const p of pads) { if (!p?.connected) continue; const [a, b, c, d] = p.axes; if (Math.hypot(a, b) > 0.2) { x = a; y = -b; } if (Math.hypot(c, d) > 0.2) { this.lookX -= c * 0.045; this.lookY += d * 0.03; this.dragged = performance.now(); } const m = { 0: 'jump', 2: 'chew', 1: 'dash', 3: 'sniff', 5: 'gas', 9: 'pause' }; this.pb ||= {}; for (const i in m) { const v = p.buttons[i]?.pressed; if (v && !this.pb[i]) this.press(m[i]); if (!v && this.pb[i]) this.release(m[i]); this.pb[i] = v; } break; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.x = x; this.y = y;
  }
  endFrame() { this.pressed = {}; this.lookX = this.lookY = this.zoom = 0; }
}
