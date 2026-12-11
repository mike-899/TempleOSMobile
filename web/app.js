// Interfaz touch vertical para el TempleOS REAL corriendo en QEMU.
// TempleOS solo entiende un mouse PS/2 relativo y un teclado PS/2:
// aca traducimos dedos -> eventos RFB -> QEMU -> PS/2.
import RFB from './novnc/core/rfb.js';

const W = 640, H = 480;
const qs = new URLSearchParams(location.search);
const url = `ws://${location.hostname}:${qs.get('ws') || 5700}`;
const status = document.getElementById('status');
const rfb = new RFB(document.getElementById('vnc'), url, { shared: true });
rfb.viewOnly = true;          // nosotros manejamos el input, no noVNC
rfb.scaleViewport = true;
rfb.addEventListener('connect', () => { status.style.display = 'none'; calibrate(); });
rfb.addEventListener('disconnect', () => { status.style.display = 'flex'; status.textContent = 'Desconectado. ¿QEMU murió?'; setTimeout(() => location.reload(), 3000); });

const send = (fn, ...a) => { if (rfb._sock && rfb._rfbConnectionState === 'connected') RFB.messages[fn](rfb._sock, ...a); };

// ---------- Mouse ----------
let mx = W / 2, my = H / 2, mask = 0;
const clamp = (v, m) => Math.max(0, Math.min(m - 1, v));
const ptr = () => send('pointerEvent', Math.round(mx), Math.round(my), mask);
const click = (b) => { mask |= b; ptr(); setTimeout(() => { mask &= ~b; ptr(); }, 60); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function calibrate() { // empuja el cursor de TempleOS a la esquina inferior derecha para resincronizar
  for (let i = 0; i < 4; i++) { mx = 0; my = 0; ptr(); await sleep(30); mx = W - 1; my = H - 1; ptr(); await sleep(30); }
  mx = W / 2; my = H / 2; ptr();
}

// Touchpad
const pad = document.getElementById('pad');
const SENS = 1.6;
let t0 = null, last = null, moved = 0, fingers = 0, dragging = false;
pad.addEventListener('touchstart', e => {
  e.preventDefault(); fingers = e.touches.length;
  const t = e.touches[0]; last = { x: t.clientX, y: t.clientY };
  if (fingers === 1) { moved = 0; t0 = Date.now(); }
}, { passive: false });
pad.addEventListener('touchmove', e => {
  e.preventDefault(); const t = e.touches[0];
  const dx = t.clientX - last.x, dy = t.clientY - last.y; last = { x: t.clientX, y: t.clientY };
  moved += Math.abs(dx) + Math.abs(dy);
  if (e.touches.length === 2) { // scroll = rueda
    if (Math.abs(dy) > 6) { const b = dy > 0 ? 16 : 8; mask |= b; ptr(); mask &= ~b; ptr(); }
    return;
  }
  // mantener + arrastrar = arrastre con boton izquierdo
  if (!dragging && Date.now() - t0 > 450 && moved < 10) { dragging = true; mask |= 1; navigator.vibrate?.(20); }
  mx = clamp(mx + dx * SENS, W); my = clamp(my + dy * SENS, H); ptr();
}, { passive: false });
pad.addEventListener('touchend', e => {
  e.preventDefault();
  if (e.touches.length) return;
  if (dragging) { dragging = false; mask &= ~1; ptr(); }
  else if (moved < 8 && Date.now() - t0 < 250) click(fingers >= 2 ? 4 : 1);
  fingers = 0;
}, { passive: false });

// Botones fisicos
for (const [id, b] of [['lb', 1], ['rb', 4]]) {
  const el = document.getElementById(id);
  el.addEventListener('touchstart', e => { e.preventDefault(); mask |= b; ptr(); el.classList.add('on'); });
  el.addEventListener('touchend', e => { e.preventDefault(); mask &= ~b; ptr(); el.classList.remove('on'); });
}

// Modo directo: tocar la pantalla de TempleOS
let direct = false;
const scr = document.getElementById('screen');
const toScreen = t => { const r = scr.getBoundingClientRect(); mx = clamp((t.clientX - r.left) / r.width * W, W); my = clamp((t.clientY - r.top) / r.height * H, H); };
scr.addEventListener('touchstart', e => { if (!direct) return; e.preventDefault(); toScreen(e.touches[0]); ptr(); mask |= 1; ptr(); }, { passive: false });
scr.addEventListener('touchmove', e => { if (!direct) return; e.preventDefault(); toScreen(e.touches[0]); ptr(); }, { passive: false });
scr.addEventListener('touchend', e => { if (!direct) return; e.preventDefault(); mask &= ~1; ptr(); }, { passive: false });

// ---------- Teclado ----------
const K = { Esc: 0xff1b, Tab: 0xff09, Enter: 0xff0d, BS: 0xff08, Del: 0xffff, Ins: 0xff63, Home: 0xff50, End: 0xff57,
  PgUp: 0xff55, PgDn: 0xff56, '←': 0xff51, '↑': 0xff52, '→': 0xff53, '↓': 0xff54,
  Shift: 0xffe1, Ctrl: 0xffe3, Alt: 0xffe9, Win: 0xffeb };
for (let i = 1; i <= 12; i++) K['F' + i] = 0xffbd + i;
const MODS = ['Shift', 'Ctrl', 'Alt', 'Win'];
const latched = new Set();
const key = (ks, d) => send('keyEvent', ks, d ? 1 : 0);
function tap(ks, shift = false) {
  const mods = [...latched]; if (shift && !latched.has('Shift')) mods.push('Shift');
  mods.forEach(m => key(K[m], 1)); key(ks, 1); key(ks, 0); mods.reverse().forEach(m => key(K[m], 0));
  latched.clear(); document.querySelectorAll('#keys .on').forEach(b => b.classList.remove('on'));
}
// Teclas que TempleOS usa de verdad: Esc (guardar/salir), Shift+Esc (abortar), Ctrl+Alt+X/C/N, F1 ayuda, F5 compilar...
const LAYOUT = ['Esc', 'Tab', 'Shift', 'Ctrl', 'Alt', 'Win', 'BS', 'Enter',
  'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8',
  'F9', 'F10', 'F11', 'F12', 'Ins', 'Del', 'Home', 'End',
  'PgUp', '↑', 'PgDn', '⇧Esc', '←', '↓', '→', 'C-A-X'];
const keysEl = document.getElementById('keys');
for (const name of LAYOUT) {
  const b = document.createElement('button'); b.textContent = name; keysEl.append(b);
  b.addEventListener('touchstart', e => {
    e.preventDefault(); navigator.vibrate?.(8);
    if (MODS.includes(name)) { latched.has(name) ? latched.delete(name) : latched.add(name); b.classList.toggle('on'); }
    else if (name === '⇧Esc') tap(K.Esc, true);
    else if (name === 'C-A-X') { latched.add('Ctrl'); latched.add('Alt'); tap(0x78); }
    else tap(K[name]);
  }, { passive: false });
}

// Texto: teclado del celular -> keysyms US
const txt = document.getElementById('txt');
const SHIFTED = '~!@#$%^&*()_+{}|:"<>?';
txt.addEventListener('input', () => {
  for (const ch of txt.value) {
    if (ch === '\n') tap(K.Enter);
    else if (ch.charCodeAt(0) < 128) tap(ch.toLowerCase().charCodeAt(0), /[A-Z]/.test(ch) || SHIFTED.includes(ch));
  }
  txt.value = '';
});
txt.addEventListener('keydown', e => { // Enter/Backspace no generan 'input' en todos los teclados
  if (e.key === 'Enter') { e.preventDefault(); tap(K.Enter); }
  else if (e.key === 'Backspace') { e.preventDefault(); tap(K.BS); }
});

// ---------- Barra ----------
document.getElementById('bar').addEventListener('click', e => {
  const a = e.target.dataset.act;
  if (a === 'kbd') { txt.focus(); }
  if (a === 'cal') calibrate();
  if (a === 'full') { document.documentElement.requestFullscreen?.(); screen.orientation?.lock?.('portrait').catch(() => {}); }
  if (a === 'mode') { direct = !direct; document.body.classList.toggle('direct', direct);
    e.target.textContent = direct ? '👆 Directo' : '✋ Touchpad'; }
});
