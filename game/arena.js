import * as THREE from 'three';
import { ARENA, CONFIG, DIFF } from './config.js';
import { hashStr, TAU, lerp, rng, headTo, fwdX, fwdZ, clamp } from './core.js';
import { scene } from './stage.js';
import { neonMaterial, hdr, neonGeometry, neonLines } from './neon.js';
import { G } from './state.js';
import { makeCore, makeItem } from './items.js';
import { warpLight, WARP_LEN, WARP_R, makeWarpTube } from './warp.js';
import { spawnEnemy } from './enemies.js';
import { clearTrails } from './tanks.js';
import { updateHud } from './hud.js';

// ---------- level building ----------
const obMat = new THREE.MeshStandardMaterial({ color: 0x0a1020, metalness: 0.6, roughness: 0.28, emissive: 0x1a2c6a, emissiveIntensity: 0.25 });
const obEdge = [0x39ff88, 0xffe14a, 0x3ab8ff, 0xff4fd8].map(c => neonMaterial(hdr(c, 2.6), { width: 0.1, max: 1.4 }));
const BOX = new THREE.BoxGeometry(1, 1, 1), BOX_EDGES = neonGeometry(new THREE.EdgesGeometry(BOX));

export function blocked(x, z, r) {
  if (Math.abs(x) > ARENA - r || Math.abs(z) > ARENA - r) return true;
  for (const o of G.obstacles) if (x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r) return true;
  return false;
}
export function freeSpot(rand, r, avoid = []) {
  for (let i = 0; i < 400; i++) {
    const x = (rand() * 2 - 1) * (ARENA - 15), z = (rand() * 2 - 1) * (ARENA - 15);
    if (blocked(x, z, r)) continue;
    if (Math.hypot(x, z) < 22) continue;
    if (avoid.some(a => Math.hypot(a[0] - x, a[1] - z) < a[2])) continue;
    return [x, z];
  }
  return [(rand() - 0.5) * 100, (rand() - 0.5) * 100];
}

function clearLevel() {
  for (const m of G.obMeshes) scene.remove(m);
  for (const e of G.enemies) { scene.remove(e.tank.g); e.trail.dispose(); }
  clearTrails();
  for (const s of G.shots) scene.remove(s.m);
  for (const it of G.items) scene.remove(it.g);
  for (const c of G.cores) scene.remove(c.g);
  if (G.gate) scene.remove(G.gate.g);
  if (G.warpTube) scene.remove(G.warpTube.g);
  G.warpTube = null; warpLight.intensity = 0;
  G.obstacles = []; G.obMeshes = []; G.enemies = []; G.shots = []; G.items = []; G.cores = []; G.gate = null;
}

