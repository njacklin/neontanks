# Release notes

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
