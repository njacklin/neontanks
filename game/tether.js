import * as THREE from 'three';
import { CONFIG } from './config.js';
import { TAU, clamp, lerp } from './core.js';
import { scene } from './stage.js';
import { ribbonGeometry, ribbonMaterial } from './neon.js';
import { G, P } from './state.js';

// ---------- the tether (visual only, never touches the game rules) ----------
// Go too long without a core and a dashed line on the floor leads to the closest one. It picks its target
// once and sticks with it until a core is collected, so following it always gets you there. With every
// core in hand, it leads to the gate instead. Walls hide it: finding the way around is up to the player.
const mesh = new THREE.Mesh(ribbonGeometry(2), ribbonMaterial(0x46f2ff, CONFIG.tether.dash));
mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
let shownAt = 0;
export function updateTether() {
  const C = CONFIG.tether, { position, along, glow } = mesh.geometry.attributes;
  const driving = P.alive && (G.mode === 'play' || G.mode === 'paused');
  if (driving && !G.lostTo && G.levelTime - G.coreT >= C.after) {
    const far = o => Math.hypot(o.x - P.x, o.z - P.z);
    G.lostTo = G.cores.length ? G.cores.reduce((a, b) => far(b) < far(a) ? b : a) : G.gate;
    shownAt = G.time;
  }
  mesh.visible = driving && !!G.lostTo;
  if (!mesh.visible) return;
  const to = G.lostTo, dx = to.x - P.x, dz = to.z - P.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * C.width / 2, nz = dx / l * C.width / 2;
  const since = G.time - shownAt, k = clamp(since / C.fadeIn, 0, 1) * lerp(C.glow[0], C.glow[1], 0.5 - 0.5 * Math.cos(since / C.pulse * TAU));
  [P, to].forEach((o, i) => {
    position.setXYZ(i * 2, o.x - nx, C.height, o.z - nz); position.setXYZ(i * 2 + 1, o.x + nx, C.height, o.z + nz);
    // measured from the target, so the dashes hold their place on the floor while the player drives
    for (const v of [i * 2, i * 2 + 1]) { along.setX(v, i ? 0 : l); glow.setX(v, k); }
  });
  mesh.material.uniforms.uShift.value = since * C.flow % (C.dash * 2);
  position.needsUpdate = along.needsUpdate = glow.needsUpdate = true;
}
