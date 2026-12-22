import { CONFIG } from '../game/config.js';

// ---------- phone settings ----------
// Phone-only numbers, added to the shared CONFIG from game/config.js.
Object.assign(CONFIG, {
  // phone controls. Angles are in degrees away from your neutral hold.
  tilt: {
    deadzone: 3,                           // tilts smaller than this count as neutral, so the tank can hover still
    curve: 1.35,                           // above 1 gives finer control near neutral
    smoothing: 0.06,                       // seconds of smoothing on the raw sensor readings
    // defaults for the Tilt setup screen; players can change all three there
    neutral: 10,                           // neutral hold: the screen tipped back this many degrees from upright
    pitchRange: 16,                        // tilting this far forward (or back) from neutral is full throttle
    rollRange: 22,                         // turning this far left or right is full lock
    neutralLimits: [-10, 70], pitchLimits: [6, 35], rollLimits: [8, 45], // slider ends on the setup screen
    // speed-sensitive steering: at the default strength (50) tilt steering is softer when you're
    // slow and a bit quicker when you're fast. It scales the steering input, so replays stay exact.
    speedSteer: 50,                        // 0 (off) to 100
    slowSteer: 0.45, fastSteer: 1.35       // steering gain at a standstill and at top speed, at full strength
  },
  touch: {
    edge: 0.26,                            // each fire zone covers this share of the screen width
    hapticGap: 0.07                        // shortest time between two haptic taps
  }
});
