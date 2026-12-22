import * as THREE from 'three';
import { ARENA } from './config.js';
import { $, clamp, TAU } from './core.js';
import { G, P } from './state.js';
import { ITEMS } from './items.js';

// ---------- HUD ----------
// the big message in the middle of the screen
export function showMsg(a, b = '', dur = 2.2) { const m = $('msg'); m.innerHTML = ''; m.append(a); if (b) { const s = document.createElement('small'); s.textContent = b; m.append(s); } m.style.opacity = 1; G.msgT = dur; }
// A little diamond-wedge tank for each spare tank in the HUD (static markup, no outside text).
const TANK_ICON = '<svg viewBox="0 0 20 14"><path d="M1 7 L10 1 L19 7 L10 13 Z M10 1 L10 13" fill="rgba(70,242,255,.25)" stroke="#46f2ff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const hudEls = { lv: $('hLevel'), sc: $('hScore'), be: $('hBest'), sh: $('hShield'), wp: $('hWeap'), shB: $('shBar'), enB: $('enBar'), co: $('hCores'), li: $('lives'), fx: $('fx') };
let hudCache = '';
export function updateHud(force) {
  const sh = Math.max(0, Math.round(P.shield));
  const fx = [P.speedT > 0 ? 'speed' : '', P.rapidT > 0 ? 'rapid' : '', P.cloakT > 0 ? 'cloak' : ''].join(',');
  const key = [G.level, G.score, sh, G.coresGot, G.coresTotal, G.lives, fx, Math.ceil(P.speedT), Math.ceil(P.rapidT), Math.ceil(P.cloakT)].join('|');
  if (!force && key === hudCache) return; hudCache = key;
  hudEls.lv.textContent = G.level; hudEls.sc.textContent = G.score.toLocaleString(); hudEls.be.textContent = Math.max(G.best, G.score).toLocaleString();
  hudEls.sh.textContent = sh;
  hudEls.shB.style.width = sh + '%';
  hudEls.shB.style.opacity = sh < 30 ? (0.5 + 0.5 * Math.sin(G.time * 10)) : 1;
  hudEls.co.textContent = G.gate ? 'Gate open' : G.coresGot + ' / ' + G.coresTotal;
  hudEls.li.innerHTML = TANK_ICON.repeat(Math.max(0, G.lives));
  hudEls.fx.innerHTML = '';
  for (const [k, t] of [['speed', P.speedT], ['rapid', P.rapidT], ['cloak', P.cloakT]]) if (t > 0) {
    const s = document.createElement('span'); s.style.color = '#' + new THREE.Color(ITEMS[k].color).getHexString();
    s.textContent = ITEMS[k].label + ' ' + Math.ceil(t) + 's'; hudEls.fx.append(s);
  }
}
// The energy bar animates every frame, so it lives outside the cached HUD update. It only reads the
// simulation, never writes to it. 80% of the bar's width is a full charge; past that line is boost.
const EN = { full: false, readyT: -9, auto: null };
export function updateEnergyBar() {
  const t = G.time, auto = P.rapidT > 0;
  if (auto !== EN.auto) { EN.auto = auto; hudEls.enB.classList.toggle('full', auto); hudEls.wp.classList.toggle('auto', auto); hudEls.wp.textContent = auto ? 'Full-auto' : 'Semi-auto'; }
  let w;
  if (auto) {
    // overcharged: hums well past 100%, kicks back a little on each shot, sags as the boost runs out
    const kick = Math.max(0, 1 - (t - P.shotT) / 0.08), left = Math.min(1, P.rapidT / 2);
    w = 80 + 20 * (0.55 + 0.45 * left) + Math.sin(t * 22) * 1.5 - kick * 4;
  } else {
    const e = P.energy, full = e >= 1;
    if (full && !EN.full) EN.readyT = t;
    EN.full = full;
    // eased fill while charging, then a springy bounce when it tops out
    const since = t - EN.readyT, bounce = full && since < 0.5 ? Math.sin(since * 26) * Math.exp(-since * 9) * 7 : 0;
    w = 80 * (1 - (1 - e) ** 2) + bounce;
    hudEls.enB.style.opacity = full ? 1 : 0.55 + 0.35 * e;
  }
  if (auto) hudEls.enB.style.opacity = 1;
  hudEls.enB.style.width = clamp(w, 0, 100) + '%';
}
const radar = $('radar'), rctx = radar.getContext('2d');
export function drawRadar() {
  const W = radar.width, c = W / 2, R = 160, s = (W / 2 - 8) / R;
  rctx.clearRect(0, 0, W, W);
  rctx.save(); rctx.beginPath(); rctx.arc(c, c, c - 2, 0, TAU); rctx.clip();
  const gr = rctx.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, 'rgba(10,40,60,.75)'); gr.addColorStop(1, 'rgba(2,10,20,.85)');
  rctx.fillStyle = gr; rctx.fillRect(0, 0, W, W);
  rctx.strokeStyle = 'rgba(70,242,255,.2)'; rctx.lineWidth = 2;
  for (const k of [0.33, 0.66, 1]) { rctx.beginPath(); rctx.arc(c, c, (c - 4) * k, 0, TAU); rctx.stroke(); }
  rctx.beginPath(); rctx.moveTo(c, 4); rctx.lineTo(c, W - 4); rctx.moveTo(4, c); rctx.lineTo(W - 4, c); rctx.stroke();
  const sweep = (G.time * 2) % TAU;
  rctx.fillStyle = 'rgba(70,242,255,.12)'; rctx.beginPath(); rctx.moveTo(c, c); rctx.arc(c, c, c, sweep, sweep + 0.5); rctx.fill();
  const cs = Math.cos(P.h), sn = Math.sin(P.h);
  const put = (x, z, color, size, shape) => {
    const dx = x - P.x, dz = z - P.z;
    let rx = dx * cs - dz * sn, rz = dx * sn + dz * cs;
    const d = Math.hypot(rx, rz); if (d > R) { rx *= R / d; rz *= R / d; size *= 0.7; }
    const px = c + rx * s, py = c + rz * s;
    rctx.fillStyle = color; rctx.shadowColor = color; rctx.shadowBlur = 8; rctx.beginPath();
    if (shape === 'd') { rctx.moveTo(px, py - size); rctx.lineTo(px + size, py); rctx.lineTo(px, py + size); rctx.lineTo(px - size, py); }
    else rctx.arc(px, py, size, 0, TAU);
    rctx.fill();
  };
  // arena walls
  rctx.shadowBlur = 0; rctx.strokeStyle = 'rgba(70,242,255,.55)'; rctx.lineWidth = 2; rctx.beginPath();
  [[-ARENA, -ARENA], [ARENA, -ARENA], [ARENA, ARENA], [-ARENA, ARENA], [-ARENA, -ARENA]].forEach(([x, z], i) => { const dx = x - P.x, dz = z - P.z, px = c + (dx * cs - dz * sn) * s, py = c + (dx * sn + dz * cs) * s; if (i) rctx.lineTo(px, py); else rctx.moveTo(px, py); });
  rctx.stroke();
  for (const it of G.items) put(it.x, it.z, '#' + new THREE.Color(ITEMS[it.kind].color).getHexString(), 5, 'c');
  for (const co of G.cores) put(co.x, co.z, '#46f2ff', 8, 'd');
  if (G.gate) put(0, 0, '#bffcff', 11, 'c');
  if (G.warpTube) { const cl = G.warpTube.closed; put(G.warpTube.x, G.warpTube.z, cl ? '#4a5068' : '#ff4fd8', 8, 'c'); put(G.warpTube.x, G.warpTube.z, cl ? '#2a2f40' : '#ffe14a', 4, 'c'); }
  for (const e of G.enemies) put(e.x, e.z, '#' + new THREE.Color(e.T.color).getHexString(), e.type === 'warden' ? 9 : 7, 'd');
  rctx.restore();
  rctx.shadowBlur = 0; rctx.fillStyle = P.cloakT > 0 ? 'rgba(208,214,255,.6)' : '#46f2ff';
  rctx.beginPath(); rctx.moveTo(c, c - 11); rctx.lineTo(c + 7, c + 8); rctx.lineTo(c, c + 4); rctx.lineTo(c - 7, c + 8); rctx.fill();
}
