// Tumbleforge — the world: bodies, joints, the arena (ground, walls, the
// water gap, pedestals, star and flag), the three challenges and the score.
// The physics engine moves bodies; this file decides what the game means.
import { CHALLENGES, FIELD, GROUND_Y, PARTS } from './config.js';
import { makeBody, makeJoint, makeStatic, stepWorld } from './physics.js';
import { mulberry32, range } from './random.js';

export const MODE_BUILD = 'build';
export const MODE_PLAY = 'play';

/** A fresh world: arena statics plus an empty parts list. */
export function createWorld(seed = 20261129) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    mode: MODE_BUILD,
    time: 0,
    bodies: [],
    joints: [],
    statics: [],
    particles: [],
    shake: 0,
    score: 0,
    bestHeight: 0,
    cratesDown: 0,
    bridgeDone: false,
    starDone: false,
    cratesDone: false,
    messages: [],
    gravityScale: 1,
    slowMo: false,
    cannonCooldown: 0,
    stats: { placed: 0, fired: 0, booms: 0, quakes: 0 },
    star: CHALLENGES[0].star,
    pedestals: CHALLENGES[1].pedestals,
    gap: CHALLENGES[2].gap,
    ballStart: CHALLENGES[2].ballStart,
  };
  buildArena(world);
  return world;
}

/** Ground, side walls, the water gap, pedestals and the bridge ball. */
function buildArena(world) {
  const { statics } = world;
  // Ground left of the gap and right of it; the gap is open water.
  statics.push(makeStatic('rect', 415, GROUND_Y + 40, 830, 80, 0));
  statics.push(makeStatic('rect', 1140, GROUND_Y + 40, 280, 80, 0));
  statics.push(makeStatic('rect', -20, FIELD.height / 2, 40, FIELD.height, 0));
  statics.push(makeStatic('rect', FIELD.width + 20, FIELD.height / 2, 40, FIELD.height, 0));
  // Pedestals for the gold crates.
  for (const p of world.pedestals) {
    statics.push(makeStatic('rect', p.x, (p.top + GROUND_Y) / 2, 56, GROUND_Y - p.top, 0));
  }
  // The bridge ball waits on the left lip of the gap.
  const ball = makeBody(PARTS.ball, world.ballStart.x, world.ballStart.y);
  ball.def = { ...PARTS.ball, color: '#37c978', edge: '#1e7a45', label: 'Bola Jembatan' };
  ball.isBridgeBall = true;
  world.bodies.push(ball);
}

/** Add a part body at a position; returns the body or null when full. */
export function spawnPart(world, partKey, x, y, angle = 0) {
  const def = PARTS[partKey];
  if (!def || world.bodies.length >= 220) return null;
  const body = makeBody(def, x, y, angle);
  body.bornAt = world.time;
  world.bodies.push(body);
  world.stats.placed += 1;
  return body;
}

/** Remove a body and every joint that touches it. */
export function removeBody(world, body) {
  body.dead = true;
  world.joints = world.joints.filter((j) => j.a !== body && j.b !== body);
  world.bodies = world.bodies.filter((b) => b !== body);
}

/** Weld two bodies with a pin joint at a world point. */
export function weldAt(world, a, b, x, y) {
  if (!a || !b || a === b) return false;
  if (world.joints.some((j) => (j.a === a && j.b === b) || (j.a === b && j.b === a))) return false;
  const toLocal = (body) => {
    const c = Math.cos(-body.angle), s = Math.sin(-body.angle);
    const dx = x - body.x, dy = y - body.y;
    return { x: dx * c - dy * s, y: dx * s + dy * c };
  };
  const la = toLocal(a), lb = toLocal(b);
  world.joints.push(makeJoint(a, b, la.x, la.y, lb.x, lb.y));
  return true;
}

