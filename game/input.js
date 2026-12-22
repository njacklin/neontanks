import { unpackIn } from './replays.js';
import { SFX } from './sound.js';
import { G } from './state.js';
import { newGame } from './flow.js';
import { refreshOptions, toggleView } from './options.js';
import { closePage, pause, resume, playFromTitle } from './menus.js';

// ---------- input ----------
export const keys = {};
const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'fire', ShiftLeft: 'fire', ShiftRight: 'fire' };
export const held = new Set(); // physical keys down, so letting go of one key doesn't cancel another bound to the same action
const inField = e => e.target && e.target.closest && e.target.closest('input,textarea,select');
const onButton = e => e.target && e.target.closest && e.target.closest('button'); // Enter already clicks a focused button
window.addEventListener('keydown', e => {
  if (inField(e)) return;
  const k = KEYMAP[e.code];
  if (k) { held.add(e.code); keys[k] = true; if (G.mode === 'play') e.preventDefault(); }
  if (e.repeat) return;
  if (e.code === 'Escape' && G.page) { closePage(); return; }
  if ((e.code === 'KeyP' || e.code === 'Escape') && G.mode === 'play') pause();
  else if ((e.code === 'KeyP' || e.code === 'Escape') && G.mode === 'paused') resume();
  else if (e.code === 'KeyM') { SFX.setMuted(!SFX.muted); refreshOptions(); }
  else if (e.code === 'KeyV') { toggleView(); refreshOptions(); }
  else if (e.code === 'Enter' && G.mode === 'title' && !G.page && !onButton(e)) playFromTitle(1);
  else if (e.code === 'Enter' && G.mode === 'over' && !onButton(e)) newGame(1, { seed: G.seed, diff: G.diff });
});
export const IN = { thrust: 0, turn: 0, fire: false };
export function setIn(v) { const u = unpackIn(v); IN.thrust = u.thrust; IN.turn = u.turn; IN.fire = u.fire; }
window.addEventListener('keyup', e => {
  const k = KEYMAP[e.code]; if (!k) return;
  held.delete(e.code);
  keys[k] = [...held].some(c => KEYMAP[c] === k);
});
window.addEventListener('blur', () => { held.clear(); for (const k in keys) keys[k] = false; if (G.mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') pause(); });
