// Cinder Clash — tuning constants. All numbers are original to this game.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 618;
export const FLOOR_TOP = 618;
export const ROUND_TIME_SEC = 60;
export const ROUNDS_TO_WIN = 2;
export const SPECIAL_COST = 50;
export const METER_MAX = 100;
export const WALK_MIN_X = 60;
export const WALK_MAX_X = 1220;

// Move fields: startup/active/recovery in frames, damage, reach in px,
// height: 'mid' | 'low' | 'high', knockback px/frame, chip, launch, knockdown.
export const MOVES = {
  light:   { startup: 4,  active: 3, recovery: 8,  damage: 5,  reach: 78,  height: 'mid',  knockback: 2.5, chip: 1, launch: false, knockdown: false },
  heavy:   { startup: 11, active: 4, recovery: 17, damage: 11, reach: 102, height: 'mid',  knockback: 5.5, chip: 2, launch: false, knockdown: false },
  uppercut:{ startup: 8,  active: 4, recovery: 19, damage: 10, reach: 74,  height: 'high', knockback: 3.5, chip: 1, launch: true,  knockdown: false },
  sweep:   { startup: 9,  active: 4, recovery: 17, damage: 8,  reach: 92,  height: 'low',  knockback: 4.0, chip: 1, launch: false, knockdown: true },
  special: { startup: 13, active: 2, recovery: 15, damage: 0,  reach: 60,  height: 'mid',  knockback: 0,   chip: 0, launch: false, knockdown: false },
};

export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    title: 'The Cinder Fist',
    color: '#ff5a2a',
    dark: '#c22e12',
    accent: '#ffb347',
    glow: '#ff7a1a',
    walkSpeed: 4.4,
    jumpVel: 15.5,
    gravity: 0.85,
    hp: 100,
    width: 56,
    height: 132,
    damageMul: { light: 1.0, heavy: 0.95, uppercut: 1.0, sweep: 0.9 },
    reachMul: 1.0,
    projectile: { kind: 'fireball', speed: 7.5, damage: 12, radius: 16, color: '#ff8c1a', life: 130 },
    blurb: 'Fast fists, low damage, burning fireballs. Strike first, strike often.',
  },
  tide: {
    id: 'tide',
    name: 'Tide',
    title: 'The Deep Current',
    color: '#2aa8ff',
    dark: '#0f5fb8',
    accent: '#7fe3d0',
    glow: '#35c4ff',
    walkSpeed: 3.4,
    jumpVel: 14.0,
    gravity: 0.85,
    hp: 100,
    width: 62,
    height: 142,
    damageMul: { light: 1.35, heavy: 1.35, uppercut: 1.3, sweep: 1.25 },
    reachMul: 1.18,
    projectile: { kind: 'wave', speed: 5.5, damage: 15, radius: 22, color: '#35c4ff', life: 150 },
    blurb: 'Slow steps, heavy hands, long reach. One clean hit ends the argument.',
  },
};

export const STAGE = {
  name: 'Lantern Rooftop Dojo',
  skyTop: '#1b1030',
  skyMid: '#3d1e4d',
  skyLow: '#a34a3a',
  sunX: 1020,
  sunY: 150,
  sunR: 54,
};