/** Fire every cannon on the field toward its barrel angle. */
export function fireCannons(world) {
  if (world.cannonCooldown > 0) return 0;
  let fired = 0;
  for (const b of world.bodies) {
    if (b.dead || b.kind !== 'cannon') continue;
    const angle = b.angle - Math.PI / 2;
    const mx = b.x + Math.cos(angle) * 52;
    const my = b.y + Math.sin(angle) * 52;
    const ball = makeBody(PARTS.ball, mx, my);
    ball.vx = Math.cos(angle) * 780;
    ball.vy = Math.sin(angle) * 780;
    ball.isCannonball = true;
    world.bodies.push(ball);
    world.particles.push({ type: 'smoke', x: mx, y: my, vx: 0, vy: -30, life: 0.5, max: 0.5, size: 14 });
    fired += 1;
  }
  if (fired > 0) {
    world.cannonCooldown = 0.45;
    world.stats.fired += fired;
    world.messages.push({ text: `DOR! ${fired} meriam menembak`, at: world.time });
  }
  return fired;
}

/** Detonate a bomb body: radial impulse + fire particles + shake. */
export function explode(world, bomb) {
  const R = 260;
  for (const b of world.bodies) {
    if (b.dead || b === bomb || b.fixed) continue;
    const dx = b.x - bomb.x, dy = b.y - bomb.y;
    const dist = Math.hypot(dx, dy);
    if (dist > R || dist < 1) continue;
    const force = (1 - dist / R) * 950;
    b.vx += (dx / dist) * force;
    b.vy += (dy / dist) * force - 180;
    b.angVel += (world.rng() - 0.5) * 14;
  }
  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * Math.PI * 2 + world.rng() * 0.3;
    const speed = range(world.rng, 120, 420);
    world.particles.push({
      type: 'fire', x: bomb.x, y: bomb.y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      life: range(world.rng, 0.3, 0.7), max: 0.7, size: range(world.rng, 4, 10),
    });
  }
  world.shake = 14;
  world.stats.booms += 1;
  removeBody(world, bomb);
}

/** Shake the whole arena: a quake that tests every structure. */
export function quake(world) {
  for (const b of world.bodies) {
    if (b.dead || b.fixed) continue;
    b.vx += (world.rng() - 0.5) * 320;
    b.vy -= world.rng() * 120;
    b.angVel += (world.rng() - 0.5) * 6;
  }
  world.shake = 18;
  world.stats.quakes += 1;
  world.messages.push({ text: 'GEMPA! Semua struktur diuji', at: world.time });
}

/** Drop a wrecking ball from the crane hook above the field. */
export function dropWrecker(world) {
  const ball = makeBody(PARTS.ball, 640 + range(world.rng, -260, 260), 60);
  ball.r = 34;
  ball.mass = 9;
  ball.invMass = 1 / 9;
  ball.inertia = 0.5 * 9 * 34 * 34;
  ball.invInertia = 1 / ball.inertia;
  ball.def = { ...PARTS.ball, color: '#2b2f36', edge: '#101216', label: 'Bola Penghancur' };
  ball.isWrecker = true;
  ball.vy = 60;
  world.bodies.push(ball);
  world.messages.push({ text: 'Bola penghancur dijatuhkan!', at: world.time });
  return ball;
}

function burstDust(world, x, y, strength) {
  const n = Math.min(10, Math.floor(strength / 60));
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      type: 'dust', x, y,
      vx: range(world.rng, -70, 70), vy: range(world.rng, -90, -10),
      life: range(world.rng, 0.3, 0.6), max: 0.6, size: range(world.rng, 3, 7),
    });
  }
}

function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 300 * dt;
    p.vx *= 0.98;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

