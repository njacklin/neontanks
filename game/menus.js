import { DIFF, CONFIG } from './config.js';
import { cleanSeed, $, randomSeed, save, clamp, load } from './core.js';
import { makeCode, parseCode } from './replays.js';
import { SFX } from './sound.js';
import { G, P } from './state.js';
import { buildLevel } from './arena.js';
import { newGame } from './flow.js';
import { platform } from './platform.js';

// ---------- menus ----------
export function playFromTitle(n) {
  const sd = cleanSeed($('seedIn').value) || randomSeed();
  $('seedIn').value = sd; save('neontanks.seed', sd); save('neontanks.diff', +$('diffIn').value);
  newGame(n, { seed: sd, diff: +$('diffIn').value });
}
export function pause() {
  G.mode = 'paused'; showScreen('scrPause'); SFX.engine(0, false);
  $('pauseInfo').textContent = 'Seed ' + G.seed + ' · ' + DIFF[G.diff].name + ' · level ' + G.level + (G.replay ? ' · watching a replay' : '');
  $('btnSaveLvP').style.display = ''; if (platform.focusMenus) $('btnResume').focus();
}
export function resume() { SFX.init(); G.page = null; platform.onDrive(); G.mode = 'play'; $('ov').classList.add('hide'); }
export function showScreen(id) {
  for (const s of ['scrTitle', 'scrPause', 'scrOver', 'scrHow', 'scrControls', 'scrAdv']) $(s).style.display = s === id ? '' : 'none';
  $('ov').classList.remove('hide', 'soft'); $('ov').classList.toggle('page', !!G.page); $('toast').textContent = '';
  platform.onScreen(id);
}
// the pages behind the menu buttons; Done, Esc or Enter goes back
export function openPage(id, from, back = 'scrTitle') {
  G.page = id; G.pageFrom = from; G.pageBack = back; $('codeErr').textContent = ''; showScreen(id);
  if (platform.focusMenus) $(id).querySelector('.btnBack').focus();
}
export function closePage() { const from = G.pageFrom; G.page = null; showScreen(G.pageBack); if (from && platform.focusMenus) from.focus(); }
export function gameOver(replayDone) {
  if (G.mode !== 'play' && G.mode !== 'trans') return;
  G.mode = 'over'; SFX.engine(0, false);
  const watching = !!G.replay;
  if (!watching) G.lastRun = G.run;
  G.overLevel = { seed: G.seed, diff: G.diff, level: G.level };
  $('overTitle').textContent = watching ? (replayDone ? 'Replay finished' : 'Replay ended') : 'Run over';
  const st = $('stats'); st.innerHTML = '';
  const add = (lbl, v) => { const d = document.createElement('div'); d.append(lbl + ' '); const b = document.createElement('b'); b.textContent = v; d.append(b); st.append(d); };
  // survival bonus: points per second you lasted, more on harder settings
  G.pts.survival = Math.floor(G.runTime) * CONFIG.scoring.survivalPerSecond * DIFF[G.diff].survival; G.score += G.pts.survival;
  if (!watching) { G.run.final = G.score; if (G.score > G.best) { G.best = G.score; save('neontanks.best', G.best); } }
  const mm = Math.floor(G.runTime / 60), ss = String(Math.floor(G.runTime % 60)).padStart(2, '0');
  add('Reached level', G.level); add('Play time', mm + ':' + ss);
  const pb = $('points'); pb.innerHTML = '';
  const row = (lbl, n, v, cls) => { const r = document.createElement('div'); r.className = 'prow' + (cls ? ' ' + cls : ''); const a1 = document.createElement('span'); a1.textContent = lbl; const a2 = document.createElement('span'); a2.textContent = n; const a3 = document.createElement('b'); a3.textContent = v.toLocaleString(); r.append(a1, a2, a3); pb.append(r); return a3; };
  row('Survival', mm + ':' + ss, G.pts.survival); row('Cores', '× ' + G.coresAll, G.pts.cores); row('Tanks destroyed', '× ' + G.kills, G.pts.kills);
  row('Levels cleared', '× ' + G.cleared, G.pts.levels); row('Warps', '× ' + G.warps, G.pts.warps); row('Power-ups', '× ' + G.itemsGot, G.pts.items);
  const tot = row('Total', '', 0, 'tot'), target = G.score, t0 = performance.now() + 1500;
  const count = now => { const k = clamp((now - t0) / 1400, 0, 1); tot.textContent = Math.round(target * (1 - (1 - k) ** 3)).toLocaleString(); if (k < 1 && G.mode === 'over') requestAnimationFrame(count); };
  requestAnimationFrame(count);
  if (!watching) add(G.score >= G.best && G.score > 0 ? 'New best' : 'Best', G.best.toLocaleString());
  add('Seed', G.seed + ' · ' + DIFF[G.diff].name);
  $('btnRetry').textContent = 'Retry level ' + G.level; $('btnRetry').style.display = G.level > 1 ? '' : 'none';
  const lr = G.lastRun;
  $('replayBox').style.display = lr && lr.data.length ? '' : 'none';
  $('codeOut').value = lr ? makeCode(lr) : '';
  showScreen('scrOver'); $('ov').classList.add('soft'); $('hud').classList.remove('on'); G.replay = null;
  setTimeout(() => { const b = $('btnAgain'); if (b && G.mode === 'over') b.focus({ preventScroll: true }); }, 1300);
}
function toTitle() {
  if (!G.replay && G.score > G.best) { G.best = G.score; save('neontanks.best', G.best); }
  G.mode = 'title'; G.replay = null; P.alive = false; P.tank.g.visible = false; $('hud').classList.remove('on');
  buildLevel(1); G.rand = Math.random; setTitleWarps(); renderSaved(); showScreen('scrTitle'); SFX.engine(0, false);
}
export function setTitleWarps() {
  const box = $('warpBtns'); if (!box) return; // only the web title screen has these
  box.innerHTML = '';
  const L = CONFIG.levels;
  for (const n of L.startChoices) {
    const need = n - L.startAhead, locked = need > Math.max(G.maxLevel, 1); // the first choice is always open
    const b = document.createElement('button'); b.className = 'ghost'; b.textContent = n; b.disabled = locked;
    b.title = locked ? 'Start level ' + need + ' to unlock' : 'Start at level ' + n;
    b.addEventListener('click', () => playFromTitle(n)); box.append(b);
  }
}
// saved levels and replays live in this browser
let saved = load('neontanks.saved', []); if (!Array.isArray(saved)) saved = [];
function storeSaved() { save('neontanks.saved', saved); renderSaved(); }
function toast(t) { $('toast').textContent = t; }
function saveLevel(lv) {
  if (!lv) return;
  if (saved.some(x => x.type === 'level' && x.seed === lv.seed && x.diff === lv.diff && x.level === lv.level)) { toast('That level is already saved.'); return; }
  saved.unshift({ type: 'level', seed: lv.seed, diff: lv.diff, level: lv.level, at: Date.now() });
  saved = saved.slice(0, 30); storeSaved(); toast('Saved. It is on the title screen under Saved levels.');
}
export function renderSaved() {
  const list = $('savedList'); list.innerHTML = '';
  $('savedBox').style.display = saved.length ? '' : 'none';
  saved.forEach((it, i) => {
    const row = document.createElement('div'); row.className = 'srow';
    const sp = document.createElement('span'), b = document.createElement('b');
    b.textContent = it.type === 'replay' ? 'Replay ' : 'Level ' + it.level + ' ';
    sp.append(b, (it.type === 'replay' ? 'from level ' + it.level + ', score ' + (it.final || 0).toLocaleString() + ' · ' : '') + it.seed + ' · ' + DIFF[it.diff].name);
    const go = document.createElement('button'); go.textContent = it.type === 'replay' ? 'Watch' : 'Play';
    go.addEventListener('click', () => {
      if (it.type === 'replay') { try { const r = parseCode(it.code); newGame(r.level, { seed: r.seed, diff: r.diff, score: r.score, lives: r.lives, replay: r }); } catch (e) { sp.textContent = e.message; } }
      else newGame(it.level, { seed: it.seed, diff: it.diff });
    });
    const del = document.createElement('button'); del.className = 'ghost'; del.textContent = 'Remove';
    del.addEventListener('click', () => { saved.splice(i, 1); storeSaved(); });
    row.append(sp, go, del); list.append(row);
  });
}
function watchCode(code) {
  try { const r = parseCode(code); $('codeErr').textContent = ''; newGame(r.level, { seed: r.seed, diff: r.diff, score: r.score, lives: r.lives, replay: r }); }
  catch (e) { $('codeErr').textContent = e.message || 'That replay code could not be read.'; }
}
$('btnPlay').addEventListener('click', () => playFromTitle(1));
for (const [btn, page] of [['btnHow', 'scrHow'], ['btnControls', 'scrControls'], ['btnAdv', 'scrAdv']]) $(btn).addEventListener('click', e => openPage(page, e.currentTarget));
for (const b of document.querySelectorAll('.btnBack')) b.addEventListener('click', closePage);
$('btnDice').addEventListener('click', () => { $('seedIn').value = randomSeed(); });
$('seedIn').addEventListener('input', e => { const v = cleanSeed(e.target.value); if (v !== e.target.value) e.target.value = v; });
$('btnWatch').addEventListener('click', () => watchCode($('codeIn').value));
$('btnResume').addEventListener('click', resume);
$('btnQuit').addEventListener('click', toTitle);
$('btnSaveLvP').addEventListener('click', () => saveLevel({ seed: G.seed, diff: G.diff, level: G.level }));
$('btnSaveLvO').addEventListener('click', () => saveLevel(G.overLevel));
$('btnAgain').addEventListener('click', () => newGame(1, { seed: G.seed, diff: G.diff }));
$('btnTitle').addEventListener('click', toTitle);
$('btnRetry').addEventListener('click', () => { const lv = G.overLevel; if (lv) newGame(lv.level, { seed: lv.seed, diff: lv.diff }); });
$('btnWatchLast').addEventListener('click', () => { const r = G.lastRun; if (r) newGame(r.level, { seed: r.seed, diff: r.diff, score: r.score, lives: r.lives, replay: { ...r } }); });
$('btnSaveRep').addEventListener('click', () => {
  const r = G.lastRun; if (!r) return;
  const code = makeCode(r);
  if (saved.some(x => x.code === code)) { toast('That replay is already saved.'); return; }
  const reps = saved.filter(x => x.type === 'replay');
  if (reps.length >= 8) saved.splice(saved.indexOf(reps[reps.length - 1]), 1);
  saved.unshift({ type: 'replay', seed: r.seed, diff: r.diff, level: r.level, final: r.final || 0, code, at: Date.now() });
  storeSaved(); toast('Replay saved to the title screen.');
});
$('btnCopy').addEventListener('click', () => {
  const ta = $('codeOut'); ta.select();
  const ok = () => toast('Replay code copied.'), no = () => toast('Select the code above and copy it.');
  try { navigator.clipboard.writeText(ta.value).then(ok, no); } catch (e) { no(); }
});
