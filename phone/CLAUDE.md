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

- The game itself is in `game/`, shared with the web version. The main `CLAUDE.md` covers it, including the neon lines, walls, glow and the gap rule. This folder only holds what's special to the phone, so a gameplay change never goes here.
- `controls.js` has the fire zones, tilt, haptics, the phone's extra pause screen options (the shared ones are in `game/options.js`) and the tilt setup page. The object it exports at the bottom is what the shared game calls (see `game/platform.js`).
- `config.js` adds `CONFIG.tilt` and `CONFIG.touch`. `page.html` holds the phone's parts of the page and `style.css` its layout. Layout rules start with `.phone`, which is only on for touch screens and the app.
- Tilt gives partial throttle: the tank eases off once it passes the asked-for share of top speed. Full tilt drives exactly like a key held down.
- Haptics go through `@capacitor/haptics` via `window.Capacitor.Plugins.Haptics`, and do nothing in a browser.

## How we work

- **Old replays.** Breaking changes may abandon old replay codes, no need to keep them matching. When it's easy, let them degrade gracefully (play on and end normally, or show a friendly message) rather than break.
- **To-do list.** Phone ideas and bugs live below. Take items off once they're built and put them in the release notes instead.

## To-do

### Graphics
- Check that the new neon lines and glow run smoothly on a real iPhone. If it ever feels choppy, lower `CONFIG.graphics.pixelRatio` (2 is sharp, 1.5 is lighter).

### Steering
- See how the new Tilt setup screen feels on a real phone, and tune the default neutral hold, the deadzone and the full-speed and full-steering angles.
