import { ARENA } from './config.js';
import { clamp } from './core.js';
import { G } from './state.js';

// ---------- collisions ----------
export function pushOut(o, r) {
  let hit = false;
  for (const b of G.obstacles) {
    const cx = clamp(o.x, b.x0, b.x1), cz = clamp(o.z, b.z0, b.z1), dx = o.x - cx, dz = o.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      hit = true;
      if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d; o.x += dx * k; o.z += dz * k; }
      else { const l = o.x - b.x0, rr = b.x1 - o.x, t = o.z - b.z0, bb = b.z1 - o.z, m = Math.min(l, rr, t, bb); if (m === l) o.x = b.x0 - r; else if (m === rr) o.x = b.x1 + r; else if (m === t) o.z = b.z0 - r; else o.z = b.z1 + r; }
    }
  }
  const lim = ARENA - r;
  if (o.x < -lim || o.x > lim || o.z < -lim || o.z > lim) { o.x = clamp(o.x, -lim, lim); o.z = clamp(o.z, -lim, lim); hit = true; }
  return hit;
}
