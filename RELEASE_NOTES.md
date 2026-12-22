# Release notes

## 0.6

### More on the pause screen (web)
- The web version's pause screen now has the same handy switches as the phone: radar, shield and energy bars, sound, and chase or cockpit view. Radar, bars, sound and view all stick between runs.
- Forgot a key mid-game? There's a Controls button right there too, and Done takes you back to your paused game.
- Playing in your phone's browser? There's now a little II button to pause, just like in the app.
- M and V still work while you're paused, and the switches keep up.

### Snail trails and a helping hand (web and phone)
- Trails now show where a tank has really been. They used to stretch from the tank to some random-looking spot on the map, because on most screens the game never got around to laying down new trail. Now it's a proper snail trail: a glowing ribbon on the floor that follows your path and fades away behind you.
- Enemy trails fade much more slowly than yours, so you can spot where a hunter has been and follow it home. They stay smooth and solid from right across the arena, and finish fading even after the tank is gone.
- Feeling lost? Go 30 seconds without picking up a core and a pulsing dashed line leads you to the closest one. It sticks with that core until you collect one, so it never leads you in circles. It runs straight under walls, so finding the way around is still up to you. Got all the cores? Then it points to the gate.
- The rules haven't changed, so your saved replays still work.

### Tidier warps (web and phone)
- On the phone, Warp to level is gone from the title screen, so it's nice and clean: just Play and difficulty. The rest of this is for the web version.
- Warp to level on the title screen now offers 5, 10, 15, 20 and 25, instead of that odd 1, 4, 7, 10, 13.
- Level 5 is open from your very first game, if you're feeling brave. Starting level 5 opens 10, starting 10 opens 15, and so on. It doesn't matter whether you played your way there or warped.

### One shared game (web and phone)
Under-the-hood spring cleaning. The web and phone versions used to be two nearly identical copies of the game. Now there's one shared game, and each version only adds its own controls and layout. It should play exactly as before.

- The game lives in `game/`, with the web bits in `web/` and the phone bits in `phone/`. Change something once and both versions get it.
- Replay codes are now the same everywhere, so you can swap replays between web and phone. New codes start with `NP1`, and your old ones still work.
- The web version brings its own copy of Three.js and the fonts, so it no longer loads anything from other sites.
- Running the game on your own machine is now `npm install`, then `npm run web`. Double-clicking the page doesn't work anymore.
- The website publishes itself whenever `main` changes.

### One repo for everything
The iPhone version moved in! It used to live in its own repo, and now the web game and the phone game share this one. Nothing about how either one plays has changed.

- The phone game is in `phone/`, its Xcode project is in `ios/`, and `android/` is saving a seat for later.
- The phone's release notes are at the bottom of this page.
- New license: the GNU GPL v3, from here on. Do what you like with the game, and if you pass your own version along, share your source too.
- Building the iPhone app yourself? Your Apple team ID can live in a small file that Git ignores, so it never ends up in a commit.

## 0.5
A big polish pass: cleaner lines, softer glow, roomier arenas and a simpler title screen.

- Wall and block edges are thin, solid neon lines now. No more dashes, and no more flicker while you drive. Tanks, cores, loot boxes, debris, the arena rail and the far-off peaks all use the same new lines.
- A much smoother glow around your tank and the bad guys. It used to break up into little squares; now it's a soft, round halo, and each tank casts a pool of its own light on the floor.
- The glow under each tank is steady now. It used to flutter, which got distracting.
- The 3D view is sharper, with smoothed edges and round stars. Really big windows ease off the sharpness a little so things stay smooth.
- The barrier around the arena fades away softly as it goes up, and the little glow dots on top of the walls are gone.
- Walls are properly solid. Up close, the camera could slip inside a wall and see right through it; now it slides in behind your tank instead.
- Room to drive: in every arena style, any gap between blocks, or along the edge of the arena, is at least two tanks wide. No more openings that look inviting but aren't.
- A much tidier title screen: the title, a big Play button, difficulty, and three buttons for everything else. How to Play covers the goal, loot boxes and enemies, Controls lists the keys, and Advanced Options holds the seed and replay codes. Done, Esc or Enter takes you back.
- A long list of saved levels and replays scrolls in its own little box, so the title screen stays put.
- Heads up: the roomier arenas mean seeds, saved levels and replays from before this version play out differently. Old replay codes still load and play, but the tank may wander off its original path.

