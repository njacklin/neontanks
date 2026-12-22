import { CONFIG } from './config.js';
import { load, cleanSeed, randomSeed, clamp } from './core.js';
import { makeCode, parseCode } from './replays.js';

// ---------- game state ----------
export const G = {
  mode: 'title', level: 1, score: 0, lives: CONFIG.player.lives, best: load('neontanks.best', 0), maxLevel: load('neontanks.maxLevel', 1), cockpit: load('neontanks.cockpit', false),
  obstacles: [], obMeshes: [], enemies: [], shots: [], items: [], cores: [], coresTotal: 0, coresGot: 0, gate: null,
  time: 0, levelTime: 0, shake: 0, msgT: 0, hintT: 0, transT: 0, reinforceT: 0, overT: 0,
  seed: cleanSeed(load('neontanks.seed', '')) || randomSeed(), diff: clamp(load('neontanks.diff', 1) | 0, 0, 3), rand: Math.random,
  coreT: 0, lostTo: null, // when the last core was collected (in levelTime), and what the tether points a lost player to
  run: null, replay: null, tick: 0, acc: 0,
  page: null, pageBack: null, pageFrom: null // the open menu page, the screen behind it, and the button that opened it
};
window.__shardline = G;
G.api = { makeCode: r => makeCode(r), parseCode: c => parseCode(c) };

export const P = {
  x: 0, z: 0, h: 0, vx: 0, vz: 0, turnV: 0, shield: CONFIG.player.shield, energy: 1, fireHeld: true, fireBuf: 0, shotT: -9, alive: true, respawnT: 0, inv: 0, fireCD: 0, side: 1,
  speedT: 0, rapidT: 0, cloakT: 0, tank: null, trail: null // the tank and its trail are built in tanks.js
};
G.api.P = P;
