import { cleanSeed, clamp } from './core.js';

// ---------- recorded input and replay codes ----------
// Input is recorded once per simulation tick. Tilt makes driving analog, so each tick packs
// throttle and steering as whole steps from -QN to QN, plus a fire bit, into one number.
// Older web codes (NT1) stored on/off key bits; they convert exactly (full key = QN steps).
const B_UP = 1, B_DOWN = 2, B_LEFT = 4, B_RIGHT = 8, B_FIRE = 16;
export const QN = 6, QS = QN * 2 + 1;
export const packIn = (th, tu, fire) => ((th + QN) * QS + (tu + QN)) * 2 + (fire ? 1 : 0);
export const unpackIn = v => { const r = v >> 1; return { thrust: (Math.floor(r / QS) - QN) / QN, turn: (r % QS - QN) / QN, fire: (v & 1) === 1 }; };
const bitsToIn = b => packIn(((b & B_UP) ? QN : 0) - ((b & B_DOWN) ? QN : 0), ((b & B_LEFT) ? QN : 0) - ((b & B_RIGHT) ? QN : 0), b & B_FIRE);
const RLE_V = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ-_.~!*';
const isSym = ch => RLE_V.indexOf(ch) >= 0;
// w symbols per value, then an optional run length in base 36 (digits and lowercase never clash with the symbols)
function encodeInputs(arr, w = 1) {
  let out = '', i = 0;
  while (i < arr.length) {
    const v = arr[i]; let n = 1; while (i + n < arr.length && arr[i + n] === v) n++;
    out += (w === 2 ? RLE_V[v >> 5] + RLE_V[v & 31] : RLE_V[v]) + (n > 1 ? n.toString(36) : ''); i += n;
  }
  return out;
}
function decodeInputs(str, w = 1) {
  const out = []; let i = 0;
  while (i < str.length) {
    let v = 0;
    for (let k = 0; k < w; k++) { const d = RLE_V.indexOf(str[i + k]); if (d < 0) throw new Error('bad input data'); v = v * 32 + d; }
    let j = i + w; while (j < str.length && !isSym(str[j])) j++;
    const n = j > i + w ? parseInt(str.slice(i + w, j), 36) : 1; if (!(n > 0) || out.length + n > 2e6) throw new Error('bad count');
    for (let k = 0; k < n; k++) out.push(v);
    i = j;
  }
  return out;
}
export function makeCode(r) { return ['NP1', r.seed, r.diff, r.level, r.score, r.lives, encodeInputs(r.data, 2)].join('|'); }
export function parseCode(code) {
  const p = (code || '').trim().split('|');
  if (p.length !== 7 || !['NP1', 'NT1', 'SL1'].includes(p[0])) throw new Error('That is not a Neon Tanks replay code.');
  const seed = cleanSeed(p[1]), diff = clamp(parseInt(p[2], 10) | 0, 0, 3), level = clamp(parseInt(p[3], 10) | 0, 1, 99);
  if (!seed) throw new Error('The replay code has no seed.');
  const data = p[0] === 'NP1' ? decodeInputs(p[6], 2) : decodeInputs(p[6]).map(bitsToIn);
  if (data.some(v => v >= QS * QS * 2)) throw new Error('bad input data');
  return { seed, diff, level, score: Math.max(0, parseInt(p[4], 10) | 0), lives: clamp(parseInt(p[5], 10) | 0, 1, 9), data };
}