// The arena generator: every layout, pickup and hunter comes from one seed,
// so the same seed + difficulty + level always builds the same arena.
const STYLES = ['scatter', 'rings', 'lattice', 'canyons', 'plaza'];
function levelSeed(n) { return hashStr(G.seed + ':' + n + ':' + G.diff); }
// The gap rule for every layout: blocks either join up or leave room to drive between them, and nothing
// crowds the arena's edge. Earlier blocks stay put; a later one that leaves a tight squeeze slides
// clear, or is left out if there's no room for it.
function openGaps(list) {
  const gap = CONFIG.arena.minGap, end = ARENA - gap, out = [];
  // how far apart two blocks are on each axis (negative when they overlap on it)
  const apart = (a, b) => [Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.z - b.z) - (a.d + b.d) / 2];
  const tight = (a, b) => { const [gx, gz] = apart(a, b); return (gx > 0 || gz > 0) && Math.hypot(Math.max(gx, 0), Math.max(gz, 0)) < gap - 1e-6; };
  for (const o of list) {
    // trim anything that reaches into the edge lane
    const x0 = Math.max(o.x - o.w / 2, -end), x1 = Math.min(o.x + o.w / 2, end), z0 = Math.max(o.z - o.d / 2, -end), z1 = Math.min(o.z + o.d / 2, end);
    const b = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h: o.h };
    let near = out.find(q => tight(b, q));
    for (let i = 0; near && i < 12; i++) {
      // slide away along whichever axis is already the more open one
      const [gx, gz] = apart(b, near);
      if (gx > gz) b.x += (b.x < near.x ? -1 : 1) * (gap - gx); else b.z += (b.z < near.z ? -1 : 1) * (gap - gz);
      near = out.find(q => tight(b, q));
    }
    if (!near && Math.abs(b.x) + b.w / 2 <= end + 1e-6 && Math.abs(b.z) + b.d / 2 <= end + 1e-6) out.push(b);
  }
  return out;
}
function genObstacles(n, rand) {
  const out = [], style = STYLES[Math.floor(rand() * STYLES.length)], dens = 1 + Math.min(n, 12) * 0.12;
  const box = (x, z, w, d, h) => out.push({ x, z, w, d, h: h || 5 + rand() * (rand() < 0.2 ? 34 : 14) });
  const scatter = k => { for (let i = 0; i < k; i++) { let w = 5 + rand() * 14, d = 5 + rand() * 14; if (rand() < 0.25) { w *= 2; d *= 0.5; } box((rand() * 2 - 1) * (ARENA - 25), (rand() * 2 - 1) * (ARENA - 25), w, d); } };
  if (style === 'scatter') scatter(Math.round(18 * dens));
  else if (style === 'rings') {
    const rings = 2 + Math.floor(rand() * 2);
    for (let r = 0; r < rings; r++) { const R = 55 + r * 45, k = 10 + r * 6, off = rand() * TAU; for (let i = 0; i < k; i++) if (rand() > 0.18) { const a = off + i / k * TAU, s = 6 + rand() * 4; box(Math.cos(a) * R, Math.sin(a) * R, s, s); } }
    scatter(Math.round(6 * dens));
  } else if (style === 'lattice') {
    const step = 50 + Math.floor(rand() * 3) * 10;
    for (let x = -ARENA + step; x < ARENA - 10; x += step) for (let z = -ARENA + step; z < ARENA - 10; z += step) {
      if (rand() < 0.3) continue; const along = rand() < 0.5, L = step * (0.45 + rand() * 0.35);
      box(x, z, along ? L : 5, along ? 5 : L, 6 + rand() * 10);
    }
  } else if (style === 'canyons') {
    const walls = 4 + Math.floor(rand() * 3), alongX = rand() < 0.5;
    for (let i = 0; i < walls; i++) {
      const c = lerp(-ARENA + 45, ARENA - 70, i / (walls - 1)) + (rand() - 0.5) * 12, gaps = [rand() * 2 - 1, rand() * 2 - 1].map(g => g * (ARENA - 40));
      // every gap is wide enough to drive through, including the ones at the arena's edges
      const gap = CONFIG.arena.minGap, end = ARENA - gap;
      let p = -end;
      while (p < end - 8) {
        const len = Math.min(18 + rand() * 40, end - p), mid = p + len / 2;
        if (!gaps.some(g => Math.abs(g - mid) < 22)) box(alongX ? mid : c, alongX ? c : mid, alongX ? len : 5, alongX ? 5 : len, 7 + rand() * 9);
        p += len + gap;
      }
    }
  } else {
    const k = 8 + Math.floor(rand() * 6), R = 38 + rand() * 20;
    for (let i = 0; i < k; i++) { const a = i / k * TAU, s = 6 + rand() * 5; box(Math.cos(a) * R, Math.sin(a) * R, s, s, 20 + rand() * 25); }
    scatter(Math.round(12 * dens));
  }
  return { style, list: openGaps(out) };
}
export function buildLevel(n) {
  clearLevel();
  const rand = G.rand = rng(levelSeed(n)), D = DIFF[G.diff];
  G.level = n; G.levelTime = 0; G.coresGot = 0; G.coreT = 0; G.lostTo = null; G.reinforceT = 0; G.overT = 0; G.diedThisLevel = false;
  const spawn = [0, ARENA - 30];
  const gen = genObstacles(n, rand); G.style = gen.style;
  gen.list.forEach((o, i) => {
    if (Math.hypot(o.x, o.z) < 28 || Math.hypot(o.x - spawn[0], o.z - spawn[1]) < 28) return;
    const { x, z, w, d, h } = o;
    G.obstacles.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h });
    const mat = obEdge[(i + n) % 4];
    const m = new THREE.Mesh(BOX, obMat); m.scale.set(w, h, d); m.position.set(x, h / 2, z);
    const e = neonLines(BOX_EDGES, mat); e.scale.copy(m.scale); e.position.copy(m.position);
    scene.add(m, e); G.obMeshes.push(m, e);
  });
  const L = CONFIG.levels;
  // cores
  G.coresTotal = Math.min(L.coresBase + n, L.coresMax);
  const taken = [[spawn[0], spawn[1], 30]];
  for (let i = 0; i < G.coresTotal; i++) { const p = freeSpot(rand, 4, taken); taken.push([p[0], p[1], 30]); G.cores.push(makeCore(p[0], p[1])); }
  // drive-over power-ups, fewer on harder settings
  const pool = ['shield', 'rapid', 'shield', 'speed', 'rapid', 'cloak', 'shield', 'speed', 'rapid', 'shield', 'speed'];
  const nItems = Math.round((L.powerupsBase + Math.min(n, L.powerupsLevelCap) * L.powerupsPerLevel) * D.items);
  for (let i = 0; i < nItems; i++) {
    let k = pool[i % pool.length]; if (k === 'cloak' && n < 2) k = 'shield';
    const p = freeSpot(rand, 3, taken); taken.push([p[0], p[1], 14]); G.items.push(makeItem(k, p[0], p[1]));
  }
  // a warp tube in a far corner on most levels, mouth facing the middle
  G.warpTube = null;
  if (rand() < L.warpChance) {
    const sx = rand() < 0.5 ? -1 : 1, sz = rand() < 0.75 ? -1 : 1, alongX = rand() < 0.5;
    const mx = alongX ? sx * (ARENA - 36) : sx * (ARENA - 14), mz = alongX ? sz * (ARENA - 14) : sz * (ARENA - 36);
    const h = alongX ? headTo(-sx, 0) : headTo(0, -sz);
    // clear space for it
    const ax = mx + fwdX(h) * 34, az = mz + fwdZ(h) * 34, ex = mx - fwdX(h) * WARP_LEN, ez = mz - fwdZ(h) * WARP_LEN;
    const bx0 = Math.min(ax, ex) - WARP_R - 6, bx1 = Math.max(ax, ex) + WARP_R + 6;
    const bz0 = Math.min(az, ez) - WARP_R - 6, bz1 = Math.max(az, ez) + WARP_R + 6;
    for (let i = G.obstacles.length - 1; i >= 0; i--) { const o = G.obstacles[i]; if (o.x1 > bx0 - 8 && o.x0 < bx1 + 8 && o.z1 > bz0 - 8 && o.z0 < bz1 + 8) { G.obstacles.splice(i, 1); for (const m of G.obMeshes.splice(i * 2, 2)) scene.remove(m); } }
    G.warpTube = makeWarpTube(mx, mz, h);
  }
  // hunters
  G.enemyTarget = clamp(Math.round((L.huntersBase + (n - 1) * L.huntersPerLevel) * D.en), 1, L.huntersMax);
  for (let i = 0; i < G.enemyTarget; i++) spawnEnemy(rand);
  updateHud(true);
}
