import * as THREE from 'three';
import { CONFIG } from './config.js';
import { clamp } from './core.js';
import { scene } from './stage.js';
import { neonGeometry, neonMaterial, hdr, neonLines, ribbonGeometry, ribbonMaterial } from './neon.js';
import { glowSprite, GLOW } from './world.js';
import { G, P } from './state.js';

// ---------- tank model ----------
function wedgeGeometry(s = 1) {
  const N = [0, 0, -2.6], T = [0, 0.05, 1.5], L = [-1.6, 0, 0.7], R = [1.6, 0, 0.7], U = [0, 0.75, 0.35], D = [0, -0.45, 0.35];
  const tris = [N, L, U, N, U, R, N, D, L, N, R, D, T, U, L, T, R, U, T, L, D, T, D, R];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat().map(v => v * s), 3));
  g.computeVertexNormals(); return g;
}
function finGeometry() {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0.9, 1.2, 0, 0, 1.4, 0, 0, 0, 0, 0, 1.4, 0, 0.9, 1.2], 3));
  g.computeVertexNormals(); return g;
}
const WEDGE = wedgeGeometry(1), WEDGE_EDGES = neonGeometry(new THREE.EdgesGeometry(WEDGE)), FIN = finGeometry(), FIN_EDGES = neonGeometry(new THREE.EdgesGeometry(FIN));

const POOL_GEO = new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2);
export function makeTank(color, scale = 1) {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0a1222, metalness: 0.85, roughness: 0.22, emissive: color, emissiveIntensity: 0.14, flatShading: true, transparent: true, opacity: 1 });
  const edgeMat = neonMaterial(hdr(color, 2.3));
  body.add(new THREE.Mesh(WEDGE, bodyMat));
  body.add(neonLines(WEDGE_EDGES, edgeMat));
  for (const sx of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(sx * 0.95, 0.1, 0.25); f.rotation.z = sx * -0.35;
    f.add(new THREE.Mesh(FIN, bodyMat)); f.add(neonLines(FIN_EDGES, edgeMat)); body.add(f);
  }
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: hdr(color, 4) }));
  core.position.set(0, 0.42, 0.1); body.add(core);
  const engine = glowSprite(color, 2.2, 0.7); engine.position.set(0, 0.05, 1.65); body.add(engine);
  // a soft halo around the tank, and a pool of its light lying flat on the floor
  const halo = glowSprite(color, 3.4, 0.2); g.add(halo);
  const pool = new THREE.Mesh(POOL_GEO, new THREE.MeshBasicMaterial({ map: GLOW, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.3 })); g.add(pool);
  g.scale.setScalar(scale);
  scene.add(g);
  return { g, body, bodyMat, edgeMat, engine, core, halo, pool };
}

// A snail trail: a ribbon on the floor along the path a tank has driven. Every point remembers when it
// was laid down and fades out over cfg.life seconds, even while the tank sits still.
export class Trail {
  constructor(color, cfg) {
    this.n = cfg.points; this.life = cfg.life; this.spacing = cfg.spacing; this.pts = []; // newest first, each [x, z, time]
    this.geo = ribbonGeometry(this.n);
    this.mesh = new THREE.Mesh(this.geo, ribbonMaterial(color));
    this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  reset() { this.pts = []; this.draw(); }
  // pts[0] rides along with the tank; the ones behind it stay where they were laid down
  push(x, z) {
    const p = this.pts, now = G.time;
    if (p.length < 2) p.unshift([x, z, now]);
    else {
      p[0] = [x, z, now];
      if (Math.hypot(x - p[1][0], z - p[1][1]) >= this.spacing) p.unshift([x, z, now]);
    }
  }
  draw(k = 1) {
    const C = CONFIG.trail, p = this.pts, now = G.time, { position, glow } = this.geo.attributes;
    // forget points that have faded out (the last one kept is fully dark, so the end never pops)
    while (p.length > this.n || (p.length > 1 && now - p[p.length - 2][2] > this.life)) p.pop();
    let nx = 0, nz = 0;
    for (let i = 0; i < p.length; i++) {
      // sideways direction, from the points on either side; doubling straight back keeps the last one
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = a[0] - b[0], dz = a[1] - b[1], l = Math.hypot(dx, dz);
      if (l > 1e-3) { nx = -dz / l * C.width / 2; nz = dx / l * C.width / 2; }
      const g = (1 - clamp((now - p[i][2]) / this.life, 0, 1)) ** 1.5 * C.brightness * k;
      position.setXYZ(i * 2, p[i][0] - nx, C.height, p[i][1] - nz); position.setXYZ(i * 2 + 1, p[i][0] + nx, C.height, p[i][1] + nz);
      glow.setX(i * 2, g); glow.setX(i * 2 + 1, g);
    }
    this.geo.setDrawRange(0, Math.max(0, p.length - 1) * 6);
    position.needsUpdate = glow.needsUpdate = true;
  }
  dispose() { scene.remove(this.mesh); this.geo.dispose(); this.mesh.material.dispose(); }
}
// trails left behind by destroyed tanks finish fading on their own
const leftovers = [];
export const leaveTrail = trail => leftovers.push(trail);
export function fadeTrails() {
  for (let i = leftovers.length - 1; i >= 0; i--) {
    const t = leftovers[i]; t.draw();
    if (!t.pts.length || G.time - t.pts[0][2] > t.life) { t.dispose(); leftovers.splice(i, 1); }
  }
}
export function clearTrails() { for (const t of leftovers.splice(0)) t.dispose(); }

// the player's own tank
P.tank = makeTank(0x46f2ff); P.trail = new Trail(0x46f2ff, CONFIG.trail.player);
