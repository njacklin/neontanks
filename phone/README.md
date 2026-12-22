# Neon Tanks for iPhone

The phone version of [Neon Tanks](../README.md), with tilt controls. Same game, same neon grid, same art deco loot boxes, now steered by tipping your phone around like a little hover-tank cockpit. iPhone first, Android later.

## How it plays on a phone

Hold the phone sideways (landscape), however feels comfy.

| Action | How |
| --- | --- |
| Drive forward | Tilt the top edge away from you |
| Reverse | Tilt it back toward you |
| Hover still | Hold it at your neutral angle |
| Steer | Turn it left or right, like a steering wheel |
| Fire | Tap anywhere along the left or right side of the screen (hold for full-auto when you have rapid fire) |
| Pause | The little II button at the top |

Your **neutral hold** starts just 10° back from upright. To change it, open **Controls** (on the title screen, or Pause > Controls and tilt > Adjust). It shows a live side view of your phone over the drive, hover and reverse zones. Slide the neutral angle until it feels comfy, or tap "Use how I'm holding it". You can also set how far a tilt goes for full speed and full steering, how much steering softens at low speed and sharpens at high speed, flip either direction, or have neutral grabbed fresh from your hold every time you tap Play or Resume. The reverse zone is violet. A small tilt guide at the bottom of the game screen shows where the phone sits against neutral. The dot turns a deeper blue at full tilt.

The pause screen also has options for the radar, the shield and energy bars, haptics, sound and the camera view. Everything sticks between runs.

A keyboard still works too (arrows or W A S D, Space or Shift to fire), which is handy for testing in a desktop browser.

## What's in here

- `game/` is the game itself, shared with the web version. It includes its fonts and a copy of Three.js, so the app works with no connection.
- `phone/` adds the phone bits: tilt, the fire zones, haptics and the phone layout.
- `scripts/build.mjs` puts those two together in `dist/phone/`.
- `ios/` is the Xcode project. It's a [Capacitor](https://capacitorjs.com/) app: a native iPhone shell around the web game.
- `android/` is a placeholder for now.
- `scripts/vendor.mjs` copies Three.js out of `node_modules` into `game/vendor` (`npm run vendor`).
- `scripts/make_art.py` draws the app icon and launch screen (needs Pillow).

## Build it onto your iPhone

You need a Mac with Xcode 27 or newer, Node.js 24 or newer, and an iPhone with a cable. Run the commands from the top folder of the repo.

1. `npm install`
2. `npx cap sync ios` (builds the phone game and copies it into the Xcode project; run it again after any change to the game)
3. `npx cap open ios` to open the project in Xcode.
4. In Xcode, pick the **App** target, open **Signing & Capabilities** and choose your team. A free Apple ID works: add it under Xcode > Settings > Accounts and it shows up as a Personal Team. If you're not Neil, change the Bundle Identifier on that page to something of your own too, since Apple ties each one to a single team.
5. Plug in the iPhone, pick it as the run destination at the top, and press Run.
6. First time only: on the iPhone, turn on Settings > Privacy & Security > Developer Mode (it restarts), and trust your developer profile under Settings > General > VPN & Device Management.

Picking a team in Xcode writes your team ID into the project file. To keep it out of your commits, put it in `ios/App/Team.xcconfig` instead, as one line: `DEVELOPMENT_TEAM = ABCDE12345` (with your own ID). Git ignores that file.

With a free Apple ID the app stops opening after 7 days; just press Run in Xcode again. The paid Apple Developer Program ($99 a year) is only needed for TestFlight or the App Store.

## Quick test in a browser

`npm run phone` serves the phone version locally. Tilt needs a real phone and an HTTPS page, so in a desktop browser you drive with the keyboard.

## Replays

Replays record one input per 1/60 s tick. Tilt is analog, so codes (they start with `NP1`) store throttle and steering in 13 steps each. The web version uses the same codes, so you can swap replays between the two. Older `NT1` codes from the web still play back exactly.

See [`RELEASE_NOTES.md`](../RELEASE_NOTES.md) for what changed in each checkpoint.
