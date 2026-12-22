# Neon Tanks

A vibecoded side project just to help me learn how to use Claude.  

Clanker's description: An original 3D arena tank game that runs right in your browser. You pilot a glowing diamond-wedge hover tank across a neon grid, scoop up energy cores, crack open art deco loot boxes and dive into rainbow warp tubes, all while computer tanks hunt you down. It's a love letter to the classic wireframe tank arena games, with its own look, levels and sound.

**[Play it here](https://njacklin.github.io/neontanks/)** (it runs best on a desktop browser). There's an iPhone version too, with tilt controls: see [`phone/`](phone/README.md) for how to put it on your own phone.

## How to run on your own machine

You'll need [Node.js](https://nodejs.org/) (24 or newer) and a modern browser. From the top folder:

```
npm install
npm run web
```

Then open the address it prints. Everything the game needs is in the repo, so once it's installed it runs without a connection. After you change something, run `npm run web` again.

## Controls

Both sets of keys work at once, so you can drive with two hands.

| Action | Keys |
| --- | --- |
| Forward | Up arrow or W |
| Backward | Down arrow or S |
| Turn left | Left arrow or A |
| Turn right | Right arrow or D |
| Fire | Space or either Shift |
| Cockpit view | V |
| Pause | P or Esc (or the II button on a touch screen) |
| Sound on/off | M |

On touch screens there is an on-screen stick, a Fire button and a little II button to pause.

## How it plays

- Collect every energy core in the arena, then drive into the gate that opens in the middle.
- Your cannon runs on energy: tap fire for each shot and let it recharge in between. Power-up loot boxes: shield, speed boost, rapid fire (full-auto, so you can just hold fire) and cloak.
- Levels get steadily harder: faster, sharper and more numerous hunters every level.
- Warp tubes lie on the floor near a corner. Drive into the swirling mouth from the side to jump to the next multiple of 5 (levels 1 to 4 go to 5, 5 to 9 go to 10). A tube closes for the rest of the level once you lose a tank.
- Want to skip ahead? In the web version, Warp to level on the title screen starts you at 5, 10, 15, 20 or 25, up to 5 levels past the highest one you've started. Warping counts, so 5 opens 10, 10 opens 15 and so on.
- Enemies: hunters (pink) keep their distance and shoot, lancers (orange) ram you, and wardens (red) are slow, tough and fire spreads.

## Seeds, saved levels and replays

- Every arena is generated from a seed plus a difficulty setting (Easy, Normal, Hard, Brutal). Pick your own seed under Advanced Options on the title screen. The same seed, difficulty and level always build the same arena.
- The pause screen has switches for the radar, the shield and energy bars, sound and the camera view, plus a look at the controls. Your picks stick between runs.
- Save this level (pause screen or end screen) adds the level to a saved list on the title screen, kept in your browser.
- Every run records its inputs once per fixed 1/60 s simulation tick. Watch it again, save it, or copy it as a replay code (`NP1|seed|difficulty|level|score|lives|inputs`) to paste back in later, also under Advanced Options. Codes work in the web and phone versions alike, and older `NT1` codes still play.

## Code layout

- `game/` is the game itself, shared by every version: the rules, arenas, tanks, visuals, sound and menus.
- `web/` adds what the web version needs: the keyboard and the on-screen stick.
- `phone/` adds what the phone version needs: tilt to drive, tap the sides to fire.
- `ios/` is the Xcode project that turns the phone version into an iPhone app.
- `android/` is saved for later.
- `scripts/build.mjs` puts `game/` together with `web/` or `phone/`, ready to play, in `dist/`.

The game rules run in a fixed-step simulation with seeded randomness, kept separate from rendering, which is what lets replays play back exactly.

See `RELEASE_NOTES.md` for what changed in each checkpoint.

## Ideas and bug reports

Got an idea, or found something odd? Feature request and bug report forms are under Issues. For bugs, the seed, difficulty and replay code from the end-of-run card are handy.

## License

Neon Tanks is free software under the [GNU GPL v3](LICENSE). Play it, take it apart, change it, share it. If you pass your own version along, even for money, share its source code under the same license. (Copyright 2026 Neil Jacklin. Web versions from before the switch stay under MIT; the phone version has always been GPL here.)

Three.js (MIT) and the Audiowide and Rajdhani fonts (Open Font License) belong to their makers and keep their own licenses.
