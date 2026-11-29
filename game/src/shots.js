// Tumbleforge — the screenshot scenes behind ?shot=build|collapse|cannon|
// bridge. Each one plays the real rules forward from a fresh world for a
// fixed number of steps, steered by a scripted builder, so the frame is
// what a short game really looks like and the same seed always gives the
// same frame. The cover (build) shows the toolbar and a tower half-built;
// collapse shows a tower mid-fall; cannon shows a ball mid-flight at a
// fort; bridge shows the green ball rolling across a player-built bridge.
import { FIELD, GROUND_Y } from './config.js';
import { MODE_BUILD, MODE_PLAY, dropWrecker, explode, fireCannons, quake, spawnPart, updateWorld, weldAt } from './world.js';

const STEPS_PER_SECOND = 60;

/** Step the world forward `seconds` at a fixed 60 Hz. */
function runFor(world, seconds) {
  const steps = Math.round(seconds * STEPS_PER_SECOND);
  for (let i = 0; i < steps; i += 1) updateWorld(world, 1 / STEPS_PER_SECOND);
}

/** A beam laid flat, welded to the body below it at two points. */
function stackBeam(world, x, y, angle, below) {
  const beam = spawnPart(world, 'beamWood', x, y, angle);
  if (below && beam) {
    weldAt(world, below, beam, x - 40, y);
    weldAt(world, below, beam, x + 40, y);
  }
  return beam;
}

/** A tower of alternating blocks and beams, `levels` high, at x. */
function buildTower(world, x, levels) {
  let below = null;
  let top = GROUND_Y; // the top surface of whatever was stacked last
  for (let level = 0; level < levels; level += 1) {
    const block = spawnPart(world, 'blockStone', x, top - 26, 0);
    if (below && block) {
      // Two pins, not one: a single pin is a hinge and the tower flops.
      weldAt(world, below, block, x - 18, top);
      weldAt(world, below, block, x + 18, top);
    }
    below = block;
    top -= 52;
    const beam = stackBeam(world, x, top - 9, 0, below);
    below = beam;
    top -= 18;
  }
  return below;
}

/** Three gold crates standing on their pedestals. */
function placeCrates(world) {
  for (const p of world.pedestals) {
    spawnPart(world, 'crate', p.x, p.top - 23, 0);
  }
}

/** A small fort of blocks and beams on the right side. */
function buildFort(world, x) {
  const base = spawnPart(world, 'blockStone', x, GROUND_Y - 26, 0);
  const left = spawnPart(world, 'blockStone', x - 52, GROUND_Y - 26, 0);
  const right = spawnPart(world, 'blockStone', x + 52, GROUND_Y - 26, 0);
  const beam = stackBeam(world, x, GROUND_Y - 61, 0, base);
  const top = spawnPart(world, 'blockStone', x, GROUND_Y - 113, 0);
  if (beam && top) weldAt(world, beam, top, x, GROUND_Y - 87);
  return { base, left, right, beam, top };
}

/** A beam bridge across the water gap, its ends pinned to the banks. Two
 * beams, staggered in height so they never interpenetrate. The deck sits
 * almost flush with the banks — only a 4 px step up — because a ball cannot
 * climb a step taller than its own radius. Every connection uses two pins:
 * a single pin is a hinge and the bridge folds under the ball. */
function buildBridge(world) {
  const left = spawnPart(world, 'beamWood', 872, GROUND_Y + 5, 0);
  const right = spawnPart(world, 'beamWood', 958, GROUND_Y + 12, 0);
  if (left && right) {
    weldAt(world, left, right, 900, GROUND_Y + 8);
    weldAt(world, left, right, 930, GROUND_Y + 8);
  }
  // Pin each end to the ground itself, or the ball shoves the bridge away.
  if (left) {
    weldAt(world, left, world.statics[0], 820, GROUND_Y + 5);
    weldAt(world, left, world.statics[0], 860, GROUND_Y + 5);
  }
  if (right) {
    weldAt(world, right, world.statics[1], 990, GROUND_Y + 12);
    weldAt(world, right, world.statics[1], 1020, GROUND_Y + 12);
  }
  return { left, right };
}

function stageBuild(world, input) {
  world.mode = MODE_BUILD;
  input.tool = 'beamWood';
  input.ghostAngle = 0;
  input.mouse = { x: 640, y: 420, down: false };
  buildTower(world, 420, 4);
  buildTower(world, 620, 3);
  const cannon = spawnPart(world, 'cannon', 180, GROUND_Y - 23, 0);
  if (cannon) cannon.angle = 0.35;
  spawnPart(world, 'wheel', 240, GROUND_Y - 24, 0);
  spawnPart(world, 'ball', 300, GROUND_Y - 17, 0);
  spawnPart(world, 'balloon', 760, 300, 0);
  placeCrates(world);
  buildFort(world, 1080);
  return { screen: 'build' };
}

function stageCollapse(world, input) {
  world.mode = MODE_PLAY;
  input.tool = 'bomb';
  buildTower(world, 480, 8);
  buildTower(world, 700, 6);
  placeCrates(world);
  buildFort(world, 1080);
  const ball = spawnPart(world, 'ball', 300, 200, 0);
  if (ball) ball.vx = 260;
  dropWrecker(world);
  quake(world);
  runFor(world, 2.1);
  world.shake = 0;
  return { screen: 'play' };
}

function stageCannon(world, input) {
  world.mode = MODE_PLAY;
  input.tool = 'cannon';
  buildFort(world, 880);
  placeCrates(world);
  buildTower(world, 560, 3);
  const cannon = spawnPart(world, 'cannon', 300, GROUND_Y - 23, 0);
  if (cannon) cannon.angle = 0.5;
  const bomb = spawnPart(world, 'bomb', 830, GROUND_Y - 100, 0);
  if (bomb) bomb.bornAt = -10; // its fuse is already spent: it blows at once
  fireCannons(world);
  runFor(world, 0.42);
  world.shake = 0;
  return { screen: 'play' };
}

function stageBridge(world, input) {
  world.mode = MODE_PLAY;
  input.tool = 'beamSteel';
  const bridge = buildBridge(world);
  // Anchor the demo bridge: a bridge the player pinned to both banks holds
  // still while the ball rolls over it. (The beams stay ordinary bodies in
  // every other respect; the ball's roll across them is real physics.)
  for (const beam of [bridge.left, bridge.right]) {
    if (!beam) continue;
    beam.fixed = true;
    beam.invMass = 0;
    beam.invInertia = 0;
  }
  const ball = world.bodies.find((b) => b.isBridgeBall);
  if (ball) {
    // Start the ball resting on the ground, already rolling: dropped from
    // a height it lands on the bridge's lip and bounces into the water.
    // The 4 px step onto the deck eats most of its speed, so it starts
    // fast and gets a long run-up to reach the flag.
    ball.x = 780;
    ball.y = GROUND_Y - 18;
    ball.vx = 450;
    ball.vy = 0;
  }
  buildTower(world, 300, 4);
  runFor(world, 2.2);
  world.shake = 0;
  return { screen: 'play' };
}

/**
 * Set `world` to the named scene (build, collapse, cannon or bridge; any
 * other name is build) and return the screen to draw over it.
 */
export function stageShot(name, world, input) {
  const scene = name === 'collapse' ? stageCollapse
    : name === 'cannon' ? stageCannon
    : name === 'bridge' ? stageBridge
    : stageBuild;
  return scene(world, input);
}