function checkChallenges(world) {
  // Star: any player-built part touches the star ring.
  if (!world.starDone) {
    for (const b of world.bodies) {
      if (b.dead || b.fixed || b.isBridgeBall || b.isCannonball || b.isWrecker) continue;
      const reach = (b.kind === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2);
      if (Math.hypot(b.x - world.star.x, b.y - world.star.y) < world.star.r + reach) {
        world.starDone = true;
        world.score += 300;
        world.messages.push({ text: 'BINTANG DIRAIH! +300', at: world.time });
        break;
      }
    }
  }
  // Crates: a gold crate that fell off its pedestal or tipped far.
  if (!world.cratesDone) {
    let down = 0;
    for (const b of world.bodies) {
      if (b.dead || b.def?.label !== 'Emas') continue;
      const ped = world.pedestals.find((p) => Math.abs(p.x - b.homeX) < 40);
      const offPedestal = !ped || Math.abs(b.x - ped.x) > 60 || b.y > ped.top + 70;
      const tipped = Math.abs(((b.angle % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)) > 0.5;
      if (offPedestal || tipped) down += 1;
    }
    if (down > world.cratesDown) {
      world.score += (down - world.cratesDown) * 150;
      world.messages.push({ text: `Peti emas jatuh (${down}/3)! +${(down - world.cratesDown) * 150}`, at: world.time });
      world.cratesDown = down;
    }
    if (world.cratesDown >= 3) world.cratesDone = true;
  }
  // Bridge: the green ball crosses the gap and reaches the flag.
  if (!world.bridgeDone) {
    const ball = world.bodies.find((b) => b.isBridgeBall && !b.dead);
    if (ball && ball.x > world.gap.flag.x && ball.y > GROUND_Y - 120) {
      world.bridgeDone = true;
      world.score += 300;
      world.messages.push({ text: 'BOLA SAMPAI DI BENDERA! +300', at: world.time });
    }
  }
  // Best height: the highest player part still standing.
  let top = GROUND_Y;
  for (const b of world.bodies) {
    if (b.dead || b.fixed || b.isBridgeBall || b.isCannonball || b.isWrecker) continue;
    if (b.y < top) top = b.y;
  }
  const height = Math.max(0, Math.round((GROUND_Y - top) / 10));
  if (height > world.bestHeight) world.bestHeight = height;
}

/** Advance the world one frame (dt seconds of wall time). */
export function updateWorld(world, dt) {
  const simDt = world.slowMo ? dt * 0.35 : dt;
  world.cannonCooldown = Math.max(0, world.cannonCooldown - dt);
  if (world.mode === MODE_PLAY) {
    world.time += simDt;
    const steps = Math.max(1, Math.round(simDt / (1 / 120)));
    for (let i = 0; i < steps; i += 1) {
      const all = [...world.statics, ...world.bodies];
      const events = stepWorld(all, world.joints, 1 / 120, world.gravityScale);
      for (const e of events) burstDust(world, e.x, e.y, e.strength);
      // Bombs with a lit fuse detonate on their own clock.
      for (const b of [...world.bodies]) {
        if (b.dead || b.def?.label !== 'Bom') continue;
        if (world.time - b.bornAt > (b.fuse || 1.6)) explode(world, b);
      }
      // Anything that fell into the water (or off the world) is gone.
      for (const b of [...world.bodies]) {
        if (!b.dead && b.y > FIELD.height + 120) {
          if (b.isBridgeBall) {
            b.x = world.ballStart.x; b.y = world.ballStart.y;
            b.vx = 0; b.vy = 0; b.angVel = 0;
            world.messages.push({ text: 'Bola jatuh ke selat — kembali ke awal', at: world.time });
          } else {
            removeBody(world, b);
          }
        }
      }
    }
    checkChallenges(world);
    world.score = Math.max(world.score, world.bestHeight);
  }
  updateParticles(world, dt);
  world.shake = Math.max(0, world.shake - dt * 30);
  world.messages = world.messages.filter((m) => world.time - m.at < 3.5);
}

/** Reset the field to the arena, keeping the score's best height zeroed. */
export function resetWorld(world) {
  const seed = world.seed;
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  world.mode = MODE_BUILD;
}
