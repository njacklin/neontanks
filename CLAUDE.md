# Neon Tanks: project notes

Hi! This file is the shared memory for anyone (human or Claude) working on Neon Tanks. It covers what the game is, how it should look and feel, and how we keep track of changes. Player-facing info lives in `README.md`; this file is the behind-the-scenes companion.

## What it is

Neon Tanks (working title) is Neil's original 3D arena tank game that runs in the browser. You pilot a glowing diamond-wedge hover tank across a neon, Tron-like grid, scoop up energy cores, crack open art deco loot boxes and dive into rainbow warp tubes, while computer tanks hunt you down. It's a love letter to the classic wireframe tank arena games, with its own look, levels and sound. It is not a recreation of any existing game, so keep names, art and levels original.

The repo is public as a portfolio project.

## Design principle

**Very simple gameplay, set apart by small, thoughtful flourishes on top.** When choosing between a new mechanic and polishing an existing moment (a pickup animation, a camera move, a sound that sits in key with the music), lean toward the polish. New mechanics should be learnable in one go.

## Art direction

- **Lots of color.** Neon greens, yellows, blues and pinks on a near-black night. Glow everywhere: soft halos, light trails, thin solid neon edges.
- **The grid.** A Tron-like neon floor and fences under a dark fog (`#040818`), with a starfield and violet wireframe peaks on the horizon.
- **Tanks.** Glowing diamond-wedge hover tanks. Each tank leaves a snail trail on the floor in its own color: a ribbon along where it has been that fades over time. Enemy trails fade much slower than the player's, so they're easy to track.
- **The tether.** After 30 seconds without a core, a dashed, pulsing line leads the player to the closest one. It never switches target until a core is collected. Only the player gets one, never the enemies.
- **Loot boxes.** Art deco: a sunburst panel inside a stepped gold frame, with an insignia for each power-up and a little opening animation on pickup.
- **Warp tubes.** Rainbow, with a swirling mouth you drive into from the side.
- **Type.** Audiowide for headings, Rajdhani for UI text (Google Fonts).

### Palette

| Role | Color |
| --- | --- |
| Player tank, UI cyan, energy cores | `#46f2ff` |
| Gold (loot box frames, highlights) | `#ffd447` |
| Fence and rainbow set | `#39ff88` green, `#ffe14a` yellow, `#3ab8ff` blue, `#ff4fd8` pink |
| Shield | `#5dff9a` |
| Speed boost | `#3ab8ff` |
| Rapid fire / full-auto | `#ffe14a` |
| Cloak | `#ff6bd8` |
| Hunter (enemy) | `#ff3fd8` pink |
| Lancer (enemy) | `#ff8a2a` orange |
| Warden (enemy) | `#ff3355` red |
| Background ink | `#05070f` |

Pickups and enemies should stay readable by color alone, so give anything new its own hue rather than reusing one.

## How it plays

- Collect every energy core, then drive into the gate that opens in the middle to clear the level.
- The cannon is an energy weapon: semi-auto (one press per shot, short recharge in between), with no ammo to run out of. The HUD energy bar shows the charge.
- Power-up loot boxes: shield, speed boost, rapid fire (full-auto: hold fire, and the energy bar goes into its striped boost zone past 100%) and cloak.
- Each level is harder than the last: faster, more accurate hunters that fire more often, plus about one more hunter per level.
- **The gap rule, for every arena style:** any gap between blocks, or between a block and the arena's edge, is at least `CONFIG.arena.minGap` (9 units, about two tanks wide). Blocks can touch or overlap, but never leave a squeeze. `openGaps` applies it to every layout `genObstacles` makes, so new styles get it for free.
- Warp tubes jump to the next multiple of 5 (1 to 4 go to 5, 5 to 9 go to 10). A tube closes with gold bars, and goes grey on the radar, once you lose a tank on that level.
- Enemies: hunters keep their distance and shoot, lancers ram you, wardens are slow, tough and fire spreads.
- End of a run: the game slows, the camera circles your wreck, and a results card shows objectives, play time and a points breakdown, with Play again, Retry level and Save.

## Controls

Both sets of keys work at once, for two-handed driving.

| Action | Keys |
| --- | --- |
| Forward / backward | Up / Down arrow, or W / S |
| Turn left / right | Left / Right arrow, or A / D |
| Fire | Space or either Shift |
| Cockpit view | V |
| Pause | P or Esc |
| Sound on/off | M |

Touch screens get an on-screen stick, a Fire button and a little II pause button.

The title screen keeps only Play and difficulty up front (plus saved runs once you have some), and should fit without scrolling. The web version adds the Warp to level buttons; the phone leaves them out to keep its first screen super clean. How to Play, Controls and Advanced Options (seed, replay code) are their own pages.

The pause screen has the same switches in both versions (radar, shield and energy bars, sound, view) from `game/options.js`. Each version adds its own extras: a Controls button on the web, tilt setup and haptics on the phone.

