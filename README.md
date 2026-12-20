# Neon Tanks

Neon Tanks (working title) is an original 3D arena tank game that runs in the browser. You drive a glowing diamond-wedge hover tank around a neon grid. You collect energy cores, drive over art deco loot boxes and take warp tubes to skip ahead, while computer-controlled tanks hunt you. It is inspired by classic wireframe tank arena games, but its name, art, levels, sounds and music are all its own.

## How to run

Open `index.html` in a modern desktop browser (Chrome, Edge, Firefox or Safari). It loads Three.js 0.160.0 and fonts from public CDNs, so it needs an internet connection. To serve it locally:

```
npx serve .
```

## Controls

Both sets of keys work at once, so you can drive with two hands.

| Action | Keys |
| --- | --- |
| Forward | Up arrow or E |
| Backward | Down arrow or D |
| Turn left | Left arrow or S |
| Turn right | Right arrow or F |
| Fire | Space |
| Cockpit view | V |
| Pause | P or Esc |
| Sound on/off | M |

On touch screens there is an on-screen stick and a Fire button.

## How it plays

- Collect every energy core in the arena, then drive into the gate that opens in the middle.
- Power-up loot boxes: shield, ammo, speed boost, rapid fire and cloak.
- Levels get steadily harder: faster, sharper and more numerous hunters every level.
- Warp tubes lie on the floor near a corner. Drive into the swirling mouth from the side to jump to the next multiple of 5 (levels 1 to 4 go to 5, 5 to 9 go to 10). A tube closes for the rest of the level once you lose a tank.
- Enemies: hunters (pink) keep their distance and shoot, lancers (orange) ram you, and wardens (red) are slow, tough and fire spreads.

## Seeds, saved levels and replays

- Every arena is generated from a seed plus a difficulty setting (Easy, Normal, Hard, Brutal). The same seed, difficulty and level always build the same arena.
- Save this level (pause screen or end screen) adds the level to a saved list on the title screen, kept in your browser.
- Every run records its inputs once per fixed 1/60 s simulation tick. Watch it again, save it, or copy it as a replay code (`NT1|seed|difficulty|level|score|lives|inputs`) to paste back in later.

## Code layout

Everything is in `index.html`: the HTML and CSS for the HUD and menus, then one module script. The game rules run in a fixed-step simulation with seeded randomness, kept separate from rendering, which is what lets replays play back exactly.

See `RELEASE_NOTES.md` for what changed in each checkpoint.

## Feedback and ideas

Feature requests and bug reports are welcome. Open an issue with the Feature request or Bug report template. For a bug, the seed, difficulty and a replay code make it easy to see exactly what happened.

This is a personal portfolio project, so the code is written and maintained by its owner. You're welcome to fork it, but pull requests aren't being merged.
