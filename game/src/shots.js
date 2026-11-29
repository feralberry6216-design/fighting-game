// Deterministic ?shot= scenes. Each scene builds a fresh world, feeds it a
// scripted input timeline frame by frame through the real rules, and returns
// the world at a chosen final frame. Nothing here depends on wall-clock time,
// so headless renders are identical at any frame rate.
import { createWorld, stepWorld } from './world.js';

function inRange(f, a, b) {
  return f >= a && f <= b;
}

// A timeline is a function(frame) -> { p1: string[], p2: string[] }.
function runTimeline(world, input, timeline, frames) {
  for (let f = 0; f < frames; f++) {
    const s = timeline(f);
    input.setScript(s.p1, s.p2);
    const i1 = input.read(0);
    const i2 = input.read(1);
    stepWorld(world, { p1: i1, p2: i2 });
  }
  input.setScript(null, null);
}

const FIGHT_TIMELINE = (f) => {
  const p1 = [];
  const p2 = [];
  // Walk in after the intro banner (intro lasts 100 frames).
  if (inRange(f, 100, 158)) { p1.push('right'); p2.push('left'); }
  // Opening exchange.
  if (f === 162) p1.push('light');
  if (f === 178) p2.push('light');
  if (f === 210) p1.push('heavy');
  if (f === 240) p2.push('heavy');
  if (inRange(f, 262, 285)) p2.push('block');
  if (f === 266) p1.push('light');
  if (f === 320) p1.push('jump');
  if (f === 360) p2.push('jump');
  if (f === 400) p1.push('special'); // may fizzle without meter; harmless
  if (inRange(f, 430, 470)) { p1.push('right'); p2.push('left'); }
  if (f === 480) p2.push('light');
  if (f === 520) p1.push('light');
  if (f === 560) p1.push('heavy');
  if (inRange(f, 600, 640)) p2.push('block');
  if (f === 610) p1.push('light');
  if (f === 700) p2.push('heavy');
  if (f === 740) p1.push('light');
  if (f === 800) p1.push('jump');
  if (inRange(f, 900, 960)) { p1.push('right'); p2.push('left'); }
  // Final beat: Ember closes in and lands a jab as the shutter falls.
  if (inRange(f, 985, 1004)) p1.push('right');
  if (f === 1005) p1.push('light');
  return { p1, p2 };
};

const SPECIAL_TIMELINE = (f) => {
  const p1 = [];
  const p2 = [];
  // No walk-in: cast from starting distance so both projectiles are still
  // mid-flight at the final frame.
  if (f === 140) p1.push('special'); // fireball
  if (f === 158) p2.push('special'); // tidal wave
  if (f === 175) p1.push('jump');
  return { p1, p2 };
};

const KO_TIMELINE = (f) => {
  const p1 = [];
  const p2 = [];
  if (inRange(f, 100, 150)) { p1.push('right'); p2.push('left'); }
  if (f === 158) p1.push('heavy');
  if (f === 205) p1.push('light'); // the finishing blow
  return { p1, p2 };
};

export function runShot(name, seed, input, audio) {
  const world = createWorld(seed, audio);
  switch (name) {
    case 'fight': {
      runTimeline(world, input, FIGHT_TIMELINE, 1016);
      return world;
    }
    case 'title': {
      world.frame = 40;
      return world;
    }
    case 'special': {
      world.p1.meter = 100;
      world.p2.meter = 100;
      runTimeline(world, input, SPECIAL_TIMELINE, 186);
      return world;
    }
    case 'ko': {
      // Ember already holds round 1, so this KO ends the match.
      world.p1.rounds = 1;
      world.round = 2;
      world.p2.hp = 12;
      runTimeline(world, input, KO_TIMELINE, 380);
      return world;
    }
    default:
      return world;
  }
}

// Which screen each shot renders under.
export function shotScreen(name) {
  if (name === 'title') return 'title';
  if (name === 'ko') return 'matchEnd';
  return 'fight';
}