## Repo layout

- `game/`: the shared game: rules, arenas, tanks, visuals, sound, menus, plus Three.js and the fonts. Almost every change goes here, and both versions get it.
- `web/`: only what's special to the web version: the keyboard and on-screen stick, its Controls page and layout.
- `phone/`: only what's special to the phone: tilt, fire zones, haptics, its Controls page and layout. Meant to be shared by iOS and Android. See `phone/CLAUDE.md`.
- `ios/`: the Capacitor Xcode project. See `ios/CLAUDE.md`.
- `android/`: nothing yet but a to-do list, in `android/CLAUDE.md`.
- `scripts/`: `build.mjs` puts each version together in `dist/` (git-ignored, so never edit in there), `vendor.mjs` refreshes Three.js, `make_art.py` draws the app icon.
- `.github/workflows/pages.yml`: builds the web game and publishes it on every change to `main`. The Pages source in the repo settings has to be GitHub Actions.
- `package.json`, `capacitor.config.json`: app build bits. They stay at the top because Capacitor looks for them, and for `ios/` and `android/`, there.

## Code layout

- `game/main.js` runs the loop and exports `startGame(controls)`. `web/main.js` and `phone/main.js` each call it with their own controls. The full list of what a version can plug in is in `game/platform.js`; the shared game never checks which version it's in.
- The rest of `game/` is one file per topic: `config`, `state` (`G` for the game, `P` for the player), `arena`, `enemies`, `player`, `shots`, `collisions`, `items`, `warp`, `flow` (levels and runs), `menus`, `options` (the pause screen switches), `hud`, `camera`, `replays`, `sound`, and the drawing files `stage`, `neon`, `view`, `world`, `tanks`, `tether`, `effects`, `flourishes`.
- Files import each other freely, sometimes in circles. That's fine inside functions, but code that runs as a file loads should only lean on `config`, `core`, `state` and the drawing files.
- The page is `game/page.html` with named slots, filled from `web/page.html` or `phone/page.html`. Styles are `game/style.css`, then the version's own `style.css` on top.
- Three.js 0.160.0 and the fonts are bundled in `game/`, so nothing loads from other sites.
- Tunable numbers (speeds, timings, level ramps, points, trail and weapon settings) live in `CONFIG` in `game/config.js` (phone-only ones are in `phone/config.js`). Put new ones there too rather than writing numbers inline. Changing a gameplay value changes how old replays play out.
- Game rules run in a fixed-step simulation (1/60 s ticks) with seeded randomness, kept separate from rendering. That separation is what makes replays exact, so don't let rendering or `Math.random()` leak into game logic.
- Arenas are built from a seed plus a difficulty (Easy, Normal, Hard, Brutal). Same seed, difficulty and level always give the same arena.
- Neon edges are camera-facing strips (`neonGeometry`, `neonMaterial`, `neonLines`), not Three.js lines, which come out dashed and shimmery. The line shader steps each line 0.5% closer to the eye so it wins over its own faces. Don't use `polygonOffset` on walls: at shallow angles it lets things behind them show through.
- Walls must always hide what's behind them. They're only drawn from the outside, so `updateCamera` keeps the camera out of blocks (`camRoom`).
- The `view` object draws the scene with MSAA and makes the glow itself, in place of `EffectComposer` and `UnrealBloomPass`. Sharpness and glow strength live in `CONFIG.graphics`.
- Replays record inputs once per tick, as one packed number: throttle and steering in -6..6 steps, plus fire. Replay codes look like `NP1|seed|difficulty|level|score|lives|inputs`, the same in both versions. Older web codes start with `NT1` and still play exactly. Breaking changes to the rules may abandon old replays, but let them degrade gracefully (play on and end normally, or show a friendly message) rather than break.
- Saved levels and replays live in the browser's local storage. Data from the earlier name (Shardline) carries over.
- To run locally: `npm install` once, then `npm run web` or `npm run phone`. Run it again after a change. Opening the page straight from disk doesn't work, because browsers won't load a page's modules that way.

## How we work

- **Voice.** Anything public in the repo (README, release notes, issue forms, commit messages) is written in a friendly, relaxed voice. When unsure about tone, ask Neil.
- **Release notes.** Add an entry to `RELEASE_NOTES.md` at each checkpoint, saying whether it's web, phone or both.
- **License.** GPLv3, Neil's pick. Three.js (MIT) and the fonts (OFL) keep their own licenses. If other people contribute code, ask Neil how to handle it first, since it affects selling the app.
- **No secrets in the repo.** It's public, history included. Signing details stay on Neil's Mac (`ios/App/Team.xcconfig` is git-ignored).
- **To-do list.** Ideas (art direction, features, bugs) live in Neil's ideas log, kept outside the repo. Items come off the list once they're built and show up in the release notes instead.
- **Issues.** Visitors can file Feature request and Bug report forms under Issues.
