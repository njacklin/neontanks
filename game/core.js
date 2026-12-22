// ---------- small helpers ----------
export const $ = id => document.getElementById(id);
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const headTo = (dx, dz) => Math.atan2(-dx, -dz);
export const fwdX = h => -Math.sin(h), fwdZ = h => -Math.cos(h);
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const cleanSeed = s => (s || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12);
export const randomSeed = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)]; return s; };

// ---------- saved data ----------
let store = null;
try { store = window.localStorage; } catch (e) { store = null; }
export const load = (k, d) => { try { const v = store && store.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
// the game used to be called Shardline: carry its saved data over once
try { if (store) for (const k of ['best', 'maxLevel', 'cockpit', 'muted', 'seed', 'diff', 'saved']) { const o = store.getItem('shardline.' + k); if (o != null && store.getItem('neontanks.' + k) == null) store.setItem('neontanks.' + k, o); } } catch (e) { /* storage unavailable */ }
export const save = (k, v) => { try { store && store.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };
