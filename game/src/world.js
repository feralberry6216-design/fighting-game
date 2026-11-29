// Match state: rounds, timer, health, meter, collisions, hitstop, KO.
// Steps at a fixed 1/60 s; rendering reads this state, never the reverse.
import {
  GROUND_Y, ROUND_TIME_SEC, ROUNDS_TO_WIN, METER_MAX, SPECIAL_COST,
} from './config.js';
import { makeRng } from './random.js';
import {
  attackBox, bodyBox, createFighter, resetFighter, takeHit, updateFighter,
} from './fighters.js';

export function createWorld(seed = 1, audio = null) {
  const rng = makeRng(seed);
  const world = {
    rng,
    seed,
    audio: audio || { punch() {}, heavy() {}, block() {}, whoosh() {}, jump() {}, land() {}, dash() {}, special() {}, ko() {}, round() {}, select() {}, countTick() {} },
    frame: 0,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0,
    round: 1,
    timerFrames: ROUND_TIME_SEC * 60,
    p1: createFighter('ember', 420, 1),
    p2: createFighter('tide', 860, -1),
    projectiles: [],
    particles: [],
    hitstop: 0,
    shake: 0,
    slowmo: 0,
    slowmoLeft: 0,
    roundWinner: null,
    matchWinner: null,
    koShown: false,
    drawStreak: 0, // consecutive drawn rounds; 2 in a row is broken by seeded RNG so a match always ends
    banner: '',
    bannerSub: '',
    stats: { hits: 0, blocks: 0, kos: 0 },
    log: [],
  };
  world.banner = 'ROUND 1';
  world.bannerSub = 'FIGHT!';
  // Bound helpers the fighter module calls as world methods.
  world.spark = (x, y, kind) => spark(world, x, y, kind);
  world.dust = (x, y) => dust(world, x, y);
  world.addMeter = (f, amount) => addMeter(world, f, amount);
  world.spawnProjectile = (f) => spawnProjectile(world, f);
  return world;
}

export function addMeter(world, f, amount) {
  f.meter = Math.max(0, Math.min(METER_MAX, f.meter + amount));
}

export function spark(world, x, y, kind) {
  const n = kind === 'hit' ? 14 : 9;
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const sp = 2 + world.rng() * (kind === 'hit' ? 6 : 3.5);
    world.particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
      life: 10 + Math.floor(world.rng() * 8), maxLife: 18,
      color: kind === 'hit' ? (world.rng() < 0.5 ? '#ffd23f' : '#ff7a1a') : '#bfe9ff',
      size: 2 + world.rng() * 3,
    });
  }
}

export function dust(world, x, y) {
  for (let i = 0; i < 7; i++) {
    world.particles.push({
      kind: 'dust', x: x + (world.rng() - 0.5) * 40, y: y - 2,
      vx: (world.rng() - 0.5) * 2.4, vy: -0.5 - world.rng() * 1.2,
      life: 16 + Math.floor(world.rng() * 10), maxLife: 26,
      color: '#c9a37e', size: 3 + world.rng() * 4,
    });
  }
}

export function spawnProjectile(world, f) {
  const p = f.def.projectile;
  world.projectiles.push({
    owner: f,
    kind: p.kind,
    x: f.x + f.facing * (f.def.width / 2 + 18),
    y: f.y - f.def.height * 0.62,
    vx: f.facing * p.speed,
    damage: p.damage,
    radius: p.radius,
    color: p.color,
    life: p.life,
    hit: false,
  });
}

function resetRound(world) {
  resetFighter(world.p1, 420, 1);
  resetFighter(world.p2, 860, -1);
  world.projectiles = [];
  world.timerFrames = ROUND_TIME_SEC * 60;
  world.hitstop = 0;
  world.shake = 0;
  world.slowmoLeft = 0;
  world.roundWinner = null;
  world.koShown = false;
  world.banner = `ROUND ${world.round}`;
  world.bannerSub = 'FIGHT!';
  world.phase = 'intro';
  world.phaseT = 0;
}

function endRound(world, winner, reason) {
  if (reason === 'time' && !winner) {
    // Draw: replay the round — but two draws in a row are broken by the
    // seeded RNG so a passive match still terminates.
    world.drawStreak++;
    if (world.drawStreak >= 2) {
      winner = world.rng() < 0.5 ? world.p1 : world.p2;
      reason = 'time-drawbreak';
      world.log.push(`round ${world.round} draw broken by rng winner=${winner.id}`);
    }
  } else {
    world.drawStreak = 0;
  }
  world.roundWinner = winner;
  if (winner) winner.rounds++;
  world.phase = 'roundEnd';
  world.phaseT = 0;
  world.banner = reason === 'ko' ? 'K.O.' : 'TIME UP';
  world.bannerSub = winner ? `${winner.def.name.toUpperCase()} TAKES ROUND ${world.round}` : 'DRAW — ROUND REPLAY';
  world.stats.kos += reason === 'ko' ? 1 : 0;
  world.log.push(`round ${world.round} ${reason} winner=${winner ? winner.id : 'draw'}`);
  if (reason === 'ko') {
    world.slowmoLeft = 55;
    world.audio.ko();
    if (winner) { winner.state = 'win'; winner.stateT = 0; }
    const loser = winner === world.p1 ? world.p2 : world.p1;
    loser.state = 'ko'; loser.stateT = 0;
  }
  if (winner && winner.rounds >= ROUNDS_TO_WIN) {
    world.matchWinner = winner;
    world.phase = 'matchEnd';
    world.phaseT = 0;
    world.banner = `${winner.def.name.toUpperCase()} WINS!`;
    world.bannerSub = 'CHAMPION OF THE ROOFTOP DOJO';
    world.log.push(`match winner=${winner.id}`);
  }
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function resolveAttacks(world) {
  for (const [att, def] of [[world.p1, world.p2], [world.p2, world.p1]]) {
    if (att.state !== 'attack' || att.hitDone) continue;
    const hb = attackBox(att);
    if (!hb) continue;
    if (def.state === 'ko' || def.state === 'down') continue;
    if (!boxesOverlap(hb, bodyBox(def))) continue;
    att.hitDone = true;
    const result = takeHit(def, att, att.move, world);
    world.stats.hits++;
    if (result === 'block') world.stats.blocks++;
    if (result === 'ko') {
      endRound(world, att, 'ko');
      return;
    }
  }
}

function stepProjectiles(world) {
  for (const pr of world.projectiles) {
    pr.x += pr.vx;
    pr.life--;
    // Trail sparkle.
    if (world.frame % 2 === 0) {
      world.particles.push({
        kind: 'spark', x: pr.x, y: pr.y + (world.rng() - 0.5) * 18,
        vx: -pr.vx * 0.2, vy: (world.rng() - 0.5) * 1.5,
        life: 8, maxLife: 8, color: pr.color, size: 2 + world.rng() * 2,
      });
    }
    const foe = pr.owner === world.p1 ? world.p2 : world.p1;
    if (!pr.hit && foe.state !== 'ko' && foe.state !== 'down') {
      const bb = bodyBox(foe);
      const dx = Math.max(bb.x - pr.x, 0, pr.x - (bb.x + bb.w));
      const dy = Math.max(bb.y - pr.y, 0, pr.y - (bb.y + bb.h));
      if (dx * dx + dy * dy < pr.radius * pr.radius) {
        pr.hit = true;
        const wasBlocking = foe.state === 'block';
        const facingAttacker = (pr.owner.x - foe.x) * foe.facing > 0;
        if (wasBlocking && facingAttacker) {
          foe.hp = Math.max(0, foe.hp - 2);
          foe.state = 'blockstun'; foe.stateT = 0;
          world.stats.blocks++;
          world.audio.block();
          spark(world, foe.x, foe.y - foe.def.height * 0.6, 'block');
        } else {
          foe.hp = Math.max(0, foe.hp - pr.damage);
          foe.state = 'hitstun'; foe.stateT = 0;
          foe.vx = foe.facing * -5;
          world.stats.hits++;
          world.hitstop = Math.max(world.hitstop, 5);
          world.shake = Math.max(world.shake, 6);
          spark(world, foe.x, foe.y - foe.def.height * 0.6, 'hit');
          world.audio.heavy();
          addMeter(world, pr.owner, 6);
          addMeter(world, foe, 4);
        }
        if (foe.hp <= 0) endRound(world, pr.owner, 'ko');
      }
    }
  }
  world.projectiles = world.projectiles.filter((p) => !p.hit && p.life > 0 && p.x > -40 && p.x < 1320);
}

function stepParticles(world) {
  for (const pt of world.particles) {
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vy += pt.kind === 'dust' ? -0.02 : 0.25;
    pt.life--;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

// One fixed step. `inputs` = { p1, p2 } action objects from Input.read().
export function stepWorld(world, inputs) {
  world.frame++;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 0.5);
  if (world.slowmoLeft > 0) world.slowmoLeft--;

  switch (world.phase) {
    case 'intro': {
      world.phaseT++;
      if (world.phaseT === 50) world.audio.countTick();
      if (world.phaseT >= 100) {
        world.phase = 'fight';
        world.phaseT = 0;
        world.audio.round();
      }
      break;
    }
    case 'fight': {
      if (world.hitstop > 0) {
        world.hitstop--;
        stepParticles(world);
        break;
      }
      const slowed = world.slowmoLeft > 0;
      // During KO slow-mo the world still steps, but fighters barely move.
      if (!slowed) {
        world.timerFrames--;
        updateFighter(world.p1, inputs.p1, world.p2, world, world.frame);
        updateFighter(world.p2, inputs.p2, world.p1, world, world.frame);
        resolveAttacks(world);
        stepProjectiles(world);
      } else {
        stepProjectiles(world);
      }
      stepParticles(world);
      if (world.phase === 'fight' && world.timerFrames <= 0) {
        const w = world.p1.hp === world.p2.hp ? null
          : world.p1.hp > world.p2.hp ? world.p1 : world.p2;
        endRound(world, w, 'time');
      }
      break;
    }
    case 'roundEnd': {
      world.phaseT++;
      stepParticles(world);
      stepProjectiles(world);
      if (world.phaseT >= 130) {
        if (world.matchWinner) { world.phase = 'matchEnd'; world.phaseT = 0; break; }
        if (world.roundWinner === null) {
          // Draw: replay the same round.
          resetRound(world);
        } else {
          world.round++;
          resetRound(world);
        }
      }
      break;
    }
    case 'matchEnd': {
      world.phaseT++;
      stepParticles(world);
      break;
    }
    default:
      break;
  }
}

export { GROUND_Y, SPECIAL_COST };
