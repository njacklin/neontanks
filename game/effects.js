import * as THREE from 'three';
import { TAU } from './core.js';
import { scene } from './stage.js';
import { hdr, neonGeometry, neonLines, neonMaterial } from './neon.js';
import { GLOW, lights, flash } from './world.js';

// ---------- effects: particles, rings, shards ----------
const PMAX = 1400;
const parts = { pos: new Float32Array(PMAX * 3), col: new Float32Array(PMAX * 3), v: new Float32Array(PMAX * 3), life: new Float32Array(PMAX), max: new Float32Array(PMAX), base: new Float32Array(PMAX * 3), i: 0 };
{
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(parts.pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(parts.col, 3));
  parts.geo = g;
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.7, map: GLOW, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; scene.add(pts);
  for (let i = 0; i < PMAX; i++) parts.pos[i * 3 + 1] = -999;
}
export function burst(x, y, z, color, n, speed, life) {
  const c = new THREE.Color(color);
  for (let k = 0; k < n; k++) {
    const i = parts.i = (parts.i + 1) % PMAX, o = i * 3;
    const th = Math.random() * TAU, u = Math.random() * 2 - 1, s = speed * (0.3 + Math.random() * 0.7), q = Math.sqrt(1 - u * u);
    parts.pos[o] = x; parts.pos[o + 1] = y; parts.pos[o + 2] = z;
    parts.v[o] = Math.cos(th) * q * s; parts.v[o + 1] = Math.abs(u) * s * 0.8 + 2; parts.v[o + 2] = Math.sin(th) * q * s;
    parts.life[i] = parts.max[i] = life * (0.5 + Math.random() * 0.5);
    parts.base[o] = c.r * 2.5; parts.base[o + 1] = c.g * 2.5; parts.base[o + 2] = c.b * 2.5;
  }
}
function updateParticles(dt) {
  for (let i = 0; i < PMAX; i++) {
    if (parts.life[i] <= 0) continue;
    const o = i * 3; parts.life[i] -= dt;
    if (parts.life[i] <= 0) { parts.pos[o + 1] = -999; continue; }
    parts.v[o + 1] -= 18 * dt;
    parts.pos[o] += parts.v[o] * dt; parts.pos[o + 1] += parts.v[o + 1] * dt; parts.pos[o + 2] += parts.v[o + 2] * dt;
    if (parts.pos[o + 1] < 0.1) { parts.pos[o + 1] = 0.1; parts.v[o + 1] *= -0.4; parts.v[o] *= 0.7; parts.v[o + 2] *= 0.7; }
    const a = parts.life[i] / parts.max[i];
    parts.col[o] = parts.base[o] * a; parts.col[o + 1] = parts.base[o + 1] * a; parts.col[o + 2] = parts.base[o + 2] * a;
  }
  parts.geo.attributes.position.needsUpdate = true; parts.geo.attributes.color.needsUpdate = true;
}
const rings = [];
for (let i = 0; i < 8; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); rings.push({ m, t: 0, life: 1, size: 10 });
}
export function shock(x, z, color, size, life) {
  const r = rings.find(q => q.t <= 0) || rings[0];
  r.m.position.set(x, 0.3, z); r.m.material.color.copy(hdr(color, 3)); r.t = r.life = life; r.size = size; r.m.visible = true;
}
const shards = [];
{
  const geo = neonGeometry(new THREE.EdgesGeometry(new THREE.TetrahedronGeometry(0.6)));
  for (let i = 0; i < 48; i++) { const m = neonLines(geo, neonMaterial(0xffffff)); m.visible = false; scene.add(m); shards.push({ m, v: new THREE.Vector3(), spin: new THREE.Vector3(), t: 0 }); }
}
function debris(x, y, z, color, n) {
  for (let k = 0; k < n; k++) {
    const s = shards.find(q => q.t <= 0); if (!s) return;
    s.m.position.set(x, y, z); s.m.material.color.copy(hdr(color, 3)); s.m.visible = true; s.t = 1.6 + Math.random();
    s.v.set((Math.random() - 0.5) * 30, 8 + Math.random() * 14, (Math.random() - 0.5) * 30);
    s.spin.set(Math.random() * 10, Math.random() * 10, Math.random() * 10);
  }
}
export function updateFx(dt) {
  updateParticles(dt);
  for (const r of rings) if (r.t > 0) {
    r.t -= dt; const k = 1 - r.t / r.life; r.m.scale.setScalar(0.5 + k * r.size); r.m.material.opacity = (1 - k) ** 1.5;
    if (r.t <= 0) r.m.visible = false;
  }
  for (const s of shards) if (s.t > 0) {
    s.t -= dt; s.v.y -= 25 * dt; s.m.position.addScaledVector(s.v, dt);
    if (s.m.position.y < 0.3) { s.m.position.y = 0.3; s.v.y *= -0.45; s.v.x *= 0.7; s.v.z *= 0.7; }
    s.m.rotation.x += s.spin.x * dt; s.m.rotation.y += s.spin.y * dt; s.m.material.opacity = Math.min(1, s.t);
    if (s.t <= 0) s.m.visible = false;
  }
  for (const l of lights) if (l.t > 0) { l.t -= dt; l.L.intensity = Math.max(0, l.t / l.life) ** 2 * l.max; } else l.L.intensity = 0;
}
export function explode(x, z, color, big) {
  burst(x, 1.6, z, color, big ? 140 : 60, big ? 34 : 22, big ? 1.4 : 0.9);
  burst(x, 1.6, z, 0xffffff, big ? 50 : 20, big ? 20 : 14, 0.6);
  shock(x, z, color, big ? 26 : 14, big ? 0.9 : 0.6);
  debris(x, 1.6, z, color, big ? 10 : 5);
  flash(x, 3, z, color, big ? 900 : 380, big ? 70 : 40, big ? 0.9 : 0.5);
}
