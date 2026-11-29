// Tumbleforge — the physics engine: rigid bodies (circles and rotated
// rectangles), gravity, SAT collision, impulse + friction with angular
// response, and pin joints that weld parts together. No library: every line
// here is the game's own simulation, stepped at a fixed 120 Hz.
import { GRAVITY } from './config.js';

let nextId = 1;

/** Make a body. `def` is a PARTS entry; `x, y` the centre, `angle` radians. */
export function makeBody(def, x, y, angle = 0) {
  const kind = def.kind;
  const area = kind === 'circle' ? Math.PI * def.r * def.r : def.w * def.h;
  const mass = Math.max(0.001, area * 0.001 * def.density);
  const body = {
    id: nextId++,
    kind, def,
    x, y, angle,
    vx: 0, vy: 0, angVel: 0,
    w: def.w ?? 0, h: def.h ?? 0, r: def.r ?? 0,
    mass, invMass: 1 / mass,
    inertia: kind === 'circle'
      ? 0.5 * mass * def.r * def.r
      : (mass * (def.w * def.w + def.h * def.h)) / 12,
    friction: def.friction, restitution: def.restitution,
    fixed: false, sleeping: false, dead: false,
    fuse: def.fuse ?? 0, bornAt: 0,
    homeX: x, homeY: y, homeAngle: angle,
  };
  body.invInertia = 1 / body.inertia;
  return body;
}

/** A static body: infinite mass, never moves (ground, walls, pedestals). */
export function makeStatic(kind, x, y, w, h, r = 0) {
  const body = {
    id: nextId++,
    kind, def: null,
    x, y, angle: 0,
    vx: 0, vy: 0, angVel: 0,
    w, h, r,
    mass: Infinity, invMass: 0, inertia: Infinity, invInertia: 0,
    friction: 0.75, restitution: 0.1,
    fixed: true, sleeping: false, dead: false,
    fuse: 0, bornAt: 0, homeX: x, homeY: y, homeAngle: 0,
  };
  return body;
}

/** A pin joint: keeps two anchor points (local to each body) together. */
export function makeJoint(a, b, ax, ay, bx, by) {
  return { a, b, ax, ay, bx, by };
}

