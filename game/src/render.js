// Canvas art: lantern rooftop dojo stage, procedural vector fighters,
// hit sparks, projectiles, HUD, and all screens. No image assets.
import { GROUND_Y, STAGE, VIEW_H, VIEW_W } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Deterministic wobble for lanterns / flames, from the frame counter.
function wob(t, amp, speed) {
  return Math.sin(t * speed) * amp;
}

export function drawStage(ctx, world) {
  const t = world.frame;
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);
  // Low sun.
  const sun = ctx.createRadialGradient(STAGE.sunX, STAGE.sunY, 8, STAGE.sunX, STAGE.sunY, 150);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 150, 80, 0.55)');
  sun.addColorStop(1, 'rgba(255, 120, 60, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(STAGE.sunX - 160, STAGE.sunY - 160, 320, 320);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(STAGE.sunX, STAGE.sunY, STAGE.sunR, 0, Math.PI * 2);
  ctx.fill();
  // Distant rooftops.
  ctx.fillStyle = '#241533';
  const roofs = [[0, 470, 260, 60], [210, 500, 300, 50], [760, 480, 260, 70], [1010, 505, 270, 55]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, GROUND_Y - y);
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.lineTo(x + w / 2, y - 34);
    ctx.lineTo(x + w + 14, y);
    ctx.closePath();
    ctx.fill();
  }
  // Dojo back wall: dark panels + beam.
  ctx.fillStyle = '#2c1c33';
  ctx.fillRect(0, 470, VIEW_W, GROUND_Y - 470);
  ctx.fillStyle = '#3a2438';
  for (let x = 40; x < VIEW_W; x += 130) ctx.fillRect(x, 478, 6, GROUND_Y - 478);
  ctx.fillStyle = '#4a2c3a';
  ctx.fillRect(0, 470, VIEW_W, 10);
  // Paper lanterns on strings.
  const lanterns = [150, 340, 640, 940, 1130];
  for (let i = 0; i < lanterns.length; i++) {
    const lx = lanterns[i];
    const ly = 150 + (i % 2) * 26 + wob(t + i * 40, 3, 0.02);
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 70);
    glow.addColorStop(0, 'rgba(255, 170, 80, 0.5)');
    glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 70, ly - 70, 140, 140);
    ctx.strokeStyle = '#1c1020';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx, 96);
    ctx.lineTo(lx, ly - 26);
    ctx.stroke();
    ctx.fillStyle = i % 2 ? '#ff9a3d' : '#ff6a4d';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 24, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 15, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 40, 20, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(lx, ly - 8, 20, 8, 0, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(lx, ly + 10, 20, 8, 0, 0, Math.PI);
    ctx.stroke();
  }
  // Wooden floor.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  floor.addColorStop(0, '#6b4a2f');
  floor.addColorStop(1, '#3d2817');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let y = GROUND_Y + 18; y < VIEW_H; y += 22) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  for (let x = 90; x < VIEW_W; x += 190) {
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y); ctx.lineTo(x - 26, VIEW_H); ctx.stroke();
  }
  // Center dojo mat.
  ctx.fillStyle = 'rgba(190, 60, 50, 0.28)';
  ctx.fillRect(300, GROUND_Y + 6, 680, VIEW_H - GROUND_Y - 12);
  ctx.strokeStyle = 'rgba(255, 220, 180, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(306, GROUND_Y + 10, 668, VIEW_H - GROUND_Y - 20);
}

