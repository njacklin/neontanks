import { SIM_DT } from './config.js';
import { $ } from './core.js';
import { view } from './view.js';
import { playerLight, fenceMat } from './world.js';
import { updateFx } from './effects.js';
import { SFX } from './sound.js';
import { setIn } from './input.js';
import { G, P } from './state.js';
import { buildLevel } from './arena.js';
import { updateItems } from './items.js';
import { updateVFX } from './flourishes.js';
import { warpLight } from './warp.js';
import { updateShots } from './shots.js';
import { updatePlayer } from './player.js';
import { updateEnemies } from './enemies.js';
import { enterLevel, newGame } from './flow.js';
import { gameOver, setTitleWarps, renderSaved, showScreen } from './menus.js';
import { updateHud, updateEnergyBar, drawRadar } from './hud.js';
import { syncTank, updateCamera } from './camera.js';
import { fadeTrails } from './tanks.js';
import { updateTether } from './tether.js';
import { platform } from './platform.js';

// ---------- main loop ----------
// The game rules run in fixed 1/60 s ticks with seeded randomness, so a run
// replays exactly from its seed and the input bits recorded each tick.
function simStep() {
  const dt = SIM_DT;
  if (G.mode === 'play' || G.mode === 'trans') {
    let bits;
    if (G.replay) {
      if (G.tick >= G.replay.data.length) { gameOver(true); return; }
      bits = G.replay.data[G.tick];
    } else { bits = platform.readInput(); G.run.data.push(bits); }
    G.tick++;
    setIn(bits);
  }
  if (G.mode === 'play') {
    G.levelTime += dt; G.runTime += dt;
    updatePlayer(dt); updateEnemies(dt); updateShots(dt); updateItems(dt);
  } else if (G.mode === 'trans') {
    updateShots(dt); updateItems(dt);
    if (G.warping) { G.warping += dt; const k = Math.min(1, G.warping * 1.2); if (G.warping < 1.4) { P.x += P.vx * dt * (1 - k * 0.6); P.z += P.vz * dt * (1 - k * 0.6); } }
    else { P.vx *= 0.95; P.vz *= 0.95; P.x += P.vx * dt; P.z += P.vz * dt; }
    G.transT -= dt; if (G.transT <= 0) enterLevel(G.next);
  } else if (G.mode === 'title' || G.mode === 'over') {
    updateEnemies(dt); updateShots(dt); updateItems(dt);
  }
  if (G.probe) G.probe(G.tick);
}
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  const running = G.mode !== 'paused';
  if (running) {
    const slow = G.endPt && (G.mode === 'over' || G.overT > 0) ? 0.35 : 1;
    G.time += dt * slow; G.acc += dt * slow;
    let n = 0;
    while (G.acc >= SIM_DT && n < 5) { simStep(); G.acc -= SIM_DT; n++; }
    if (n === 5) G.acc = 0;
  }
  const t = G.time;
  if (G.hintT > 0 && G.mode === 'play') { G.hintT -= dt; if (G.hintT <= 0) $('hint').style.opacity = 0; }
  if (running) { updateFx(dt); updateVFX(dt); }
  if (G.warpTube) warpLight.intensity = G.warpTube.closed ? 0 : 140 + Math.sin(t * 4) * 50;
  if (G.warping) P.tank.g.scale.setScalar(Math.max(0.05, 1 - (G.warping - 0.3) * 1.1));
  if (G.msgT > 0 && running) { G.msgT -= dt; if (G.msgT <= 0) $('msg').style.opacity = 0; }
  // visuals
  if (P.alive && G.mode !== 'title') {
    const blink = P.inv > 0 ? (Math.sin(t * 30) > 0 ? 0.35 : 1) : 1, cloak = P.cloakT > 0 ? 0.28 : 1;
    syncTank(P.tank, P.trail, P.x, P.z, P.h, P.turnV, t, 0, blink * cloak, cloak);
    P.tank.g.visible = !(G.cockpit && G.mode === 'play');
    playerLight.position.set(P.x, 3.5, P.z); playerLight.intensity = 26;
  } else { playerLight.intensity = 0; P.trail.draw(G.mode === 'title' ? 0 : 1); }
  for (const e of G.enemies) {
    syncTank(e.tank, e.trail, e.x, e.z, e.h, e.turnV || 0, t, e.phase);
    if (e.flashT > 0) { e.flashT -= dt; e.tank.bodyMat.emissiveIntensity = 1.2; } else e.tank.bodyMat.emissiveIntensity = 0.14;
  }
  fadeTrails(); updateTether();
  fenceMat.uniforms.uTime.value = t;
  updateCamera(dt);
  if (G.mode === 'play') SFX.engine(Math.hypot(P.vx, P.vz), P.alive); else if (running) SFX.engine(0, false);
  SFX.tick(G.mode === 'play' || G.mode === 'trans');
  if (G.mode === 'play' || G.mode === 'trans' || G.mode === 'paused') { updateHud(); updateEnergyBar(); if (platform.radarOn()) drawRadar(); }
  platform.onFrame();
  view.render();
}

// ---------- boot ----------
function start(data) {
  data = data || {};
  $('seedIn').value = G.seed; $('diffIn').value = String(G.diff);
  buildLevel(1); G.rand = Math.random; P.tank.g.visible = false; P.alive = false; setTitleWarps(); renderSaved();
  if (data.level > 1 && data.lives > 0 && data.seed) {
    const b = $('btnCont'); b.style.display = ''; b.textContent = 'Continue at level ' + data.level;
    b.addEventListener('click', () => newGame(data.level, { seed: data.seed, diff: data.diff | 0, score: data.score | 0, lives: data.lives }));
  }
  showScreen('scrTitle');
  $('load').remove(); window.__shardlineReady = true;
  requestAnimationFrame(t => { last = t; frame(t); });
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ level: G.mode === 'title' || G.mode === 'over' || G.replay ? 0 : G.level, score: G.score, lives: G.lives, seed: G.seed, diff: G.diff }));
// web/main.js and phone/main.js call this with their own controls
export function startGame(controls) {
  Object.assign(platform, controls);
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});
}
