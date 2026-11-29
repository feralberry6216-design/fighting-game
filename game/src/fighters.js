// Fighter state machine + move definitions + hitboxes.
// A fighter is plain data; updateFighter advances one fixed 1/60 s step.
import { FIGHTERS, GROUND_Y, MOVES, WALK_MAX_X, WALK_MIN_X } from './config.js';

export function createFighter(defId, x, facing) {
  const def = FIGHTERS[defId];
  return {
    id: defId,
    def,
    x, y: GROUND_Y,
    vx: 0, vy: 0,
    facing, // 1 = facing right, -1 = facing left
    state: 'idle', // idle | walk | jump | block | attack | hitstun | blockstun | dash | launch | down | ko | win
    stateT: 0,
    move: null, // current move key
    moveT: 0,
    hitDone: false,
    hp: def.hp,
    meter: 0,
    rounds: 0,
    onGround: true,
    blocking: false,
    walkCycle: 0,
    lastTapDir: null,
    lastTapFrame: -999,
    dashDir: 0,
    downT: 0,
  };
}

export function resetFighter(f, x, facing) {
  f.x = x; f.y = GROUND_Y; f.vx = 0; f.vy = 0;
  f.facing = facing;
  f.state = 'idle'; f.stateT = 0;
  f.move = null; f.moveT = 0; f.hitDone = false;
  f.hp = f.def.hp; f.meter = 0;
  f.onGround = true; f.blocking = false;
  f.walkCycle = 0; f.dashDir = 0; f.downT = 0;
}

export function bodyBox(f) {
  const w = f.def.width;
  const h = f.state === 'down' || f.state === 'ko' ? f.def.height * 0.45 : f.def.height;
  const top = f.state === 'down' || f.state === 'ko' ? f.y - h : f.y - f.def.height;
  return { x: f.x - w / 2, y: top, w, h };
}

// Attack hitbox while a move is in its active window; null otherwise.
export function attackBox(f) {
  if (f.state !== 'attack' || !f.move) return null;
  if (f.move === 'special') return null; // the projectile is the damage, not the fist
  const m = MOVES[f.move];
  const t = f.moveT - m.startup;
  if (t < 0 || t >= m.active) return null;
  const reach = m.reach * f.def.reachMul;
  const h = f.move === 'sweep' ? 40 : 56;
  const y = f.move === 'sweep' ? f.y - 46 : f.y - f.def.height + 18;
  const x = f.facing === 1 ? f.x + f.def.width / 2 - 6 : f.x - f.def.width / 2 + 6 - reach;
  return { x, y, w: reach, h, move: f.move };
}

export function startMove(f, moveKey, world) {
  const m = MOVES[moveKey];
  if (!m) return false;
  if (moveKey === 'special') {
    if (f.meter < 50) return false;
    f.meter -= 50;
  }
  f.state = 'attack';
  f.stateT = 0;
  f.move = moveKey;
  f.moveT = 0;
  f.hitDone = false;
  if (moveKey === 'special') {
    world.spawnProjectile(f);
    world.audio.special();
  } else {
    world.audio.whoosh();
  }
  return true;
}

// Apply a hit to this fighter. Returns 'hit' | 'block' | 'ko'.
export function takeHit(f, attacker, moveKey, world) {
  const m = MOVES[moveKey];
  const base = m.damage * (attacker.def.damageMul[moveKey] ?? 1);
  const dmg = Math.max(1, Math.round(base));
  const facingAttacker = (attacker.x - f.x) * f.facing > 0;
  const wantsBlock = f.state === 'block' || f.blocking;
  const canBlock = wantsBlock && facingAttacker;
  if (canBlock) {
    const chip = Math.max(1, m.chip);
    f.hp = Math.max(0, f.hp - chip);
    f.state = 'blockstun';
    f.stateT = 0;
    f.vx = f.facing * -2.2;
    world.addMeter(attacker, 3);
    world.addMeter(f, 2);
    world.audio.block();
    world.spark(f.x - f.facing * f.def.width * 0.4, f.y - f.def.height * 0.55, 'block');
    if (f.hp <= 0) return 'ko';
    return 'block';
  }
  f.hp = Math.max(0, f.hp - dmg);
  f.vx = f.facing * -m.knockback;
  if (m.launch) {
    f.state = 'launch';
    f.vy = -11;
    f.onGround = false;
  } else if (m.knockdown) {
    f.state = 'down';
    f.downT = 0;
  } else {
    f.state = 'hitstun';
  }
  f.stateT = 0;
  f.blocking = false;
  world.addMeter(attacker, 8);
  world.addMeter(f, 5);
  world.hitstop = Math.max(world.hitstop, m.damage >= 10 ? 6 : 4);
  world.shake = Math.max(world.shake, m.damage >= 10 ? 7 : 4);
  world.spark(f.x - f.facing * f.def.width * 0.3, f.y - f.def.height * 0.6, 'hit');
  if (m.damage >= 10) world.audio.heavy(); else world.audio.punch();
  if (f.hp <= 0) return 'ko';
  return 'hit';
}

