import * as THREE from 'three';
import { CONFIG } from './config.js';
import { clamp } from './core.js';
import { scene } from './stage.js';
import { neonGeometry, neonMaterial, hdr, neonLines } from './neon.js';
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

export class Trail {
  // every segment remembers when it was laid down and fades out over cfg.life seconds, even while you sit still
  constructor(color, cfg) {
    const n = cfg.points;
    this.n = n; this.life = cfg.life; this.pts = []; this.color = new THREE.Color(color);
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3); this.col = new Float32Array(n * 2 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx); this.geo = g;
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; scene.add(this.mesh);
  }
  reset(x, y, z) { const t = G.time - this.life; this.pts = []; for (let i = 0; i < this.n; i++) this.pts.push([x, y, z, t]); this.write(); }
  push(x, y, z) {
    const h = this.pts[0], now = G.time, sp = CONFIG.trail.spacing;
    if (!h) { this.reset(x, y, z); return; }
    if ((h[0] - x) ** 2 + (h[2] - z) ** 2 > sp * sp) { this.pts.unshift([x, y, z, now]); this.pts.length = this.n; }
    else { h[0] = x; h[1] = y; h[2] = z; h[3] = now; }
    this.write();
  }
  write(k = 1) {
    if (!this.pts.length) return;
    const C = CONFIG.trail, now = G.time;
    for (let i = 0; i < this.n; i++) {
      const p = this.pts[i] || this.pts[this.pts.length - 1], age = clamp((now - p[3]) / this.life, 0, 1);
      const a = (1 - age) ** 1.5 * (1 - i / this.n) ** 0.5 * C.brightness * k, o = i * 6;
      this.pos[o] = p[0]; this.pos[o + 1] = p[1] + C.bottom; this.pos[o + 2] = p[2];
      this.pos[o + 3] = p[0]; this.pos[o + 4] = p[1] + C.top; this.pos[o + 5] = p[2];
      for (let j = 0; j < 2; j++) { this.col[o + j * 3] = this.color.r * a; this.col[o + j * 3 + 1] = this.color.g * a; this.col[o + j * 3 + 2] = this.color.b * a; }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.color.needsUpdate = true;
  }
  dispose() { scene.remove(this.mesh); this.geo.dispose(); this.mesh.material.dispose(); }
}

// the player's own tank
P.tank = makeTank(0x46f2ff); P.trail = new Trail(0x46f2ff, CONFIG.trail.player);
