import * as THREE from 'three';
import { HOVER, CONFIG, ARENA } from './config.js';
import { fwdX, fwdZ, lerp } from './core.js';
import { scene } from './stage.js';
import { hdr } from './neon.js';
import { flash } from './world.js';
import { burst } from './effects.js';
import { SFX } from './sound.js';
import { G, P } from './state.js';
import { damagePlayer } from './player.js';
import { killEnemy } from './enemies.js';

// ---------- shots ----------
const SHOT_GEO = new THREE.BoxGeometry(0.28, 0.28, 3);
export const shotMatP = new THREE.MeshBasicMaterial({ color: hdr(0x9ffaff, 5) });
export const shotMatE = new THREE.MeshBasicMaterial({ color: hdr(0xff5ae6, 5) });
export const shotMatW = new THREE.MeshBasicMaterial({ color: hdr(0xff4060, 5) });
export function fireShot(x, z, h, owner, mat, speed, dmg) {
  const m = new THREE.Mesh(SHOT_GEO, mat);
  m.position.set(x, HOVER + 0.2, z); m.rotation.y = h; scene.add(m);
  G.shots.push({ m, x, z, vx: fwdX(h) * speed, vz: fwdZ(h) * speed, life: CONFIG.shots.life, owner, dmg });
}
export function hasLOS(x0, z0, x1, z1) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 4);
  for (let i = 1; i < n; i++) { const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t); for (const o of G.obstacles) if (x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) return false; }
  return true;
}

// ---------- shots update ----------
export function updateShots(dt) {
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i];
    s.x += s.vx * dt; s.z += s.vz * dt; s.life -= dt; s.m.position.x = s.x; s.m.position.z = s.z;
    let dead = s.life <= 0 || Math.abs(s.x) > ARENA || Math.abs(s.z) > ARENA;
    if (!dead) for (const o of G.obstacles) if (s.x > o.x0 && s.x < o.x1 && s.z > o.z0 && s.z < o.z1) { dead = true; burst(s.x, HOVER, s.z, s.owner === 'p' ? 0x9ffaff : 0xff5ae6, 10, 10, 0.4); break; }
    if (!dead && s.owner === 'p') {
      for (const e of G.enemies) if (Math.hypot(e.x - s.x, e.z - s.z) < CONFIG.enemies.hitRadius * e.T.scale) {
        dead = true; e.hp -= s.dmg; e.alert = 6; e.flashT = 0.12;
        burst(s.x, HOVER, s.z, e.T.color, 16, 14, 0.5); flash(s.x, 2, s.z, e.T.color, 200, 25, 0.2);
        if (e.hp <= 0) killEnemy(e); else SFX.hit();
        break;
      }
    } else if (!dead && s.owner === 'e' && P.alive && Math.hypot(P.x - s.x, P.z - s.z) < CONFIG.player.hitRadius) {
      dead = true; damagePlayer(s.dmg, s.x - s.vx * 0.05, s.z - s.vz * 0.05);
    }
    if (dead) { scene.remove(s.m); G.shots.splice(i, 1); }
  }
}