export function updateFighter(f, inp, opp, world, frame) {
  f.stateT++;
  if (f.move) f.moveT++;
  // Face the opponent whenever free to act.
  if (f.state === 'idle' || f.state === 'walk' || f.state === 'block' || f.state === 'jump') {
    f.facing = opp.x >= f.x ? 1 : -1;
  }

  switch (f.state) {
    case 'ko':
    case 'win':
      f.vx = 0;
      break;

    case 'down': {
      f.downT++;
      f.vx *= 0.8;
      f.x += f.vx;
      if (f.downT > 45) { f.state = 'idle'; f.stateT = 0; }
      break;
    }

    case 'hitstun': {
      f.x += f.vx;
      f.vx *= 0.82;
      if (f.stateT > 13) { f.state = 'idle'; f.stateT = 0; }
      break;
    }

    case 'blockstun': {
      f.x += f.vx;
      f.vx *= 0.82;
      if (f.stateT > 9) { f.state = 'block'; f.stateT = 0; }
      break;
    }

    case 'launch': {
      f.vy += f.def.gravity;
      f.y += f.vy;
      f.x += f.vx;
      f.vx *= 0.97;
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y; f.vy = 0; f.onGround = true;
        f.state = 'down'; f.downT = 0; f.stateT = 0;
        world.dust(f.x, f.y);
      }
      break;
    }

    case 'attack': {
      const m = MOVES[f.move];
      const total = m.startup + m.active + m.recovery;
      // Slight forward drift on heavy / uppercut.
      if (f.move === 'heavy' && f.moveT < m.startup) f.x += f.facing * 0.7;
      if (f.moveT >= total) {
        f.state = 'idle'; f.stateT = 0; f.move = null; f.moveT = 0;
      }
      break;
    }

    case 'dash': {
      f.x += f.dashDir * 11;
      if (f.stateT === 1) world.dust(f.x, f.y);
      if (f.stateT >= 9) { f.state = 'idle'; f.stateT = 0; }
      break;
    }

    default: { // idle / walk / jump / block — free to act
      f.blocking = false;
      const moveHeld = inp.left ? -1 : inp.right ? 1 : 0;
      // Double-tap a direction to dash.
      for (const dir of ['left', 'right']) {
        if (inp[dir + 'Pressed']) {
          if (f.lastTapDir === dir && frame - f.lastTapFrame <= 14 && f.onGround) {
            f.state = 'dash'; f.stateT = 0;
            f.dashDir = dir === 'left' ? -1 : 1;
            f.facing = f.dashDir;
            world.audio.dash();
            return;
          }
          f.lastTapDir = dir;
          f.lastTapFrame = frame;
        }
      }
      if (f.onGround && inp.block) {
        f.state = 'block'; f.stateT = 0; f.blocking = true;
        break;
      }
      if (f.onGround && inp.jumpPressed) {
        f.vy = -f.def.jumpVel;
        f.onGround = false;
        f.state = 'jump'; f.stateT = 0;
        world.audio.jump();
        break;
      }
      if (f.onGround && inp.lightPressed) { startMove(f, 'light', world); break; }
      if (f.onGround && inp.heavyPressed) { startHeavy(f, inp, opp, world); break; }
      if (f.onGround && inp.specialPressed) {
        if (startMove(f, 'special', world)) break;
        // Not enough meter: fall through to movement.
      }
      if (moveHeld !== 0 && f.onGround) {
        f.state = 'walk';
        f.walkCycle += 1;
        f.x += moveHeld * f.def.walkSpeed;
      } else if (f.onGround) {
        f.state = 'idle';
      }
      // Air control.
      if (!f.onGround) {
        f.state = 'jump';
        f.x += moveHeld * f.def.walkSpeed * 0.6;
      }
      break;
    }
  }

  // Gravity + landing.
  if (!f.onGround && f.state !== 'launch') {
    f.vy += f.def.gravity;
    f.y += f.vy;
    if (f.y >= GROUND_Y) {
      const wasAir = f.state === 'jump';
      f.y = GROUND_Y; f.vy = 0; f.onGround = true;
      if (wasAir) { world.dust(f.x, f.y); world.audio.land(); }
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
  }

  // Keep fighters on stage and from passing through each other.
  f.x = Math.max(WALK_MIN_X, Math.min(WALK_MAX_X, f.x));
  const minGap = (f.def.width + opp.def.width) / 2 - 6;
  if (f.onGround && opp.onGround && Math.abs(f.x - opp.x) < minGap) {
    const push = (minGap - Math.abs(f.x - opp.x)) / 2;
    const dir = f.x < opp.x ? -1 : 1;
    f.x += dir * push;
    opp.x -= dir * push;
  }
}

// Heavy attack variants: sweep when holding down, uppercut when the foe is
// airborne. Call this instead of plain startMove('heavy') from the world.
export function startHeavy(f, inp, opp, world) {
  if (inp.block) return startMove(f, 'sweep', world);
  if (!opp.onGround || opp.state === 'launch') return startMove(f, 'uppercut', world);
  return startMove(f, 'heavy', world);
}