## 0.2.6
- All the tunable numbers now live together in the CONFIG section at the top of the game code: arena size, difficulty settings, how your tank drives, power-up strength and timing, enemy stats and how they sharpen up each level, cores and hunters per level, warp tubes and every source of points. Each one has a short note on what it does, so tweaking the feel of the game is a one-line change.
- Nothing plays any differently. Every number kept its value, and a batch of test replays plays out exactly the same before and after, so your saved replays still work.

## 0.2.5
- Goodbye ammo! Your cannon is now an energy weapon. It's semi-auto: press Space for each shot, and it takes a moment to recharge in between. Press a hair early and the shot still goes out the instant it's ready, so mashing feels good.
- Rapid fire now means full-auto: for 10 seconds you can just hold Space and keep firing.
- The ammo bar is now an energy bar. It fills back up after every shot and gives a little springy bounce when it's ready. During full-auto it overcharges past the 100% line into a striped gold boost zone and hums there until the boost runs out.
- Fixed: you could still fire after the game said you were out of ammo. There's no ammo left to run out of, so that's gone for good.
- Ammo loot boxes are gone. Their spots in the arena now hold shields, speed boosts and rapid fire instead.
- The weapon timings live in the CONFIG section, under `weapon`.

## 0.2.4
- Energy cores now glow in your tank's own cyan instead of gold, so they no longer look like the yellow rapid fire power-up.
- Your spare tanks get their own spot in the HUD: a "Tanks" row with a little wedge icon for each one, set apart from the cores counter so it's clear which is which.
- The title screen legend now says what cores are for: grab them all to open the gate.

## 0.2.3
- Your light trail is much shorter now, and each segment fades out in under half a second, so it disappears even while you sit still. Enemy trails fade a bit more slowly, so you can still read where they've been.
- The trail settings live in a new CONFIG section at the top of the game code, the first step toward keeping all the tunable numbers in one place.

## 0.2.2
- Brand new music! An original electronic track at 124 BPM with a thumping four-on-the-floor kick, a punchy bass that ducks under every kick, filtered synth chords that slowly open up, a sparkly arpeggio with a little echo, and a short build every 16 bars. It sits under the sound effects, and M still mutes everything.

## 0.2.1
- Neon Tanks is now playable on GitHub Pages.
- If a browser can't start 3D graphics, the game now says so and suggests what to try, instead of showing a vague error.
- The warp tube hint on the title screen matches how warps work now.

## 0.2
- Levels now get steadily harder, the way a falling-block puzzle speeds up: each level brings faster, more accurate hunters that fire more often, plus one more hunter roughly every level.
- Warp tubes take you up to the next multiple of 5 (levels 1 to 4 go to 5, 5 to 9 go to 10, and so on).
- A warp tube only works if you haven't lost a tank on that level. Once you lose one, the tube closes with gold bars and goes grey on the radar.

## 0.1.3
- The end of a run is smoother. The game slows down, the camera circles your wreck, and a results card fades in over the arena.
- The results card shows objectives and play time, plus a points breakdown: survival bonus, cores, tanks destroyed, levels cleared, warps and power-ups, adding up to the total.
- New Retry level button on the results card. Replay tools fold away under the card.

## 0.1.2
- Quieter, softer driving hum: three soft tones in place of a buzzy sawtooth, in key with the music.

## 0.1.1
- Renamed to the working title Neon Tanks. Saved data from the earlier name carries over.

## 0.1
- First playable version: play against AI, two-handed controls (arrows plus E S D F, Space fires).
- Seeded arena generator with five layout styles and four difficulty levels.
- Art deco loot-box power-ups with pickup animations, and rainbow warp tubes you drive into.
- Save this level, a saved list, and exact input replays with shareable codes.
- Neon palette with bloom glow, light trails and radar.

# iPhone release notes

From before the phone version moved into this repo.

## 0.5 (phone)
- If there's a gap, you can drive through it. The two-tank gaps from the canyon arenas are now the rule for every arena style, both between blocks and around the edge of the arena. Seeds and replay codes from before this change will play out differently.
- The glow under every tank is steady now. It used to flicker about five times a second, which looked like a heartbeat.

