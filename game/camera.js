import * as THREE from 'three';
import { HOVER } from './config.js';
import { lerp, clamp, fwdX, fwdZ } from './core.js';
import { camera } from './stage.js';
import { G, P } from './state.js';

// ---------- visuals sync ----------
export function syncTank(tank, trail, x, z, h, turnV, t, phase, alpha = 1) {
  const bob = Math.sin(t * 2.2 + phase) * 0.18;
  tank.g.position.set(x, HOVER + bob, z); tank.g.rotation.y = h;
  tank.body.rotation.z = lerp(tank.body.rotation.z, clamp(turnV, -2.5, 2.5) * 0.12, 0.15);
  tank.body.rotation.x = Math.sin(t * 1.7 + phase) * 0.03;
  tank.core.rotation.y = t * 3;
  tank.pool.position.y = (0.08 - tank.g.position.y) / tank.g.scale.y;
  tank.bodyMat.opacity = alpha; tank.edgeMat.opacity = alpha; tank.halo.material.opacity = 0.2 * alpha; tank.pool.material.opacity = 0.3 * alpha;
  trail.push(x + Math.sin(h) * 1.4, HOVER + bob, z + Math.cos(h) * 1.4);
  trail.write(alpha);
}
const camPos = new THREE.Vector3(0, 30, 150), camLook = new THREE.Vector3();
let camFit = 1;
// how much of the way from the tank to the camera is clear of blocks, 0 to 1
function camRoom(ax, ay, az, bx, by, bz) {
  const M = 0.5, a = [ax, ay, az], d = [bx - ax, by - ay, bz - az]; let room = 1;
  for (const o of G.obstacles) {
    const lo = [o.x0 - M, -9, o.z0 - M], hi = [o.x1 + M, o.h + M, o.z1 + M]; let t0 = -Infinity, t1 = Infinity;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-6) { if (a[i] < lo[i] || a[i] > hi[i]) t1 = -Infinity; continue; }
      const p = (lo[i] - a[i]) / d[i], q = (hi[i] - a[i]) / d[i]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
    }
    if (t0 >= 0 && t0 < t1 && t0 < room) room = t0;
  }
  return room;
}
export function updateCamera(dt) {
  const t = G.time;
  let tx, ty, tz, lx, ly, lz;
  if (G.endPt && (G.mode === 'over' || (G.mode === 'play' && !P.alive && G.lives <= 0))) {
    const e = G.endPt; e.a += dt * 0.35; const r = 20 + Math.min(14, (e.t = (e.t || 0) + dt) * 3);
    tx = e.x + Math.sin(e.a) * r; tz = e.z + Math.cos(e.a) * r; ty = 7 + Math.min(10, e.t * 2); lx = e.x; ly = 1.5; lz = e.z;
  } else if (G.mode === 'title' || G.mode === 'over' || (!P.alive && G.mode !== 'trans' && G.lives <= 0)) {
    const a = t * 0.07; tx = Math.sin(a) * 170; tz = Math.cos(a) * 170; ty = 46; lx = 0; ly = 4; lz = 0;
  } else if (G.cockpit && P.alive) {
    const fx = fwdX(P.h), fz = fwdZ(P.h);
    tx = P.x + fx * 1.4; ty = HOVER + 1.4; tz = P.z + fz * 1.4; lx = P.x + fx * 30; ly = HOVER + 0.6; lz = P.z + fz * 30;
    camPos.set(tx, ty, tz);
  } else {
    const fx = fwdX(P.h), fz = fwdZ(P.h), dist = P.alive ? 12 : 22;
    tx = P.x - fx * dist; ty = P.alive ? 5.2 : 14; tz = P.z - fz * dist; lx = P.x + fx * 10; ly = 2.2; lz = P.z + fz * 10;
  }
  const k = 1 - Math.exp(-dt * (G.mode === 'title' ? 2 : G.endPt && !P.alive ? 1.6 : 6));
  camPos.x = lerp(camPos.x, tx, k); camPos.y = lerp(camPos.y, ty, k); camPos.z = lerp(camPos.z, tz, k);
  camLook.x = lerp(camLook.x, lx, Math.min(1, k * 1.6)); camLook.y = lerp(camLook.y, ly, Math.min(1, k * 1.6)); camLook.z = lerp(camLook.z, lz, Math.min(1, k * 1.6));
  camera.position.copy(camPos);
  // Walls are only solid from the outside, so the camera must never end up in one or behind one.
  // If a block is in the way, slide in towards the tank (and up a little, to see over it) at once, then ease back out.
  const eye = G.endPt && (G.mode === 'over' || !P.alive) ? G.endPt : G.mode === 'title' || G.mode === 'over' ? null : P;
  if (eye && !(G.cockpit && P.alive)) {
    const room = camRoom(eye.x, 2.4, eye.z, camPos.x, camPos.y, camPos.z);
    camFit = Math.min(room, lerp(camFit, 1, 1 - Math.exp(-dt * 4)));
    camera.position.set(lerp(eye.x, camPos.x, camFit), lerp(2.4, camPos.y, camFit) + (1 - camFit) * 2.2, lerp(eye.z, camPos.z, camFit));
  } else camFit = 1;
  G.shake = Math.max(0, G.shake - dt * 2.5);
  if (G.shake > 0) { const s = G.shake * 0.35; camera.position.x += (Math.random() - 0.5) * s; camera.position.y += (Math.random() - 0.5) * s; camera.position.z += (Math.random() - 0.5) * s; }
  camera.lookAt(camLook);
  const targetFov = P.speedT > 0 && G.mode === 'play' ? 80 : 68;
  if (Math.abs(camera.fov - targetFov) > 0.1) { camera.fov = lerp(camera.fov, targetFov, Math.min(1, dt * 3)); camera.updateProjectionMatrix(); }
}
