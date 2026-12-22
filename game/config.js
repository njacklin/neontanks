// ---------- tunable settings ----------
// One place for the numbers worth tweaking: speeds, timings, level ramps and points.
// Times are in seconds, distances in world units (the arena floor runs from -210 to 210).
// The game rules read these every tick, so changing one changes how old replays play out.
export const CONFIG = {
  // looks only, never touches the game rules
  graphics: {
    pixelRatio: 2,                         // sharpest the 3D view gets, per screen point; lower is faster
    maxPixels: 8.3e6,                      // about a 4K screen's worth; bigger windows ease off the sharpness to stay smooth
    samples: 4,                            // edge smoothing (MSAA); 0 turns it off
    glow: 0.5,                             // how strongly bright things glow
    glowFrom: [0.3, 0.6]                   // brightness where the glow starts, and where it's in full
  },
  arena: {
    size: 210,                             // half-width of the square arena
    hover: 1.7,                            // how high tanks float above the grid
    minGap: 9                              // smallest gap in any layout, about two tanks wide (a tank is 4.4)
  },
  // difficulty settings: multipliers on the hunters and the arena
  // en: hunter count, dmg: hunter damage, spd: hunter speed, acc: aim wobble (lower is sharper),
  // items: power-ups and drops, cd: time between hunter shots, survival: end-of-run survival points
  difficulty: [
    { name: 'Easy', en: 0.6, dmg: 0.6, spd: 0.85, acc: 1.5, items: 1.4, cd: 1.3, survival: 1 },
    { name: 'Normal', en: 1, dmg: 1, spd: 1, acc: 1, items: 1, cd: 1, survival: 1 },
    { name: 'Hard', en: 1.35, dmg: 1.3, spd: 1.1, acc: 0.75, items: 0.8, cd: 0.85, survival: 2 },
    { name: 'Brutal', en: 1.8, dmg: 1.6, spd: 1.2, acc: 0.55, items: 0.6, cd: 0.7, survival: 3 }
  ],
  player: {
    lives: 3,                              // tanks at the start of a run
    shield: 100,                           // full shield, and the cap for shield pickups
    topSpeed: 34, accel: 52,
    reverseThrust: 0.6,                    // backing up pushes this hard, as a share of forward thrust
    reverseSpeed: 0.6,                     // and tops out at this share of top speed
    turnRate: 2.3,                         // radians per second at full lock
    turnResponse: 10,                      // how quickly steering reaches full lock
    thrustDrag: 0.6, coastDrag: 1.8,       // slowdown while driving, and while coasting
    grip: 6,                               // how fast sideways sliding dies off
    radius: 2.2,                           // collision size
    wallSlow: 0.5,                         // speed kept after bumping a wall
    respawnDelay: 3,
    respawnSafeTime: 2.5,                  // can't be hurt for this long after a respawn
    levelStartSafeTime: 2,                 // or at the start of a level
    knockback: 8,                          // shove from a hit
    hitRadius: 2.5                         // how close an enemy shot has to pass to hit you
  },
  powerups: {
    shield: 40,                            // shield points a shield box adds
    duration: 10,                          // speed boost and cloak last this long (rapid fire's time is under weapon)
    speedBoost: 1.65                       // speed boost multiplies top speed and thrust
  },
  shots: {
    life: 1.7                              // seconds before a shot fizzles out
  },
  enemies: {
    // color, size (scale), hp, top speed, turn rate, sight range, preferred distance from you (pref),
    // firing range, seconds between shots (cd), aim wobble (tol), shot damage, points, ram damage
    types: {
      hunter: { color: 0xff3fd8, scale: 1, hp: 3, speed: 22, turn: 1.9, sight: 120, pref: 45, range: 85, cd: 1.5, tol: 0.12, dmg: 9, pts: 250 },
      lancer: { color: 0xff8a2a, scale: 0.85, hp: 2, speed: 34, turn: 2.6, sight: 140, pref: 0, range: 50, cd: 1.1, tol: 0.2, dmg: 7, pts: 300, ram: 14 },
      warden: { color: 0xff3355, scale: 1.55, hp: 8, speed: 15, turn: 1.2, sight: 150, pref: 60, range: 105, cd: 2.2, tol: 0.18, dmg: 11, pts: 800, spread: true }
    },
    // how they sharpen up each level
    speedPerLevel: 0.045, maxSpeedBoost: 1.9, // +4.5% speed per level, up to 1.9x
    aimPerLevel: 0.93, sharpestAim: 0.035,  // aim wobble shrinks 7% per level, down to this
    fireRatePerLevel: 0.95, fastestFire: 0.35, // time between shots shrinks 5% per level, down to 35%
    damagePerLevel: 0.04,                  // +4% shot damage per level
    extraHpEvery: 6,                       // one more hit point every 6 levels
    shotSpeed: 105, spreadShotSpeed: 95, spreadAngle: 0.12, // wardens fire a 3-shot spread
    bumpDamage: 5,                         // damage from touching a non-ramming tank
    bumpCooldown: 0.8,
    hitRadius: 2.6,                        // how close your shot has to pass to hit (times tank size)
    dropChance: 0.3,                       // chance a destroyed tank drops a power-up
    reinforceSlowest: 14, reinforceFastest: 6, reinforcePerLevel: 0.6 // seconds before a lost hunter is replaced
  },
  levels: {
    coresBase: 4, coresMax: 12,            // cores = base + level, up to the max
    huntersBase: 2, huntersPerLevel: 0.8, huntersMax: 16,
    powerupsBase: 5, powerupsPerLevel: 0.7, powerupsLevelCap: 6,
    warpChance: 0.75,                      // chance a level has a warp tube
    warpEvery: 5,                          // warps go to the next multiple of this
    startChoices: [5, 10, 15, 20, 25],     // the "Warp to level" buttons on the title screen
    startAhead: 5                          // you can start at most this far past the highest level you've started, warps included
  },
  scoring: {
    core: 150,                             // per core, times the level
    powerup: 25,
    warpPerLevel: 300,                     // per level skipped
    levelClear: 500,                       // times the level, plus the time bonus
    parTime: 180, timeBonusPerSecond: 10,  // points for each second under par
    killLevelStep: 3,                      // kill points go up by one multiple every 3 levels
    survivalPerSecond: 5                   // times the difficulty's survival multiplier
  },
  trail: {
    // life: seconds before a stretch of trail fades out. Enemy trails linger, so it's easy to spot where they've been.
    // spacing: distance driven before a new point is laid down
    // points: the most a trail can hold, enough for the fastest tank (life x top speed / spacing)
    player: { life: 2.5, spacing: 1.2, points: 160 },
    enemy: { life: 9, spacing: 2, points: 360 },
    width: 1.3, height: 0.1,               // a flat ribbon, lying just above the floor
    brightness: 0.9                        // glow strength at the newest end
  },
  // the dashed line that shows a lost player the way
  tether: {
    after: 30,                             // seconds without a core before it shows up
    width: 1.6, height: 0.12,
    dash: 4,                               // length of each dash, and of each gap
    flow: 5,                               // how fast the dashes drift toward the target
    fadeIn: 1.2,                           // seconds to appear
    glow: [1.1, 3], pulse: 1.6             // brightness swings between these, once every `pulse` seconds
  },
  weapon: {
    recharge: 0.45,      // seconds for the energy cannon to recharge after a semi-auto shot
    buffer: 0.12,        // a press this close to fully charged still fires the moment it's ready
    autoInterval: 0.09,  // seconds between shots while rapid fire (full-auto) is on
    rapidTime: 10,       // seconds of full-auto from a rapid fire loot box
    shotSpeed: 135,      // how fast your shots fly
    shotDamage: 1
  }
};
export const ARENA = CONFIG.arena.size;
export const HOVER = CONFIG.arena.hover;
// difficulty feeds the arena generator and the hunters' skill
export const DIFF = CONFIG.difficulty;
export const SIM_DT = 1 / 60;
