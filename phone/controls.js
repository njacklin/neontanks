import { CONFIG } from '../game/config.js';
import { $, load, save, clamp, lerp, angDiff, TAU } from '../game/core.js';
import { packIn, QN } from '../game/replays.js';
import { SFX } from '../game/sound.js';
import { keys } from '../game/input.js';
import { G, P } from '../game/state.js';
import { pause, openPage } from '../game/menus.js';

// ---------- phone controls ----------
const PHONE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
if (PHONE) { document.documentElement.classList.add('phone'); $('touch').classList.add('on'); }
const OPT = Object.assign({ radar: true, bars: true, guide: true, flipFwd: false, flipSteer: false, haptics: true, speedSteer: CONFIG.tilt.speedSteer, grab: false, neutral: CONFIG.tilt.neutral, pitchRange: CONFIG.tilt.pitchRange, rollRange: CONFIG.tilt.rollRange }, load('neontanks.phoneOpts', {}));
const saveOpts = () => { save('neontanks.phoneOpts', OPT); applyOpts(); };
function applyOpts() { document.body.classList.toggle('noRadar', !OPT.radar); document.body.classList.toggle('noBars', !OPT.bars); document.body.classList.toggle('noGuide', !OPT.guide); }
applyOpts();

// fire zones: every finger on a side zone holds fire, and each new finger is a fresh press
const touch = { fire: new Set(), gap: false, tap: false };
for (const id of ['fireL', 'fireR']) {
  const z = $(id); z.style.width = CONFIG.touch.edge * 100 + '%';
  z.addEventListener('pointerdown', e => {
    e.preventDefault(); SFX.init();
    if (touch.fire.size) touch.gap = true;
    touch.tap = true; // a tap quicker than one tick still fires
    touch.fire.add(e.pointerId); z.classList.add('on');
    try { z.setPointerCapture(e.pointerId); } catch (err) { /* finger already gone */ }
  });
  const end = e => { touch.fire.delete(e.pointerId); z.classList.remove('on'); };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(ev, end);
}
$('pauseBtn').addEventListener('click', () => { if (G.mode === 'play') pause(); });

// keys win over tilt on each axis, so a keyboard still works for testing in a desktop browser
function readInput() {
  const kth = (keys.up ? 1 : 0) - (keys.down ? 1 : 0), ktu = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
  const th = kth || (TILT.live ? TILT.thrust : 0), tu = ktu || (TILT.live ? TILT.turn * steerGain() : 0);
  let fire = keys.fire || touch.fire.size > 0 || touch.tap;
  // a new tap while another finger is already holding fire still counts as a fresh press
  if (touch.gap) { fire = false; touch.gap = false; } else touch.tap = false;
  return packIn(Math.round(clamp(th, -1, 1) * QN), Math.round(clamp(tu, -1, 1) * QN), fire);
}
// how much tilt steering is scaled at the current speed (1 when speed-sensitive steering is off)
function steerGain() {
  const C = CONFIG.tilt, k = OPT.speedSteer / 100, sp = clamp(Math.hypot(P.vx, P.vz) / CONFIG.player.topSpeed, 0, 1);
  return lerp(1 + (C.slowSteer - 1) * k, 1 + (C.fastSteer - 1) * k, sp);
}

