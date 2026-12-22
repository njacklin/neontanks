import { CONFIG, DIFF, HOVER } from './config.js';
import { TAU, headTo, angDiff, fwdX, fwdZ, lerp, clamp } from './core.js';
import { scene } from './stage.js';
import { makeTank, Trail } from './tanks.js';
import { explode } from './effects.js';
import { SFX } from './sound.js';
import { G, P } from './state.js';
import { freeSpot, blocked } from './arena.js';
import { makeItem } from './items.js';
import { hasLOS, shotMatW, shotMatE, fireShot } from './shots.js';
import { pushOut } from './collisions.js';
import { damagePlayer } from './player.js';
import { updateHud } from './hud.js';

// ---------- spawning ----------
function enemyType(rand) {
  const n = G.level, r = rand();
  if (n >= 5 - G.diff && r < 0.12 + G.diff * 0.03) return 'warden';
  if (n >= 3 - Math.min(G.diff, 2) && r < 0.38) return 'lancer';
  return 'hunter';
}
const ETYPES = CONFIG.enemies.types;
export function spawnEnemy(rand = G.rand, far = false) {
  const type = enemyType(rand), T = ETYPES[type];
  let p;
  for (let i = 0; i < 50; i++) {
    p = freeSpot(rand, 5, []);
    if (Math.hypot(p[0] - P.x, p[1] - P.z) > (far ? 140 : 110) && p[1] < 80) break;
  }
  const lv = G.level, tank = makeTank(T.color, T.scale), E = CONFIG.enemies;
  const e = {
    type, T, x: p[0], z: p[1], h: rand() * TAU, v: 0, hp: T.hp + Math.floor(lv / E.extraHpEvery), cd: 1 + rand() * 2, tank, trail: new Trail(T.color, CONFIG.trail.enemy),
    wx: p[0], wz: p[1], alert: 0, strafe: rand() < 0.5 ? 1 : -1, strafeT: 2, hitT: 0, phase: rand() * TAU, stuck: 0,
    spd: T.speed * Math.min(E.maxSpeedBoost, 1 + (lv - 1) * E.speedPerLevel) * DIFF[G.diff].spd, acc: Math.max(E.sharpestAim, T.tol * E.aimPerLevel ** (lv - 1) * DIFF[G.diff].acc), cdMul: Math.max(E.fastestFire, E.fireRatePerLevel ** (lv - 1) * DIFF[G.diff].cd)
  };
  e.trail.reset(e.x, HOVER, e.z);
  G.enemies.push(e);
}

