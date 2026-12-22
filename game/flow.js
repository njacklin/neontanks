import { CONFIG, DIFF } from './config.js';
import { $, fwdX, fwdZ, save, cleanSeed, randomSeed, clamp } from './core.js';
import { flash } from './world.js';
import { shock } from './effects.js';
import { SFX } from './sound.js';
import { held, keys } from './input.js';
import { G, P } from './state.js';
import { buildLevel } from './arena.js';
import { resetPlayer } from './player.js';
import { showMsg, updateHud } from './hud.js';
import { platform } from './platform.js';

// ---------- flow ----------
export function levelClear() {
  const S = CONFIG.scoring, bonus = Math.max(0, Math.round((S.parTime - G.levelTime) * S.timeBonusPerSecond)) + S.levelClear * G.level;
  G.score += bonus; G.pts.levels += bonus; G.cleared++; G.mode = 'trans'; G.transT = 2.8; G.next = G.level + 1;
  SFX.clear(); platform.buzz('clear'); showMsg('Level ' + G.level + ' clear', 'Bonus ' + bonus, 2.8);
  flash(P.x, 4, P.z, 0x46f2ff, 1500, 80, 1.2);
  $('warpfx').style.opacity = 0.35; setTimeout(() => { $('warpfx').style.opacity = 0; }, 900);
}
// warps go to the next multiple of 5: levels 1 to 4 go to 5, 5 to 9 go to 10, and so on
export function warpTarget(n) { const w = CONFIG.levels.warpEvery; return Math.floor(n / w) * w + w; }
export function warp(skip) {
  const w = G.warpTube;
  if (w) { P.vx = -fwdX(w.h) * 22; P.vz = -fwdZ(w.h) * 22; G.warping = 1; }
  G.mode = 'trans'; G.transT = 2.4; G.next = G.level + skip; G.score += CONFIG.scoring.warpPerLevel * skip; G.pts.warps += CONFIG.scoring.warpPerLevel * skip; G.warps++;
  SFX.warp(); showMsg('Warp', 'Jumping to level ' + G.next, 2.4);
  $('warpfx').style.opacity = 0.55; setTimeout(() => { $('warpfx').style.opacity = 0; }, 1800);
  for (let i = 0; i < 4; i++) shock(P.x, P.z, 0xff6bf0, 20 + i * 10, 0.8 + i * 0.25);
}
export function enterLevel(n) {
  G.warping = 0; P.tank.g.scale.setScalar(1);
  resetPlayer(); buildLevel(n); P.inv = CONFIG.player.levelStartSafeTime;
  if (!G.replay && n > G.maxLevel) { G.maxLevel = n; save('neontanks.maxLevel', n); }
  G.mode = 'play';
  showMsg('Level ' + n, G.coresTotal + ' cores · ' + G.style + ' arena' + (G.warpTube ? ' · warp tube to level ' + warpTarget(n) : ''), 3);
  updateHud(true);
}
// starts a run; every run records its inputs so it can be replayed exactly
export function newGame(n, opts = {}) {
  SFX.init(); G.page = null; platform.onDrive();
  G.seed = cleanSeed(opts.seed || G.seed) || randomSeed();
  G.diff = clamp(opts.diff == null ? G.diff : opts.diff, 0, 3);
  G.score = opts.score || 0; G.lives = opts.lives || CONFIG.player.lives; G.kills = 0; G.coresAll = 0; G.runTime = 0; G.endPt = null; G.cleared = 0; G.warps = 0; G.itemsGot = 0; G.startLevel = n;
  G.pts = { cores: 0, kills: 0, levels: 0, warps: 0, items: 0, survival: 0 };
  G.replay = opts.replay || null; G.tick = 0; G.acc = 0;
  G.run = { seed: G.seed, diff: G.diff, level: n, score: G.score, lives: G.lives, data: [] };
  held.clear(); for (const k in keys) keys[k] = false;
  $('ov').classList.add('hide'); $('hud').classList.add('on');
  G.hintT = n === 1 && !G.replay ? 10 : 0; $('hint').style.opacity = G.hintT > 0 ? 1 : 0;
  $('hSeed').textContent = G.seed; $('hDiff').textContent = DIFF[G.diff].name;
  $('hRec').textContent = G.replay ? 'Replay' : 'Recording'; $('hRec').style.color = G.replay ? 'var(--gold)' : 'var(--mg)';
  enterLevel(n);
}