// Tilt. The phone's orientation becomes the "up" direction seen from the screen, which stays smooth
// in landscape (raw beta and gamma flip around there). From it: pitch = how far the screen is tipped
// back from upright, roll = how far it's turned like a steering wheel. Both are measured against a
// neutral hold that's grabbed whenever a run starts or resumes.
const TILT = { have: false, live: false, asked: false, pitch: 0, roll: 0, sp: null, sr: 0, p0: OPT.neutral, r0: 0, thrust: 0, turn: 0, lastT: 0 };
const D2R = Math.PI / 180;
function screenAngle() {
  if (typeof window.orientation === 'number') return window.orientation;
  return (screen.orientation && screen.orientation.angle) || 0;
}
window.addEventListener('deviceorientation', e => {
  if (e.beta == null || e.gamma == null) return;
  const b = e.beta * D2R, g = e.gamma * D2R;
  // world up in the device's own axes (x right, y toward the top, z out of the screen)
  const ux = -Math.sin(g) * Math.cos(b), uy = Math.sin(b), uz = Math.cos(g) * Math.cos(b);
  // turn that into the screen's axes for the current landscape rotation
  const a = screenAngle() * D2R, sx = ux * Math.cos(a) - uy * Math.sin(a), sy = ux * Math.sin(a) + uy * Math.cos(a);
  const pitch = Math.atan2(uz, sy) / D2R, roll = Math.asin(clamp(sx, -1, 1)) / D2R;
  const now = performance.now(), k = TILT.sp == null ? 1 : 1 - Math.exp(-Math.max(0.001, (now - TILT.lastT) / 1000) / CONFIG.tilt.smoothing);
  TILT.lastT = now;
  TILT.sp = TILT.sp == null ? pitch : TILT.sp + angDiff(TILT.sp * D2R, pitch * D2R) / D2R * k;
  TILT.sr += (roll - TILT.sr) * k;
  if (!TILT.have) { TILT.have = true; TILT.live = true; $('tiltG').classList.add('on'); calibrateTilt(false); }
  readTilt();
});
const tiltAxis = (deg, full) => {
  const C = CONFIG.tilt, m = clamp((Math.abs(deg) - C.deadzone) / (full - C.deadzone), 0, 1);
  return Math.sign(deg) * m ** C.curve;
};
function readTilt() {
  const C = CONFIG.tilt;
  TILT.thrust = tiltAxis(angDiff(TILT.p0 * D2R, TILT.sp * D2R) / D2R, OPT.pitchRange) * (OPT.flipFwd ? -1 : 1);
  TILT.turn = tiltAxis(TILT.sr - TILT.r0, OPT.rollRange) * (OPT.flipSteer ? -1 : 1);
}
// set neutral, with a little green ping on the tilt guide. By default it's the angle picked on the
// Tilt setup screen (steering neutral is level); with "grab" on, it's however the phone is held right now.
function calibrateTilt(show = true) {
  if (!TILT.have) return;
  if (OPT.grab) { TILT.p0 = TILT.sp; TILT.r0 = TILT.sr; } else { TILT.p0 = OPT.neutral; TILT.r0 = 0; }
  readTilt();
  if (show) { const g = $('tiltG'); g.classList.remove('flash'); void g.offsetWidth; g.classList.add('flash'); }
}
// iOS asks before sharing motion data; this has to run straight from a tap
function askTilt() {
  if (TILT.asked) return; TILT.asked = true;
  const D = window.DeviceOrientationEvent;
  if (D && typeof D.requestPermission === 'function') D.requestPermission().then(r => { if (r !== 'granted') TILT.asked = false; }).catch(() => { TILT.asked = false; });
}
function drawTiltGuide() {
  if (!TILT.have) return;
  const d = $('tiltDot'), x = -TILT.turn, y = -TILT.thrust, r = 27;
  d.style.transform = `translate(${(x * r).toFixed(1)}px,${(y * r).toFixed(1)}px)`;
  d.classList.toggle('max', Math.max(Math.abs(x), Math.abs(y)) > 0.97);
}

// haptics through the native app, when there is one (does nothing in a browser)
const HAPTIC = { t: 0 };
function buzz(kind) {
  if (!OPT.haptics || G.replay) return;
  const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics; if (!H) return;
  const now = performance.now(); if (kind === 'shot' && now - HAPTIC.t < CONFIG.touch.hapticGap * 1000) return; HAPTIC.t = now;
  try {
    if (kind === 'clear') H.notification({ type: 'SUCCESS' });
    else H.impact({ style: kind === 'shot' ? 'LIGHT' : kind === 'death' ? 'HEAVY' : 'MEDIUM' });
  } catch (e) { /* haptics unavailable */ }
}

