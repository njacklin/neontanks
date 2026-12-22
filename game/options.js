import { $, save } from './core.js';
import { SFX } from './sound.js';
import { G } from './state.js';

// ---------- pause screen options ----------
// The rows every version has: radar, bars, sound and view. Each version keeps its own `opts` object
// (with at least `radar` and `bars`) and can slot in extra rows of its own.
let rows = [];

// hide or show the HUD panels to match the options
export function applyPanels(opts) {
  document.body.classList.toggle('noRadar', !opts.radar);
  document.body.classList.toggle('noBars', !opts.bars);
}

// a plain On/Off row for opts[key]
export const toggleRow = (label, opts, key, saveOpts) => ({ label, text: () => opts[key] ? 'On' : 'Off', on: () => opts[key], act: () => { opts[key] = !opts[key]; saveOpts(); } });

// Each row is { label, text(), on(), act(button) }. Leave `on` out for a button that isn't a toggle.
export function drawOptions(opts, saveOpts, extra = []) {
  const list = [
    toggleRow('Radar', opts, 'radar', saveOpts), toggleRow('Shield and energy bars', opts, 'bars', saveOpts),
    ...extra,
    { label: 'Sound', text: () => SFX.muted ? 'Off' : 'On', on: () => !SFX.muted, act: () => SFX.setMuted(!SFX.muted) },
    { label: 'View', text: () => G.cockpit ? 'Cockpit' : 'Chase', act: toggleView }
  ];
  const box = $('opts'); box.innerHTML = '';
  rows = list.map(r => {
    const row = document.createElement('div'); row.className = 'opt';
    const sp = document.createElement('span'); sp.textContent = r.label;
    const b = document.createElement('button');
    b.addEventListener('click', () => { r.act(b); refreshOptions(); });
    row.append(sp, b); box.append(row);
    return { ...r, b };
  });
  refreshOptions();
}

// update the buttons in place, so they keep keyboard focus; the M and V keys call this too
export function refreshOptions() {
  for (const r of rows) {
    r.b.textContent = r.text(); r.b.setAttribute('aria-label', r.label + ': ' + r.text());
    if (r.on) r.b.setAttribute('aria-pressed', r.on() ? 'true' : 'false');
  }
}

export function toggleView() { G.cockpit = !G.cockpit; save('neontanks.cockpit', G.cockpit); }
