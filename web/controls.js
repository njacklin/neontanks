import { $, load, save } from '../game/core.js';
import { packIn, QN } from '../game/replays.js';
import { SFX } from '../game/sound.js';
import { keys } from '../game/input.js';
import { G } from '../game/state.js';
import { openPage, pause } from '../game/menus.js';
import { applyPanels, drawOptions } from '../game/options.js';

// ---------- web controls ----------
// The keyboard, plus an on-screen stick and Fire button on touch screens.
const touch = { x: 0, y: 0, id: null, fire: false };
if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) $('touch').classList.add('on');
{
  const stick = $('stick'), knob = $('knob');
  const move = (cx, cy) => {
    const r = stick.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2), m = r.width / 2;
    const l = Math.min(1, Math.hypot(dx, dy) / m), a = Math.atan2(dy, dx);
    touch.x = Math.cos(a) * l; touch.y = Math.sin(a) * l;
    knob.style.transform = `translate(${touch.x * m * 0.6}px,${touch.y * m * 0.6}px)`;
  };
  stick.addEventListener('pointerdown', e => { touch.id = e.pointerId; stick.setPointerCapture(e.pointerId); move(e.clientX, e.clientY); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === touch.id) move(e.clientX, e.clientY); });
  const letGo = () => { touch.id = null; touch.x = touch.y = 0; knob.style.transform = ''; };
  // for pausing, when the controls vanish from under your fingers
  touch.reset = () => { letGo(); touch.fire = false; };
  const end = e => { if (e.pointerId === touch.id) letGo(); };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  const fb = $('fireBtn');
  fb.addEventListener('pointerdown', e => { e.preventDefault(); touch.fire = true; SFX.init(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) fb.addEventListener(ev, () => { touch.fire = false; });
  // touchend as well as click, because a second finger gets no click while a thumb is on the stick
  const pb = $('pauseBtn'), tapPause = e => { e.preventDefault(); if (G.mode === 'play') pause(); };
  pb.addEventListener('touchend', tapPause); pb.addEventListener('click', tapPause);
}

// keys and stick are all or nothing: full throttle and full lock, or none
function readInput() {
  const up = keys.up || touch.y < -0.35, down = keys.down || touch.y > 0.35, left = keys.left || touch.x < -0.35, right = keys.right || touch.x > 0.35;
  return packIn((up ? QN : 0) - (down ? QN : 0), (left ? QN : 0) - (right ? QN : 0), keys.fire || touch.fire);
}

// ---------- pause screen options ----------
// the shared rows, plus a door to the Controls page; they stick between runs
const OPT = Object.assign({ radar: true, bars: true }, load('neontanks.webOpts', {}));
const saveOpts = () => { save('neontanks.webOpts', OPT); applyPanels(OPT); };
applyPanels(OPT);
const extra = [{ label: 'Controls', text: () => 'Show', act: b => openPage('scrControls', b, 'scrPause') }];

// what the shared game needs from the web version (see game/platform.js)
export const controls = {
  readInput,
  radarOn: () => OPT.radar,
  onScreen(id) {
    if (id !== 'scrPause') return;
    touch.reset();
    // drawn once and then updated in place, so coming back from Controls lands on the same button
    if (!$('opts').childElementCount) drawOptions(OPT, saveOpts, extra);
  }
};
