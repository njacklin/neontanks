import { packIn } from './replays.js';

// ---------- what each version of the game brings along ----------
// The game itself is the same everywhere. How you steer it, and the few things only one version has,
// come from web/ or phone/: they fill in these hooks when they call startGame. These defaults do nothing.
export const platform = {
  readInput: () => packIn(0, 0, false),    // this tick's driving and firing, packed with packIn
  onDrive() {},                            // a run is starting or resuming
  onScreen(id) {},                         // a menu screen just opened
  onFrame() {},                            // once per drawn frame, after the HUD
  buzz(kind) {},                           // a haptic tap: 'shot', 'hit', 'death' or 'clear'
  radarOn: () => true,
  focusMenus: true                         // put keyboard focus on the main button of each menu
};