function rotate(x, y, cos, sin) {
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

/** World-space position of a body's local point. */
export function anchorPoint(body, lx, ly) {
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  return { x: body.x + lx * c - ly * s, y: body.y + lx * s + ly * c };
}

/** The four corners of a rectangle body, in world space. */
function rectCorners(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  return [
    rotate(-hw, -hh, c, s), rotate(hw, -hh, c, s),
    rotate(hw, hh, c, s), rotate(-hw, hh, c, s),
  ].map((p) => ({ x: b.x + p.x, y: b.y + p.y }));
}

/** Support point of a rectangle along an axis (for SAT). */
function project(corners, ax, ay) {
  let min = Infinity, max = -Infinity;
  for (const p of corners) {
    const d = p.x * ax + p.y * ay;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

function overlap(a, b) {
  return Math.min(a.max, b.max) - Math.max(a.min, b.min);
}

/** Circle vs circle: returns a contact or null. */
function collideCircleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const distSq = dx * dx + dy * dy;
  const rSum = a.r + b.r;
  if (distSq >= rSum * rSum || distSq === 0) return null;
  const dist = Math.sqrt(distSq);
  const nx = dx / dist, ny = dy / dist;
  const point = { x: a.x + nx * a.r, y: a.y + ny * a.r };
  return { a, b, nx, ny, depth: rSum - dist, point };
}

/** Circle vs rotated rectangle: returns a contact or null. */
function collideCircleRect(circle, rect) {
  const c = Math.cos(-rect.angle), s = Math.sin(-rect.angle);
  const lx = (circle.x - rect.x) * c - (circle.y - rect.y) * s;
  const ly = (circle.x - rect.x) * s + (circle.y - rect.y) * c;
  const hw = rect.w / 2, hh = rect.h / 2;
  const cx = Math.max(-hw, Math.min(hw, lx));
  const cy = Math.max(-hh, Math.min(hh, ly));
  let dx = lx - cx, dy = ly - cy;
  const inside = dx === 0 && dy === 0;
  if (inside) {
    // Circle centre is inside the rectangle: push out along the shallow axis.
    const px = hw - Math.abs(lx), py = hh - Math.abs(ly);
    if (px < py) { dx = lx < 0 ? -px : px; dy = 0; } else { dx = 0; dy = ly < 0 ? -py : py; }
  }
  const distSq = dx * dx + dy * dy;
  if (distSq >= circle.r * circle.r) return null;
  const dist = Math.sqrt(distSq) || 0.0001;
  // Normal in world space, pointing from the rectangle toward the circle.
  const cc = Math.cos(rect.angle), ss = Math.sin(rect.angle);
  let nx = (dx / dist) * cc - (dy / dist) * ss;
  let ny = (dx / dist) * ss + (dy / dist) * cc;
  if (inside) { nx = -nx; ny = -ny; }
  const point = { x: rect.x + cx * cc - cy * ss, y: rect.y + cx * ss + cy * cc };
  return { a: rect, b: circle, nx, ny, depth: circle.r - dist, point };
}

/** Rotated rectangle vs rotated rectangle, SAT on both bodies' axes. */
function collideRectRect(a, b) {
  const ca = rectCorners(a), cb = rectCorners(b);
  const axes = [];
  for (const angle of [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2]) {
    axes.push({ x: Math.cos(angle), y: Math.sin(angle) });
  }
  let bestDepth = Infinity, bestAxis = null;
  for (const ax of axes) {
    const pa = project(ca, ax.x, ax.y);
    const pb = project(cb, ax.x, ax.y);
    const depth = overlap(pa, pb);
    if (depth <= 0) return null;
    if (depth < bestDepth) { bestDepth = depth; bestAxis = ax; }
  }
  // Normal must point from a toward b.
  let nx = bestAxis.x, ny = bestAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
  // Contact point: the average of the corners of either rectangle that lie
  // inside the other one — the middle of the touching faces. (Taking the
  // single deepest corner instead puts the impulse at a far corner, the
  // lever arm inflates the effective mass, and stacked bodies sink through
  // each other.)
  const inside = (p, rect) => {
    const c = Math.cos(-rect.angle), s = Math.sin(-rect.angle);
    const lx = (p.x - rect.x) * c - (p.y - rect.y) * s;
    const ly = (p.x - rect.x) * s + (p.y - rect.y) * c;
    return Math.abs(lx) <= rect.w / 2 + 0.5 && Math.abs(ly) <= rect.h / 2 + 0.5;
  };
  const points = [];
  for (const p of cb) if (inside(p, a)) points.push(p);
  for (const p of ca) if (inside(p, b)) points.push(p);
  let point;
  if (points.length > 0) {
    point = points.reduce((sum, p) => ({ x: sum.x + p.x / points.length, y: sum.y + p.y / points.length }), { x: 0, y: 0 });
  } else {
    point = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  return { a, b, nx, ny, depth: bestDepth, point };
}

/** Find every contact between two bodies, whichever kinds they are. */
export function collide(a, b) {
  // A cannon is a rectangle for collision purposes (its look stays a cannon).
  const sa = a.kind === 'cannon' ? 'rect' : a.kind;
  const sb = b.kind === 'cannon' ? 'rect' : b.kind;
  if (sa === 'circle' && sb === 'circle') return collideCircleCircle(a, b);
  if (sa === 'circle' && sb === 'rect') {
    const c = collideCircleRect(a, b);
    if (!c) return null;
    return { a: c.b, b: c.a, nx: -c.nx, ny: -c.ny, depth: c.depth, point: c.point };
  }
  if (sa === 'rect' && sb === 'circle') return collideCircleRect(b, a);
  if (sa === 'rect' && sb === 'rect') return collideRectRect(a, b);
  return null;
}

function applyImpulse(body, ix, iy, px, py) {
  if (body.invMass === 0) return;
  body.vx += ix * body.invMass;
  body.vy += iy * body.invMass;
  const rx = px - body.x, ry = py - body.y;
  body.angVel += (rx * iy - ry * ix) * body.invInertia;
}

/** Push two overlapping bodies apart along the contact normal, once. */
function correctPosition(c) {
  const { a, b } = c;
  const invSum = a.invMass + b.invMass;
  if (invSum === 0) return;
  // Positional correction, split by inverse mass, with a small slop.
  const slop = 0.5;
  const correction = Math.max(c.depth - slop, 0) / invSum;
  const cx = c.nx * correction * 0.8, cy = c.ny * correction * 0.8;
  a.x -= cx * a.invMass; a.y -= cy * a.invMass;
  b.x += cx * b.invMass; b.y += cy * b.invMass;
}

/** Resolve one contact's velocity: normal + friction impulse. */
function resolveVelocity(c, events) {
  const { a, b, point } = c;
  const invSum = a.invMass + b.invMass;
  if (invSum === 0) return;
  // Relative velocity at the contact point.
  const rax = point.x - a.x, ray = point.y - a.y;
  const rbx = point.x - b.x, rby = point.y - b.y;
  const rvx = (b.vx - b.angVel * rby) - (a.vx - a.angVel * ray);
  const rvy = (b.vy + b.angVel * rbx) - (a.vy + a.angVel * rax);
  const vn = rvx * c.nx + rvy * c.ny;
  if (vn < 0) {
    const restitution = Math.max(a.restitution, b.restitution);
    const rnA = rax * c.ny - ray * c.nx;
    const rnB = rbx * c.ny - rby * c.nx;
    const massN = invSum + rnA * rnA * a.invInertia + rnB * rnB * b.invInertia;
    const jn = (-(1 + restitution) * vn) / massN;
    const ix = jn * c.nx, iy = jn * c.ny;
    applyImpulse(a, -ix, -iy, point.x, point.y);
    applyImpulse(b, ix, iy, point.x, point.y);
    const impact = -vn;
    if (impact > 260 && events) events.push({ type: 'impact', x: point.x, y: point.y, strength: impact });
    // Friction: tangent impulse, clamped by Coulomb's law.
    const tx = -c.ny, ty = c.nx;
    const vt = rvx * tx + rvy * ty;
    const rtA = rax * ty - ray * tx;
    const rtB = rbx * ty - rby * tx;
    const massT = invSum + rtA * rtA * a.invInertia + rtB * rtB * b.invInertia;
    const mu = Math.sqrt(a.friction * b.friction);
    const jt = Math.max(-mu * Math.abs(jn), Math.min(mu * Math.abs(jn), -vt / massT));
    applyImpulse(a, -jt * tx, -jt * ty, point.x, point.y);
    applyImpulse(b, jt * tx, jt * ty, point.x, point.y);
  }
}

/** Solve one pin joint by pulling its two anchors together. A translate-only
 * pull: the anchor points are re-anchored every pass, and two pins on one
 * connection hold its angle as well, because rotating would move both
 * anchors. (An angular impulse variant was tried and pumped energy into
 * welded towers until they toppled on their own, so joints stay
 * translate-only.) */
function solveJoint(j) {
  const pa = anchorPoint(j.a, j.ax, j.ay);
  const pb = anchorPoint(j.b, j.bx, j.by);
  const dx = pb.x - pa.x, dy = pb.y - pa.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.001) return;
  const invSum = j.a.invMass + j.b.invMass;
  if (invSum === 0) return;
  const nx = dx / dist, ny = dy / dist;
  const correction = dist * 0.3;
  j.a.x += nx * correction * (j.a.invMass / invSum);
  j.a.y += ny * correction * (j.a.invMass / invSum);
  j.b.x -= nx * correction * (j.b.invMass / invSum);
  j.b.y -= ny * correction * (j.b.invMass / invSum);
}

/**
 * Advance the world one fixed step: gravity, integration, broad-phase
 * contacts, joint solving, and contact resolution. Returns impact events.
 */
export function stepWorld(bodies, joints, dt, gravityScale = 1) {
  const events = [];
  for (const b of bodies) {
    if (b.fixed || b.dead) continue;
    const g = GRAVITY * gravityScale * (b.def && b.def.density < 0 ? -0.55 : 1);
    b.vy += g * dt;
    b.vx *= 0.999;
    b.vy *= 0.999;
    b.angVel *= 0.995;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.angle += b.angVel * dt;
  }
  const contacts = [];
  for (let i = 0; i < bodies.length; i += 1) {
    const a = bodies[i];
    if (a.dead) continue;
    for (let k = i + 1; k < bodies.length; k += 1) {
      const b = bodies[k];
      if (b.dead) continue;
      if (a.fixed && b.fixed) continue;
      // Cheap broad phase: bounding circles.
      const ra = a.kind === 'circle' ? a.r : Math.hypot(a.w, a.h) / 2;
      const rb = b.kind === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2;
      const dx = b.x - a.x, dy = b.y - a.y;
      if (dx * dx + dy * dy > (ra + rb) * (ra + rb)) continue;
      const c = collide(a, b);
      if (c) contacts.push(c);
    }
  }
  // One positional pass: a contact's depth is measured once, at collection
  // time, so applying it in every velocity iteration would push the bodies
  // apart eight times over and blow stacked bodies apart.
  for (const c of contacts) correctPosition(c);
  for (let iter = 0; iter < 8; iter += 1) {
    for (const j of joints) solveJoint(j);
    for (const c of contacts) resolveVelocity(c, iter === 0 ? events : null);
  }
  return events;
}
