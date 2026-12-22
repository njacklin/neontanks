import { CONFIG, ARENA, HOVER } from './config.js';
import { $, lerp, clamp, fwdX, fwdZ } from './core.js';
import { flash } from './world.js';
import { burst, explode, shock } from './effects.js';
import { SFX } from './sound.js';
import { IN } from './input.js';
import { P, G } from './state.js';
import { setWarpClosed } from './warp.js';
import { fireShot, shotMatP } from './shots.js';
import { pushOut } from './collisions.js';
import { gameOver } from './menus.js';
import { showMsg } from './hud.js';
import { platform } from './platform.js';

// ---------- player ----------
export function resetPlayer() {
  const C = CONFIG.player;
  P.x = 0; P.z = ARENA - 30; P.h = 0; P.vx = P.vz = 0; P.turnV = 0; P.shield = C.shield;
  P.alive = true; P.inv = C.respawnSafeTime; P.speedT = P.rapidT = P.cloakT = 0; P.fireCD = 0; P.side = 1; P.respawnT = 0;
  P.energy = 1; P.fireBuf = 0; P.fireHeld = true; // let go of Space before the first shot
  P.tank.g.visible = true; P.trail.reset(P.x, HOVER, P.z);
}
export function damagePlayer(d, x, z) {
  if (!P.alive || P.inv > 0 || G.mode !== 'play') return;
  P.shield -= d; G.shake = Math.min(1.2, G.shake + d * 0.05);
  burst(P.x, HOVER, P.z, 0x9ffaff, 14, 12, 0.5); SFX.hit(); platform.buzz('hit');
  $('vig').style.boxShadow = 'inset 0 0 160px 40px rgba(255,40,120,.55)';
  setTimeout(() => { $('vig').style.boxShadow = 'inset 0 0 160px 40px rgba(255,40,120,0)'; }, 120);
  if (x !== undefined) { const a = Math.atan2(P.z - z, P.x - x); P.vx += Math.cos(a) * CONFIG.player.knockback; P.vz += Math.sin(a) * CONFIG.player.knockback; }
  if (P.shield <= 0) killPlayer();
}
function killPlayer() {
  P.shield = 0; P.alive = false; P.tank.g.visible = false; P.respawnT = CONFIG.player.respawnDelay;
  explode(P.x, P.z, 0x46f2ff, true); SFX.boom(true); platform.buzz('death'); G.shake = 2;
  G.lives--; G.diedThisLevel = true;
  if (G.warpTube && !G.warpTube.closed) setWarpClosed(G.warpTube, true);
  if (G.lives <= 0) { G.endPt = { x: P.x, z: P.z, a: P.h + Math.PI }; burst(P.x, 2, P.z, 0xff4fd8, 80, 26, 1.6); burst(P.x, 2, P.z, 0xffe14a, 60, 20, 1.4); shock(P.x, P.z, 0x39ff88, 40, 1.6); }
  if (G.lives <= 0) { showMsg('Tank lost', 'Final score ' + G.score); G.overT = 2.6; }
  else showMsg('Shield down', G.lives + (G.lives === 1 ? ' tank' : ' tanks') + ' left');
}
export function updatePlayer(dt) {
  if (!P.alive) {
    if (G.mode === 'play' && G.lives > 0) { P.respawnT -= dt; if (P.respawnT <= 0) { resetPlayer(); showMsg('Back online', ''); } }
    else if (G.mode === 'play' && G.overT > 0) { G.overT -= dt; if (G.overT <= 0) gameOver(); }
    return;
  }
  const C = CONFIG.player, PU = CONFIG.powerups;
  const thrust = IN.thrust, turn = IN.turn;
  const boost = P.speedT > 0 ? PU.speedBoost : 1;
  const maxV = C.topSpeed * boost, acc = C.accel * boost;
  P.turnV = lerp(P.turnV, clamp(turn, -1, 1) * C.turnRate, Math.min(1, dt * C.turnResponse));
  P.h += P.turnV * dt;
  const fx = fwdX(P.h), fz = fwdZ(P.h);
  const t = clamp(thrust, -1, 1) * (thrust < 0 ? C.reverseThrust : 1);
  P.vx += fx * acc * t * dt; P.vz += fz * acc * t * dt;
  // keep momentum mostly along the nose so it drives like a tank, not ice
  const along = P.vx * fx + P.vz * fz, sx = P.vx - fx * along, sz = P.vz - fz * along;
  // a partial tilt asks for a partial speed: past that, the tank eases off as if coasting.
  // Full throttle never hits this, so keys, the stick and a full tilt all drive the same.
  const ask = Math.abs(thrust), over = ask > 0 && ask < 1 && (thrust > 0 ? along > maxV * ask : along < -maxV * C.reverseSpeed * ask);
  const drag = Math.exp(-dt * (Math.abs(t) > 0 && !over ? C.thrustDrag : C.coastDrag)), side = Math.exp(-dt * C.grip);
  const nAlong = clamp(along * drag, -maxV * C.reverseSpeed, maxV);
  P.vx = fx * nAlong + sx * side; P.vz = fz * nAlong + sz * side;
  P.x += P.vx * dt; P.z += P.vz * dt;
  const o = { x: P.x, z: P.z };
  if (pushOut(o, C.radius)) { P.vx *= C.wallSlow; P.vz *= C.wallSlow; }
  P.x = o.x; P.z = o.z;
  // fire: an energy cannon. Semi-auto takes a fresh press per shot and recharges in between;
  // rapid fire turns on full-auto, so holding Space keeps it going.
  const W = CONFIG.weapon, pressed = IN.fire && !P.fireHeld;
  P.fireHeld = IN.fire;
  let shoot = false;
  if (P.rapidT > 0) {
    P.energy = 1; P.fireBuf = 0; P.fireCD -= dt;
    if (IN.fire && P.fireCD <= 0) { shoot = true; P.fireCD = W.autoInterval; }
  } else {
    P.energy = Math.min(1, P.energy + dt / W.recharge);
    if (pressed) P.fireBuf = W.buffer;
    if (P.fireBuf > 0 && P.energy >= 1) { shoot = true; P.energy = 0; P.fireBuf = 0; }
    P.fireBuf = Math.max(0, P.fireBuf - dt);
  }
  if (shoot) {
    P.side = -P.side; P.shotT = G.time;
    const ox = Math.cos(P.h) * 0.9 * P.side, oz = -Math.sin(P.h) * 0.9 * P.side;
    fireShot(P.x + fx * 2.6 + ox, P.z + fz * 2.6 + oz, P.h, 'p', shotMatP, CONFIG.weapon.shotSpeed, CONFIG.weapon.shotDamage);
    flash(P.x + fx * 3, HOVER, P.z + fz * 3, 0x9ffaff, 140, 22, 0.12);
    SFX.shoot(); platform.buzz('shot');
  }
  P.inv = Math.max(0, P.inv - dt);
  P.speedT = Math.max(0, P.speedT - dt); P.rapidT = Math.max(0, P.rapidT - dt); P.cloakT = Math.max(0, P.cloakT - dt);
}
// a handle for poking at the game from the browser console
G.api.kill = () => killPlayer();
