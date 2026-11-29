// Tumbleforge — the entry point: the game loop, pointer and keyboard
// wiring, the title/play screens, and the deterministic ?shot= scenes the
// screenshots are taken from. The canvas fills the window; the field is
// 1280x800 and letterboxed.
import { FIELD } from './config.js';
import { createInput, keyDown, pointerDown, pointerMove, pointerUp, wheelRotate } from './input.js';
import { render } from './render.js';
import { createWorld, updateWorld } from './world.js';
import { playBoom, playClick, playFanfare, playThud, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 20261129) || 20261129;

const world = createWorld(seed);
const input = createInput();
let lastFanfares = 0;
let rafId = 0;
let lastTime = 0;

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}

function toField(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
}

function announce() {
  const done = [world.starDone, world.cratesDone, world.bridgeDone].filter(Boolean).length;
  statusEl.textContent = `Tumbleforge. Mode ${world.mode === 'build' ? 'bangun' : 'jalan'}. `
    + `Skor ${world.score}. Tantangan selesai ${done} dari 3. Bagian di lapangan ${world.bodies.length}.`;
}

function frame(time) {
  const dt = Math.min(0.05, (time - lastTime) / 1000 || 0.016);
  lastTime = time;
  const beforeBooms = world.stats.booms;
  const beforeScore = world.score;
  updateWorld(world, dt);
  if (world.stats.booms > beforeBooms) playBoom();
  if (world.score > beforeScore) {
    const done = [world.starDone, world.cratesDone, world.bridgeDone].filter(Boolean).length;
    if (done > lastFanfares) { playFanfare(); lastFanfares = done; }
  }
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  render(ctx, world, input);
  announce();
  rafId = requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  const p = toField(e.clientX, e.clientY);
  const before = world.bodies.length;
  pointerDown(world, input, p.x, p.y);
  if (world.bodies.length > before) playClick();
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  const p = toField(e.clientX, e.clientY);
  pointerMove(world, input, p.x, p.y);
});
canvas.addEventListener('pointerup', (e) => {
  pointerUp(input);
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  wheelRotate(input, e.deltaY);
}, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  unlockAudio();
  keyDown(world, input, e.code, (mode) => {
    if (mode === 'play') playClick();
  });
});
window.addEventListener('resize', resize);

resize();
if (shotName) {
  // Screenshot mode: stage the deterministic scene and draw one frame.
  stageShot(shotName, world, input);
  world.time = 0.5;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  render(ctx, world, input);
  document.title = `Tumbleforge — shot ${shotName}`;
} else {
  // A friendly opening: a half-built tower waiting in build mode.
  stageShot('build', world, input);
  world.mode = 'build';
  lastTime = performance.now();
  rafId = requestAnimationFrame(frame);
}