function drawFighter(ctx, f, frame) {
  const def = f.def;
  const h = def.height;
  const bob = f.state === 'idle' ? Math.sin(frame * 0.08 + (f.id === 'ember' ? 0 : 2)) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkCycle * 0.45) * 14 : 0;

  ctx.save();
  ctx.translate(f.x, f.y);
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 42, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(f.facing, 1);

  if (f.state === 'down' || f.state === 'ko') {
    // Lying flat, stars circling when KO'd.
    ctx.fillStyle = def.dark;
    rr(ctx, -58, -26, 116, 30, 14);
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(52, -14, 15, 0, Math.PI * 2);
    ctx.fill();
    if (f.state === 'ko') {
      ctx.fillStyle = '#ffd23f';
      for (let i = 0; i < 3; i++) {
        const a = frame * 0.12 + (i * Math.PI * 2) / 3;
        const sx = 52 + Math.cos(a) * 26;
        const sy = -34 + Math.sin(a) * 10;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  const hipY = -h * 0.52 + bob * 0.4;
  const shoulderY = -h * 0.86 + bob;
  const headY = -h * 0.98 + bob;
  const lean = f.state === 'hitstun' || f.state === 'blockstun' ? -0.16
    : f.state === 'dash' ? 0.28
    : f.state === 'attack' && f.move === 'heavy' ? 0.14
    : f.state === 'block' ? 0.08 : 0;
  ctx.rotate(lean);

  // Legs.
  const legColor = '#2a1a24';
  if (f.state === 'jump' || f.state === 'launch') {
    limb(ctx, 0, hipY, -14, hipY + 30, 11, legColor);
    limb(ctx, 0, hipY, 16, hipY + 24, 11, legColor);
  } else if (f.state === 'attack' && f.move === 'sweep') {
    limb(ctx, 0, hipY, -12, 0, 11, legColor);
    limb(ctx, 0, hipY, 52, -6, 11, def.dark);
  } else if (f.state === 'block') {
    limb(ctx, 0, hipY, -16, 0, 11, legColor);
    limb(ctx, 0, hipY, 14, 0, 11, legColor);
  } else {
    limb(ctx, 0, hipY, -12 + walkSwing, 0, 11, legColor);
    limb(ctx, 0, hipY, 12 - walkSwing, 0, 11, legColor);
  }

  // Torso: gi top in fighter colour, sash accent.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.moveTo(-20, shoulderY + 6);
  ctx.quadraticCurveTo(0, shoulderY - 8, 20, shoulderY + 6);
  ctx.lineTo(16, hipY + 4);
  ctx.lineTo(-16, hipY + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(-17, hipY - 8, 34, 7);
  // Chest emblem.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(0, shoulderY + 16, 5, 0, Math.PI * 2);
  ctx.fill();

  // Arms — pose depends on state / move.
  const armColor = def.color;
  const skin = '#f2c9a0';
  const elbow = (ax, ay, bx, by) => limb(ctx, ax, ay, bx, by, 9, armColor);
  if (f.state === 'attack') {
    if (f.move === 'light') {
      elbow(8, shoulderY + 8, 46, shoulderY + 2);
      limb(ctx, 46, shoulderY + 2, 58, shoulderY + 2, 8, skin);
      elbow(-6, shoulderY + 8, -14, shoulderY + 26);
    } else if (f.move === 'heavy') {
      elbow(8, shoulderY + 8, 30, shoulderY - 26);
      limb(ctx, 30, shoulderY - 26, 40, shoulderY - 40, 8, skin);
      elbow(-6, shoulderY + 8, -20, shoulderY + 20);
    } else if (f.move === 'uppercut') {
      elbow(8, shoulderY + 8, 26, shoulderY - 34);
      limb(ctx, 26, shoulderY - 34, 30, shoulderY - 52, 8, skin);
      elbow(-6, shoulderY + 8, -18, shoulderY + 22);
    } else if (f.move === 'sweep') {
      elbow(8, shoulderY + 8, 26, shoulderY + 26);
      elbow(-6, shoulderY + 8, -24, shoulderY + 18);
    } else if (f.move === 'special') {
      elbow(8, shoulderY + 8, 34, shoulderY - 4);
      limb(ctx, 34, shoulderY - 4, 46, shoulderY - 4, 8, skin);
      elbow(-6, shoulderY + 8, 20, shoulderY - 16);
    }
  } else if (f.state === 'block' || f.state === 'blockstun') {
    elbow(8, shoulderY + 8, 30, shoulderY + 2);
    limb(ctx, 30, shoulderY + 2, 34, shoulderY - 12, 8, skin);
    elbow(-6, shoulderY + 8, 22, shoulderY + 14);
    limb(ctx, 22, shoulderY + 14, 30, shoulderY + 2, 8, skin);
  } else if (f.state === 'win') {
    elbow(8, shoulderY + 8, 26, shoulderY - 34);
    limb(ctx, 26, shoulderY - 34, 30, shoulderY - 52, 8, skin);
    elbow(-6, shoulderY + 8, -20, shoulderY + 18);
  } else if (f.state === 'hitstun') {
    elbow(8, shoulderY + 8, -8, shoulderY - 18);
    elbow(-6, shoulderY + 8, -24, shoulderY + 6);
  } else {
    const swing = f.state === 'walk' ? Math.sin(f.walkCycle * 0.45) * 8 : Math.sin(frame * 0.08) * 2;
    elbow(8, shoulderY + 8, 22 + swing, shoulderY + 26);
    elbow(-6, shoulderY + 8, -16 - swing, shoulderY + 26);
  }

  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(6, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  // Hair / crest.
  if (f.id === 'ember') {
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(-8, headY - 6);
    ctx.lineTo(-2, headY - 30 - wob(frame, 3, 0.1));
    ctx.lineTo(6, headY - 14);
    ctx.lineTo(14, headY - 32 - wob(frame + 20, 3, 0.13));
    ctx.lineTo(20, headY - 10);
    ctx.lineTo(18, headY + 2);
    ctx.lineTo(-10, headY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(2, headY - 12);
    ctx.lineTo(8, headY - 24);
    ctx.lineTo(14, headY - 10);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#35c4ff';
    ctx.beginPath();
    ctx.moveTo(-8, headY - 4);
    ctx.quadraticCurveTo(0, headY - 30 - wob(frame, 2, 0.09), 22, headY - 12);
    ctx.quadraticCurveTo(12, headY - 6, 16, headY + 2);
    ctx.lineTo(-10, headY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7fe3d0';
    ctx.beginPath();
    ctx.arc(8, headY - 16, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1c1020';
  ctx.beginPath();
  ctx.arc(14, headY - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Full-meter aura.
  if (f.meter >= 50 && f.state !== 'ko') {
    ctx.strokeStyle = f.id === 'ember' ? 'rgba(255, 140, 26, 0.8)' : 'rgba(53, 196, 255, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -h / 2, h * 0.62 + wob(frame, 3, 0.08), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius * 2.4);
    glow.addColorStop(0, p.color);
    glow.addColorStop(0.4, p.kind === 'fireball' ? 'rgba(255, 90, 20, 0.45)' : 'rgba(53, 196, 255, 0.45)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    if (p.kind === 'fireball') {
      ctx.fillStyle = '#ff8c1a';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius + 6, p.radius - 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.arc(4, -2, p.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#35c4ff';
      ctx.beginPath();
      ctx.ellipse(0, 0, p.radius + 8, p.radius - 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#bfe9ff';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(i * 12, -6 + Math.abs(i) * 4, 6, Math.PI, 0);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    if (pt.kind === 'spark') {
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(Math.atan2(pt.vy, pt.vx));
      ctx.fillRect(-pt.size * 1.6, -1.5, pt.size * 3.2, 3);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function bar(ctx, x, y, w, h, frac, color, bg, alignRight) {
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, 5);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillStyle = color;
  if (fw > 2) {
    if (alignRight) rr(ctx, x + w - fw, y, fw, h, 5);
    else rr(ctx, x, y, fw, h, 5);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 5);
  ctx.stroke();
}

export function drawHUD(ctx, world) {
  const p1 = world.p1;
  const p2 = world.p2;
  ctx.textBaseline = 'alphabetic';
  // Health bars.
  bar(ctx, 40, 26, 480, 26, p1.hp / 100, p1.hp > 30 ? '#ffcf3d' : '#ff4d2e', '#1c0f1e', true);
  bar(ctx, 760, 26, 480, 26, p2.hp / 100, p2.hp > 30 ? '#ffcf3d' : '#ff4d2e', '#1c0f1e', false);
  // Names + round pips.
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.fillText('EMBER', 44, 78);
  ctx.textAlign = 'right';
  ctx.fillText('TIDE', 1236, 78);
  const pip = (x, won) => {
    ctx.fillStyle = won ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x, 74, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };
  for (let i = 0; i < 2; i++) pip(150 + i * 24, p1.rounds > i);
  for (let i = 0; i < 2; i++) pip(1130 - i * 24, p2.rounds > i);
  // Timer.
  const secs = Math.max(0, Math.ceil(world.timerFrames / 60));
  ctx.fillStyle = '#1c0f1e';
  ctx.beginPath();
  ctx.arc(640, 44, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = secs <= 10 ? '#ff4d2e' : '#ffd23f';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = secs <= 10 ? '#ff6a4d' : '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(secs), 640, 55);
  // Meter bars.
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('METER', 44, 108);
  bar(ctx, 40, 112, 300, 10, p1.meter / 100, p1.def.glow, '#1c0f1e', false);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7fe3d0';
  ctx.fillText('METER', 1236, 108);
  bar(ctx, 940, 112, 300, 10, p2.meter / 100, p2.def.glow, '#1c0f1e', false);
  if (p1.meter >= 50) {
    ctx.fillStyle = '#ffd23f';
    ctx.textAlign = 'left';
    ctx.fillText('SPECIAL READY — V', 348, 123);
  }
  if (p2.meter >= 50) {
    ctx.fillStyle = '#ffd23f';
    ctx.textAlign = 'right';
    ctx.fillText('SPECIAL READY — /', 932, 123);
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText(`ROUND ${world.round}  ·  FIRST TO ${2}`, 640, 108);
}

function bigBanner(ctx, text, sub, scale, color) {
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.font = 'bold 92px sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 26px sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 48);
    ctx.fillStyle = '#fff';
    ctx.fillText(sub, 0, 48);
  }
  ctx.restore();
}

export function drawWorld(ctx, world, screen) {
  ctx.save();
  if (world.shake > 0.3) {
    const s = world.shake;
    ctx.translate(
      Math.sin(world.frame * 1.7) * s,
      Math.cos(world.frame * 2.3) * s * 0.7,
    );
  }
  drawStage(ctx, world);
  drawProjectiles(ctx, world);
  // Draw the farther fighter first.
  const order = world.p1.x < world.p2.x ? [world.p2, world.p1] : [world.p1, world.p2];
  for (const f of order) drawFighter(ctx, f, world.frame);
  drawParticles(ctx, world);
  ctx.restore();

  drawHUD(ctx, world);

  if (screen === 'title') {
    ctx.fillStyle = 'rgba(12, 6, 20, 0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText('CINDER CLASH', VIEW_W / 2, 150);
    const grad = ctx.createLinearGradient(0, 90, 0, 160);
    grad.addColorStop(0, '#ffb347');
    grad.addColorStop(0.5, '#ff5a2a');
    grad.addColorStop(1, '#35c4ff');
    ctx.fillStyle = grad;
    ctx.fillText('CINDER CLASH', VIEW_W / 2, 150);
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('EMBER  vs  TIDE  —  a two-player rooftop dojo duel', VIEW_W / 2, 196);
    // Fighter cards.
    const card = (x, f, controls) => {
      ctx.fillStyle = 'rgba(20, 10, 26, 0.85)';
      rr(ctx, x, 240, 340, 272, 14);
      ctx.fill();
      ctx.strokeStyle = f.def.color;
      ctx.lineWidth = 3;
      rr(ctx, x, 240, 340, 272, 14);
      ctx.stroke();
      ctx.fillStyle = f.def.color;
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(f.def.name.toUpperCase(), x + 170, 290);
      ctx.fillStyle = '#ffd23f';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(f.def.title, x + 170, 318);
      ctx.fillStyle = '#eee';
      ctx.font = '15px sans-serif';
      const words = f.def.blurb.split(' ');
      let line = '';
      let ly = 348;
      for (const w of words) {
        if ((line + ' ' + w).trim().length > 34) {
          ctx.fillText(line.trim(), x + 170, ly);
          ly += 20;
          line = w;
        } else line += ' ' + w;
      }
      ctx.fillText(line.trim(), x + 170, ly);
      ctx.fillStyle = '#bbb';
      ctx.font = '14px monospace';
      controls.forEach((c, i) => ctx.fillText(c, x + 170, 402 + i * 19));
    };
    card(180, world.p1, ['A / D — move', 'W — jump', 'S — block', 'F — light', 'G — heavy', 'V — special']);
    card(760, world.p2, ['← / → — move', '↑ — jump', '↓ — block', ', — light', '. — heavy', '/ — special']);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('BEST OF 3 ROUNDS  ·  60 SECONDS  ·  FIRST TO 2 WINS', VIEW_W / 2, 540);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('Click START below, or press Enter — P pause · R restart · M mute', VIEW_W / 2, 572);
  }

  if (world.phase === 'intro' && screen === 'fight') {
    const s = world.phaseT < 8 ? 0.6 + world.phaseT * 0.08 : 1.15;
    bigBanner(ctx, world.banner, world.bannerSub, s, '#ffd23f');
  }
  if (world.phase === 'roundEnd' && screen === 'fight') {
    const s = world.phaseT < 8 ? 0.6 + world.phaseT * 0.08 : 1.15;
    bigBanner(ctx, world.banner, world.bannerSub, s, world.banner === 'K.O.' ? '#ff4d2e' : '#ffd23f');
  }
  if (screen === 'pause') {
    ctx.fillStyle = 'rgba(10, 5, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    bigBanner(ctx, 'PAUSED', 'Press P to resume', 1, '#fff');
  }
  if (screen === 'matchEnd' || world.phase === 'matchEnd') {
    ctx.fillStyle = 'rgba(12, 6, 20, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const w = world.matchWinner;
    const name = w ? w.def.name.toUpperCase() : 'DRAW';
    const color = w ? w.def.color : '#fff';
    bigBanner(ctx, `${name} WINS!`, world.bannerSub, 1, color);
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(`Final score — Ember ${world.p1.rounds} : ${world.p2.rounds} Tide`, VIEW_W / 2, 400);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('Click REMATCH below, or press R', VIEW_W / 2, 432);
  }
}