// ---------- driving, aiming and ramming ----------
export function updateEnemies(dt) {
  const E = CONFIG.enemies;
  const playing = G.mode === 'play' && P.alive;
  for (const e of G.enemies) {
    const T = e.T, dx = P.x - e.x, dz = P.z - e.z, dist = Math.hypot(dx, dz);
    const visible = playing && P.cloakT <= 0 && dist < T.sight && hasLOS(e.x, e.z, P.x, P.z);
    if (visible) e.alert = 4; else e.alert -= dt;
    const hunting = playing && P.cloakT <= 0 && (visible || (e.alert > 0 && dist < T.sight * 1.4));
    let desired, throttle = 1;
    if (hunting) {
      const toP = headTo(dx, dz);
      if (T.ram || dist > T.pref + 12) desired = toP;
      else { e.strafeT -= dt; if (e.strafeT <= 0) { e.strafe = -e.strafe; e.strafeT = 1.5 + G.rand() * 2; } desired = toP + e.strafe * (dist < T.pref - 12 ? 2.2 : 1.2); throttle = 0.7; }
      // aim with lead
      const tt = dist / 110, lx = P.x + P.vx * tt - e.x, lz = P.z + P.vz * tt - e.z, aim = headTo(lx, lz);
      e.cd -= dt;
      const aimErr = Math.abs(angDiff(e.h, aim));
      if (e.cd <= 0 && dist < T.range && aimErr < e.acc + 0.12 && visible) {
        e.cd = T.cd * e.cdMul * (0.8 + G.rand() * 0.4);
        const jitter = (G.rand() - 0.5) * e.acc;
        const mat = e.type === 'warden' ? shotMatW : shotMatE, dmg = T.dmg * (1 + G.level * E.damagePerLevel) * DIFF[G.diff].dmg;
        const sx = e.x + fwdX(e.h) * 3 * T.scale, sz = e.z + fwdZ(e.h) * 3 * T.scale;
        if (T.spread) for (const s of [-E.spreadAngle, 0, E.spreadAngle]) fireShot(sx, sz, aim + jitter + s, 'e', mat, E.spreadShotSpeed, dmg);
        else fireShot(sx, sz, aim + jitter, 'e', mat, E.shotSpeed, dmg);
        if (dist < 140) SFX.eshoot();
      }
      if (aimErr < 0.5 && dist < T.range && !T.ram) desired = lerp(desired, aim, 0.6);
    } else {
      if (Math.hypot(e.wx - e.x, e.wz - e.z) < 8 || e.stuck > 2) {
        const p = freeSpot(G.rand, 5, []); e.wx = p[0]; e.wz = p[1]; e.stuck = 0;
        if (playing && P.cloakT <= 0 && G.rand() < 0.35) { e.wx = P.x + (G.rand() - 0.5) * 80; e.wz = P.z + (G.rand() - 0.5) * 80; }
      }
      desired = headTo(e.wx - e.x, e.wz - e.z); throttle = 0.6;
    }
    // obstacle feelers
    const probe = 9 * T.scale + e.v * 0.25;
    const ahead = blocked(e.x + fwdX(e.h) * probe, e.z + fwdZ(e.h) * probe, 2.5 * T.scale);
    if (ahead) {
      const l = blocked(e.x + fwdX(e.h + 0.8) * probe, e.z + fwdZ(e.h + 0.8) * probe, 2.5 * T.scale);
      const r = blocked(e.x + fwdX(e.h - 0.8) * probe, e.z + fwdZ(e.h - 0.8) * probe, 2.5 * T.scale);
      desired = e.h + (!l ? 1.3 : !r ? -1.3 : 2.6); throttle = Math.min(throttle, 0.45);
    }
    const da = angDiff(e.h, desired), turn = clamp(da, -1, 1) * T.turn;
    e.h += turn * dt; e.turnV = turn;
    e.v = lerp(e.v, e.spd * throttle * (Math.abs(da) > 1.4 ? 0.4 : 1), Math.min(1, dt * 2));
    const px = e.x, pz = e.z;
    e.x += fwdX(e.h) * e.v * dt; e.z += fwdZ(e.h) * e.v * dt;
    const o = { x: e.x, z: e.z };
    if (pushOut(o, 2.2 * T.scale)) e.v *= 0.6;
    e.x = o.x; e.z = o.z;
    if (Math.hypot(e.x - px, e.z - pz) < e.spd * dt * 0.2) e.stuck += dt; else e.stuck = Math.max(0, e.stuck - dt);
    // ramming & separation
    if (P.alive && dist < 4.4 * T.scale) {
      const a = Math.atan2(e.z - P.z, e.x - P.x), push = 4.4 * T.scale - dist;
      e.x += Math.cos(a) * push * 0.5; e.z += Math.sin(a) * push * 0.5; P.x -= Math.cos(a) * push * 0.5; P.z -= Math.sin(a) * push * 0.5;
      if (playing && e.hitT <= 0) { damagePlayer(T.ram || E.bumpDamage, e.x, e.z); e.hitT = E.bumpCooldown; e.v *= -0.5; }
    }
    e.hitT -= dt;
    for (const f of G.enemies) if (f !== e) {
      const ddx = f.x - e.x, ddz = f.z - e.z, d = Math.hypot(ddx, ddz), m = 4.5 * (e.T.scale + f.T.scale) / 2;
      if (d < m && d > 0.01) { const k = (m - d) / d * 0.5; e.x -= ddx * k; e.z -= ddz * k; }
    }
  }
  // keep the pressure on: lost hunters come back after a while
  if (G.mode === 'play' && G.enemies.length < G.enemyTarget) {
    G.reinforceT += dt;
    if (G.reinforceT > Math.max(E.reinforceFastest, E.reinforceSlowest - G.level * E.reinforcePerLevel) / DIFF[G.diff].en) { G.reinforceT = 0; spawnEnemy(G.rand, true); }
  }
}
export function killEnemy(e) {
  G.kills++;
  explode(e.x, e.z, e.T.color, e.type === 'warden'); SFX.boom(e.type === 'warden');
  const kp = e.T.pts * (1 + Math.floor(G.level / CONFIG.scoring.killLevelStep)); G.score += kp; G.pts.kills += kp;
  scene.remove(e.tank.g); e.trail.dispose(); G.enemies.splice(G.enemies.indexOf(e), 1);
  const r = G.rand();
  if (r < CONFIG.enemies.dropChance * DIFF[G.diff].items) G.items.push(makeItem(r < 0.2 ? 'shield' : 'rapid', e.x, e.z));
  updateHud();
}