## 0.4 (phone)
- Wall and block edges are thin, solid neon lines now. No more dashes, and no more flicker while you drive. Tanks, cores, loot boxes, debris, the arena rail and the far-off peaks all use the same new lines.
- A much smoother glow around your tank and the bad guys. It used to break up into little squares; now it's a soft, round halo, and each tank casts a pool of its own light on the floor.
- The 3D view is sharper, with smoothed edges. The stars are round now instead of square.
- Took the little glow dot off the tops of the walls, since it was getting cut in half.
- The barrier around the arena fades away softly as it goes up, with no line flickering along the top.
- Walls are properly solid. Up close, the camera could slip inside a wall and see right through it; now it slides in behind your tank instead.
- Looks only: the rules, seeds and replay codes are unchanged.

## 0.3 (phone)
- A much tidier title screen that fits on the phone without scrolling: the title, difficulty, a big Play button, and three buttons for everything else. (Play against AI is now just Play, since it's the only mode.)
- New How to Play page: the goal in three steps, the loot boxes and the enemies to watch out for, each with its own glowing color, plus warp tubes and how the cannon recharges.
- Controls (formerly Tilt setup) now holds the quick tilt tips together with the neutral hold, range sliders and flips.
- Speed-sensitive steering, with its own slider on the Controls page: tilt steering is softer when you're slow, for fine aiming, and a bit quicker when you're flying along. It starts at medium; slide it to off for the old feel.
- The Done button on Controls, How to Play and Advanced Options now sits in the top right corner, next to the page title, so it's easy to find.
- The tilt guide's dot now turns a deeper blue at full tilt instead of pink, and the reverse zone on the Controls page is violet now, since pink means bad guys.
- Advanced Options holds the seed, New seed and the replay code box.
- Roomier layout: the title sits at the top, an oversized, softly glowing Play button sits right in the middle with difficulty just below it, and How to Play, Controls and Advanced Options line up along the bottom.
- Canyon arenas are open for driving now: every gap between the walls is at least two tanks wide, so you can drive right through. Before, the small gaps looked open but were just too narrow for a tank. Replay codes and seeds from before this change will play out differently on canyon levels.

## 0.2 (phone)
- New Tilt setup screen, on the title screen and under Pause > Tilt and steering. A live side view of your phone shows the drive, hover and reverse zones, so you can find a hold that feels comfy.
- Sliders for your neutral hold, how far a tilt goes for full speed, and how far a turn goes for full steering. A "Use how I'm holding it" button sets neutral in one tap, and Defaults puts everything back.
- Neutral now stays fixed at the angle you picked, and steering neutral is level. It starts at 10° back from upright, much closer to holding the phone straight up. If you liked the old way, switch Neutral to "Grab on start".
- The flip options and the on-screen tilt guide toggle moved onto the setup screen. The old Low/Medium/High sensitivity setting is replaced by the two range sliders.

## 0.1 (phone)
- First iPhone build, made from the desktop game at 0.2.6. Everything plays the same: cores, gates, loot boxes, warp tubes, hunters, lancers and wardens, seeds, saved levels and replays.
- Tilt to drive: tip the phone forward to go, back to reverse, and hold it at neutral to hover. Turn it like a steering wheel to steer. Throttle and steering are analog, so a small tilt is a gentle nudge and a partial tilt asks for a partial speed.
- Your neutral angle comes from however you're holding the phone when you tap Play or Resume. A small tilt guide at the bottom shows where you are against neutral, pings green when neutral is set, and turns pink at full tilt.
- Tap anywhere along the left or right side of the screen to fire. Each tap is a shot, holding works for full-auto, and the side you tap glows.
- New pause screen options: radar, shield and energy bars, tilt guide, tilt sensitivity (Low, Medium, High), flip forward/back, flip steering, haptics, sound and camera view. They're remembered between runs.
- Little haptic taps when you fire, a thump when you're hit, a heavy one when you lose a tank, and a happy buzz when you clear a level.
- A compact HUD for landscape phones that stays clear of the notch.
- Runs fully offline: fonts and Three.js are bundled in the app. The screen stays awake while you play.
- New neon app icon and launch screen.
- Replay codes from the phone start with `NP1`. Desktop `NT1` codes play back here exactly.
