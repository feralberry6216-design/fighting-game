// Cinder Clash — main loop, screens, ?shot= staging.
// Fixed 1/60 s steps; rendering reads world state, never the reverse.
import { VIEW_H, VIEW_W } from './config.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { createWorld, stepWorld } from './world.js';
import { drawWorld } from './render.js';
import { runShot, shotScreen } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const startBtn = document.getElementById('startBtn');
const rematchBtn = document.getElementById('rematchBtn');
const resumeBtn = document.getElementById('resumeBtn');
const hintEl = document.getElementById('hint');

const audio = new AudioEngine();
const input = new Input();
input.attach();

let screen = 'title'; // title | fight | pause | matchEnd
let world = createWorld(1, audio);
let paused = false;
let lastTs = 0;
let acc = 0;
const STEP_MS = 1000 / 60;

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function showButtons() {
  if (!startBtn || !rematchBtn || !resumeBtn) return;
  startBtn.style.display = screen === 'title' ? 'inline-block' : 'none';
  rematchBtn.style.display = screen === 'matchEnd' ? 'inline-block' : 'none';
  resumeBtn.style.display = screen === 'pause' ? 'inline-block' : 'none';
}

function startMatch() {
  world = createWorld((Math.random() * 1e9) | 0, audio);
  screen = 'fight';
  paused = false;
  audio.ensure();
  audio.startMusic();
  audio.select();
  showButtons();
  setStatus('Cinder Clash — Round 1: Ember vs Tide. P pause, R restart, M mute.');
}

function togglePause() {
  if (screen !== 'fight' && screen !== 'pause') return;
  paused = !paused;
  screen = paused ? 'pause' : 'fight';
  if (paused) audio.stopMusic();
  else audio.startMusic();
  showButtons();
}

function restartMatch() {
  audio.stopMusic();
  startMatch();
}

if (startBtn) startBtn.addEventListener('click', () => { audio.ensure(); startMatch(); });
if (rematchBtn) rematchBtn.addEventListener('click', () => { audio.ensure(); restartMatch(); });
if (resumeBtn) resumeBtn.addEventListener('click', () => togglePause());

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (VIEW_W / rect.width);
  const y = (e.clientY - rect.top) * (VIEW_H / rect.height);
  input.click(x, y);
  audio.ensure();
  if (screen === 'title') startMatch();
  else if (screen === 'matchEnd') restartMatch();
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && screen === 'title') { audio.ensure(); startMatch(); }
  if (e.code === 'Enter' && screen === 'matchEnd') { audio.ensure(); restartMatch(); }
});

function stepFrame() {
  if (input.consumeGlobal('pause')) togglePause();
  if (input.consumeGlobal('restart')) restartMatch();
  if (input.consumeGlobal('mute')) {
    audio.ensure();
    audio.setMuted(!audio.muted);
    setStatus(audio.muted ? 'Muted — press M to unmute.' : 'Sound on.');
  }
  if (screen === 'fight' && !paused) {
    const i1 = input.read(0);
    const i2 = input.read(1);
    stepWorld(world, { p1: i1, p2: i2 });
    if (world.phase === 'matchEnd') {
      screen = 'matchEnd';
      audio.stopMusic();
      showButtons();
      setStatus(`${world.matchWinner ? world.matchWinner.def.name : 'Nobody'} wins the match — press R or click REMATCH.`);
    } else if (world.phase === 'roundEnd' && world.roundWinner) {
      setStatus(`${world.roundWinner.def.name} takes round ${world.round}.`);
    }
  } else if (screen === 'matchEnd' || screen === 'pause') {
    // Keep particles / banners animating behind the overlay.
    stepWorld(world, { p1: input.read(0), p2: input.read(1) });
  }
}

function frame(ts) {
  requestAnimationFrame(frame);
  if (!lastTs) lastTs = ts;
  let dt = ts - lastTs;
  lastTs = ts;
  if (dt > 250) dt = 250; // tab was hidden; don't spiral
  acc += dt;
  let steps = 0;
  while (acc >= STEP_MS && steps < 5) {
    stepFrame();
    acc -= STEP_MS;
    steps++;
  }
  if (steps === 5) acc = 0;
  drawWorld(ctx, world, screen);
  if (hintEl) {
    hintEl.textContent = screen === 'title'
      ? 'P1: A/D move · W jump · S block · F light · G heavy · V special — P2: arrows · , light · . heavy · / special'
      : screen === 'fight'
        ? `Round ${world.round} — Ember ${world.p1.hp} HP · Tide ${world.p2.hp} HP — P pause · R restart · M mute`
        : screen === 'pause'
          ? 'Paused — press P to resume'
          : `${world.matchWinner ? world.matchWinner.def.name : 'Draw'} wins! Press R or click REMATCH.`;
  }
}

// ---- ?shot= mode: deterministic still, no animation loop ----
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // Still frames: hide the page buttons so no half-cut button shows in shots.
  const btns = document.getElementById('buttons');
  if (btns) btns.style.display = 'none';
  const seed = Number(params.get('seed') || '1');
  const shotWorld = runShot(shot, seed, input, audio);
  world = shotWorld;
  screen = shotScreen(shot);
  drawWorld(ctx, world, screen);
  setStatus(`Shot: ${shot} (seed ${seed}).`);
  window.__shotReady = true;
} else {
  showButtons();
  setStatus('Cinder Clash — click START or press Enter. Two players, one keyboard.');
  requestAnimationFrame(frame);
}

// Debug handle (read-only state for playtests).
window.__game = { get world() { return world; }, get screen() { return screen; } };