// ---------- pause screen options ----------
// pause screen options; they stick between runs
function renderOpts() {
  const box = $('opts'); box.innerHTML = '';
  const add = (label, text, on, act) => {
    const row = document.createElement('div'); row.className = 'opt';
    const sp = document.createElement('span'); sp.textContent = label;
    const b = document.createElement('button'); b.textContent = text; b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.addEventListener('click', () => { act(); renderOpts(); }); row.append(sp, b); box.append(row);
  };
  const tog = (label, k) => add(label, OPT[k] ? 'On' : 'Off', OPT[k], () => { OPT[k] = !OPT[k]; saveOpts(); });
  tog('Radar', 'radar'); tog('Shield and energy bars', 'bars');
  if (TILT.have || PHONE) {
    add('Controls and tilt', 'Adjust', true, () => openPage('scrControls', null, 'scrPause'));
    if (window.Capacitor) tog('Haptics', 'haptics');
  }
  add('Sound', SFX.muted ? 'Off' : 'On', !SFX.muted, () => SFX.setMuted(!SFX.muted));
  add('View', G.cockpit ? 'Cockpit' : 'Chase', true, () => { G.cockpit = !G.cockpit; save('neontanks.cockpit', G.cockpit); });
}
// ---------- tilt setup screen ----------
// A live side view of the phone shows the neutral hold (green), the forward zone (cyan) and the
// reverse zone (pink), with the phone's real angle drawn on top, so you can feel out a comfy hold.
const TS = { open: false };
function renderTiltSetup() {
  const C = CONFIG.tilt, box = $('tsOpts'); box.innerHTML = '';
  const slider = (label, key, lim, fmt) => {
    const row = document.createElement('label'); row.className = 'tsRow';
    const top = document.createElement('span'), name = document.createElement('span'), val = document.createElement('b');
    name.textContent = label; val.textContent = fmt(OPT[key]); top.append(name, val);
    const r = document.createElement('input'); r.type = 'range'; r.min = lim[0]; r.max = lim[1]; r.step = 1; r.value = OPT[key];
    r.addEventListener('input', () => { OPT[key] = +r.value; val.textContent = fmt(OPT[key]); saveOpts(); calibrateTilt(false); });
    row.append(top, r); box.append(row); return r;
  };
  const deg = v => v + '°';
  TS.nSlider = slider('Neutral hold', 'neutral', C.neutralLimits, v => v === 0 ? 'upright' : v < 0 ? deg(-v) + ' toward you' : deg(v) + ' back');
  slider('Full speed at', 'pitchRange', C.pitchLimits, v => deg(v) + ' from neutral');
  slider('Full steering at', 'rollRange', C.rollLimits, v => deg(v) + ' turn');
  slider('Speed-sensitive steering', 'speedSteer', [0, 100], v => v === 0 ? 'off' : v < 34 ? 'gentle' : v < 67 ? 'medium' : 'strong');
  const btns = document.createElement('div'); btns.className = 'tsBtns';
  const b = (text, on, act, cls) => { const x = document.createElement('button'); x.textContent = text; if (cls) x.className = cls; if (on != null) x.setAttribute('aria-pressed', on ? 'true' : 'false'); x.addEventListener('click', () => { act(); renderTiltSetup(); }); btns.append(x); };
  b('Use how I’m holding it', null, () => { if (TILT.have) { OPT.neutral = clamp(Math.round(TILT.sp), C.neutralLimits[0], C.neutralLimits[1]); saveOpts(); calibrateTilt(); } }, 'ghost');
  b('Defaults', null, () => { OPT.neutral = C.neutral; OPT.pitchRange = C.pitchRange; OPT.rollRange = C.rollRange; OPT.speedSteer = C.speedSteer; saveOpts(); calibrateTilt(); }, 'ghost');
  box.append(btns);
  const tg = document.createElement('div'); tg.className = 'opts tsTog';
  const add = (label, text, on, act) => {
    const row = document.createElement('div'); row.className = 'opt';
    const sp = document.createElement('span'); sp.textContent = label;
    const x = document.createElement('button'); x.textContent = text; x.setAttribute('aria-pressed', on ? 'true' : 'false');
    x.addEventListener('click', () => { act(); saveOpts(); calibrateTilt(false); renderTiltSetup(); }); row.append(sp, x); tg.append(row);
  };
  add('Neutral', OPT.grab ? 'Grab on start' : 'Fixed', true, () => { OPT.grab = !OPT.grab; });
  add('Tilt forward to', OPT.flipFwd ? 'Reverse' : 'Drive', true, () => { OPT.flipFwd = !OPT.flipFwd; });
  add('Tilt left to', OPT.flipSteer ? 'Turn right' : 'Turn left', true, () => { OPT.flipSteer = !OPT.flipSteer; });
  add('On-screen tilt guide', OPT.guide ? 'On' : 'Off', OPT.guide, () => { OPT.guide = !OPT.guide; });
  box.append(tg);
  $('tsNote').textContent = OPT.grab ? 'Neutral is grabbed from your hold each time you tap Play or Resume. The slider is used until then.' : 'Neutral stays at this angle every run. Steering neutral is level.';
}
const tsCan = $('tsCan'), tsCtx = tsCan.getContext('2d');
function drawTiltSetup() {
  const W = tsCan.width, H = tsCan.height, c = tsCtx, px = W * 0.5, py = H * 0.86, R = H * 0.72, dz = CONFIG.tilt.deadzone;
  c.clearRect(0, 0, W, H);
  // angles: 0 is upright, positive tips the top away from you (to the right in this side view)
  const n = OPT.grab && TILT.have ? TILT.p0 : OPT.neutral, fw = OPT.flipFwd ? -1 : 1;
  const at = a => -Math.PI / 2 + a * D2R;
  const wedge = (a0, a1, col) => { c.beginPath(); c.moveTo(px, py); c.arc(px, py, R, at(Math.min(a0, a1)), at(Math.max(a0, a1))); c.closePath(); c.fillStyle = col; c.fill(); };
  wedge(n + fw * dz, n + fw * OPT.pitchRange, 'rgba(70,242,255,.10)'); wedge(n + fw * OPT.pitchRange, n + fw * (OPT.pitchRange + 25), 'rgba(70,242,255,.22)');
  wedge(n - fw * dz, n - fw * OPT.pitchRange, 'rgba(155,140,255,.10)'); wedge(n - fw * OPT.pitchRange, n - fw * (OPT.pitchRange + 25), 'rgba(155,140,255,.22)');
  wedge(n - dz, n + dz, 'rgba(93,255,154,.35)');
  c.font = '600 ' + Math.round(H * 0.075) + 'px Rajdhani,sans-serif'; c.textAlign = 'center';
  const lab = (a, t, col) => { c.fillStyle = col; c.fillText(t, px + Math.cos(at(a)) * R * 0.8, py + Math.sin(at(a)) * R * 0.8); };
  lab(n + fw * (OPT.pitchRange + 6), 'Drive', '#46f2ff'); lab(n - fw * (OPT.pitchRange + 6), 'Reverse', '#b3a6ff');
  // you, on the left, looking at the screen
  c.fillStyle = 'rgba(230,251,255,.5)'; c.beginPath(); c.arc(W * 0.1, py - R * 0.55, H * 0.05, 0, TAU); c.fill();
  // the phone at neutral (ghost) and where it really is now
  const phone = (a, col, glow, w) => { c.save(); c.translate(px, py); c.rotate(a * D2R); c.strokeStyle = col; c.lineWidth = w; c.shadowColor = col; c.shadowBlur = glow; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -R * 0.62); c.stroke(); c.restore(); };
  phone(n, 'rgba(93,255,154,.6)', 0, H * 0.02);
  if (TILT.have) {
    phone(TILT.sp, '#e6fbff', 14, H * 0.04);
    const th = TILT.thrust, word = Math.abs(th) < 0.01 ? 'Hover' : (th > 0 ? 'Drive ' : 'Reverse ') + Math.round(Math.abs(th) * 100) + '%';
    $('tsLive').textContent = 'Now ' + Math.round(TILT.sp) + '° · ' + word + ' · steer ' + (Math.abs(TILT.turn) < 0.01 ? 'straight' : Math.round(Math.abs(TILT.turn) * 100) + '% ' + (TILT.turn > 0 ? 'left' : 'right'));
  } else $('tsLive').textContent = 'Waiting for the tilt sensor…';
  c.fillStyle = '#46f2ff'; c.beginPath(); c.arc(px, py, H * 0.025, 0, TAU); c.fill();
  // the round guide, same as in-game
  const d = $('tsDot'); d.style.transform = `translate(${(-TILT.turn * 34).toFixed(1)}px,${(-TILT.thrust * 34).toFixed(1)}px)`;
  d.classList.toggle('max', Math.max(Math.abs(TILT.turn), Math.abs(TILT.thrust)) > 0.97);
}

// ---------- what the shared game needs from the phone version (see game/platform.js) ----------
let playingCls = false;
export const controls = {
  readInput, buzz,
  radarOn: () => OPT.radar,
  focusMenus: !PHONE,
  onDrive() { TS.open = false; askTilt(); calibrateTilt(); touch.fire.clear(); touch.tap = touch.gap = false; },
  onScreen(id) {
    if (id === 'scrControls') { askTilt(); TS.open = true; renderTiltSetup(); return; }
    if (TS.open) { TS.open = false; calibrateTilt(); }
    if (id === 'scrPause') renderOpts();
  },
  onFrame() {
    if (TS.open) drawTiltSetup();
    const playing = G.mode === 'play' || G.mode === 'trans';
    if (OPT.guide && (playing || G.mode === 'paused')) drawTiltGuide();
    if (playing !== playingCls) { playingCls = playing; document.body.classList.toggle('playing', playing); }
  }
};
