# Neon Tanks on the phone: project notes

Shared memory for anyone (human or Claude) working on the phone version of Neon Tanks. The game design, art direction, palette, voice and how we work all come from the main `CLAUDE.md` at the top of the repo. This file covers what's different on the phone. Xcode and iPhone-only bits are in `ios/CLAUDE.md`.

## Design principle

Same as the desktop game: **very simple gameplay, set apart by small, thoughtful flourishes.** On a phone the flourishes are things like the tilt guide, the glowing fire edges and haptics.

## Controls

- Landscape only. Tilt forward to drive, back to reverse, neutral to hover; turn like a wheel to steer.
- Neutral is a fixed angle picked on the Controls screen (default 10° back from upright, steering neutral level), or, with "Grab on start", grabbed from the player's hold when a run starts or resumes (`calibrateTilt`). Tilt angles are worked out from the "up" direction seen in the screen's own axes, which stays smooth in landscape. Tuning lives in `CONFIG.tilt` (deadzone, response curve, smoothing, and the defaults and slider limits for neutral, full-speed and full-steering angles).
- Speed-sensitive steering (`steerGain`, `CONFIG.tilt.speedSteer`) scales the tilt steering input by speed before it's recorded, so the simulation and replays are untouched.
- Fire: tap or hold anywhere in the left or right fire zone (`CONFIG.touch.edge`, 26% of the width each). Each new finger is a fresh press; a tap shorter than one tick still fires.
- The title screen keeps only difficulty and Play up front; How to play, Controls (tilt setup) and Advanced options (seed, replay code) are their own pages.
- Pause screen options are saved under `neontanks.phoneOpts` in local storage.

## Code layout

- `phone/www/index.html` is the game, adapted from the web `index.html` at the top of the repo. Keep the two close: when a gameplay change lands in one, bring it to the other too.
- Game rules still run in a fixed 1/60 s simulation with seeded randomness, separate from rendering. Inputs are recorded once per tick as one packed number (throttle and steering in -6..6 steps, plus fire). Phone replay codes are `NP1|seed|difficulty|level|score|lives|inputs`; `NT1` desktop codes still load, with their inputs converted exactly.
- **The gap rule, for every arena style:** any gap between blocks, or between a block and the arena's edge, is at least `CONFIG.arena.minGap` (9 units, about two tanks wide). Blocks can touch or overlap, but never leave a squeeze. `openGaps` applies it to every layout `genObstacles` makes, so new styles get it for free. The web game has the same rule, so the same seed makes the same arena in both.
- Full throttle drives exactly like the desktop game. Partial throttle eases off once you pass the asked-for share of top speed.
- Three.js 0.160.0 and the fonts are bundled in `phone/www/vendor` and `phone/www/fonts`, so the app works offline. `npm run vendor` refreshes Three.js.
- Neon edges are camera-facing strips (`neonGeometry`, `neonMaterial`, `neonLines`), not Three.js lines, which come out dashed and shimmery. The line shader steps each line 0.5% closer to the eye so it wins over its own faces. Don't use `polygonOffset` on walls: at shallow angles it lets things behind them show through.
- Walls must always hide what's behind them. They're only drawn from the outside, so `updateCamera` keeps the camera out of blocks (`camRoom`).
- The `view` object draws the scene with MSAA and makes the glow itself, in place of `EffectComposer` and `UnrealBloomPass`. Sharpness and glow strength live in `CONFIG.graphics`. The web game works the same way, plus a cap for very large windows.
- Haptics go through `@capacitor/haptics` via `window.Capacitor.Plugins.Haptics`, and do nothing in a browser.

## How we work

- **Old replays.** Breaking changes may abandon old replay codes, no need to keep them matching. When it's easy, let them degrade gracefully (play on and end normally, or show a friendly message) rather than break.
- **To-do list.** Phone ideas and bugs live below. Take items off once they're built and put them in the release notes instead.

## To-do

### Graphics
- Check that the new neon lines and glow run smoothly on a real iPhone. If it ever feels choppy, lower `CONFIG.graphics.pixelRatio` (2 is sharp, 1.5 is lighter).

### Steering
- See how the new Tilt setup screen feels on a real phone, and tune the default neutral hold, the deadzone and the full-speed and full-steering angles.
