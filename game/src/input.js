// Tumbleforge — input: mouse placement, dragging and rotation in build
// mode, weld and erase tools, toolbar clicks, and the keyboard shortcuts.
// It only translates gestures into world actions; it holds no game rules.
import { FIELD, PARTS, TOOLBAR } from './config.js';
import { MODE_BUILD, MODE_PLAY, explode, fireCannons, quake, removeBody, spawnPart, weldAt } from './world.js';

export const TOOLBAR_HEIGHT = 92;
export const TOOLBAR_Y = FIELD.height - TOOLBAR_HEIGHT;

/** The input state: selected tool, ghost angle, the body being dragged. */
export function createInput() {
  return {
    tool: 'beamWood',
    ghostAngle: 0,
    mouse: { x: 0, y: 0, down: false },
    dragBody: null,
    dragOffset: { x: 0, y: 0 },
    weldFirst: null,
    keys: {},
  };
}

/** Toolbar button rectangles, laid out left to right under the field. */
export function toolbarRects() {
  const rects = [];
  const w = 104, gap = 8;
  const total = TOOLBAR.length * (w + gap) - gap;
  let x = (FIELD.width - total) / 2;
  for (const entry of TOOLBAR) {
    rects.push({ ...entry, x, y: TOOLBAR_Y + 10, w, h: 72 });
    x += w + gap;
  }
  return rects;
}

/** Which toolbar entry, if any, sits under a point. */
export function toolbarAt(x, y) {
  for (const r of toolbarRects()) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}

/** The topmost dynamic body under a point (smallest distance wins). */
export function bodyAt(world, x, y) {
  let best = null, bestD = Infinity;
  for (const b of world.bodies) {
    if (b.dead) continue;
    const reach = b.kind === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < reach + 6 && d < bestD) { best = b; bestD = d; }
  }
  return best;
}

/** Place the selected part at the mouse, or act with the chosen tool. */
export function pointerDown(world, input, x, y) {
  input.mouse.x = x; input.mouse.y = y; input.mouse.down = true;
  const tool = toolbarAt(x, y);
  if (tool) {
    input.tool = tool.tool;
    input.weldFirst = null;
    return;
  }
  if (world.mode !== MODE_BUILD) {
    // In play mode a click detonates a bomb or fires the cannons.
    const hit = bodyAt(world, x, y);
    if (hit && hit.def?.label === 'Bom') { explode(world, hit); return; }
    fireCannons(world);
    return;
  }
  if (input.tool === 'erase') {
    const hit = bodyAt(world, x, y);
    if (hit && !hit.isBridgeBall) removeBody(world, hit);
    return;
  }
  if (input.tool === 'weld') {
    const hit = bodyAt(world, x, y);
    if (!hit) return;
    if (!input.weldFirst) { input.weldFirst = hit; return; }
    weldAt(world, input.weldFirst, hit, x, y);
    input.weldFirst = null;
    return;
  }
  const part = PARTS[input.tool];
  if (part) {
    const body = spawnPart(world, input.tool, x, y, input.ghostAngle);
    if (body) input.dragBody = body;
    return;
  }
  const hit = bodyAt(world, x, y);
  if (hit) {
    input.dragBody = hit;
    input.dragOffset = { x: hit.x - x, y: hit.y - y };
  }
}

export function pointerMove(world, input, x, y) {
  input.mouse.x = x; input.mouse.y = y;
  if (!input.mouse.down || world.mode !== MODE_BUILD) return;
  if (input.dragBody && !input.dragBody.dead) {
    input.dragBody.x = x + input.dragOffset.x;
    input.dragBody.y = y + input.dragOffset.y;
    input.dragBody.vx = 0; input.dragBody.vy = 0; input.dragBody.angVel = 0;
  }
}

export function pointerUp(input) {
  input.mouse.down = false;
  input.dragBody = null;
}

export function wheelRotate(input, deltaY) {
  input.ghostAngle += (deltaY > 0 ? 1 : -1) * Math.PI / 12;
}

/** Keyboard shortcuts. `onToggleMode` flips build/play for Space/Enter. */
export function keyDown(world, input, code, onToggleMode) {
  if (code.startsWith('Digit')) {
    const digit = code.slice(5);
    for (const entry of TOOLBAR) {
      const def = entry.part ? PARTS[entry.part] : null;
      if (def && def.key === digit) { input.tool = entry.tool; input.weldFirst = null; }
    }
    if (digit === '0') { input.tool = 'erase'; input.weldFirst = null; }
  }
  if (code === 'KeyR') input.ghostAngle += Math.PI / 12;
  if (code === 'KeyF') fireCannons(world);
  if (code === 'KeyQ') quake(world);
  if (code === 'KeyG') world.gravityScale = world.gravityScale === 1 ? -1 : 1;
  if (code === 'KeyT') world.slowMo = !world.slowMo;
  if (code === 'Space' || code === 'Enter') {
    world.mode = world.mode === MODE_BUILD ? MODE_PLAY : MODE_BUILD;
    if (onToggleMode) onToggleMode(world.mode);
  }
  if (code === 'Escape') { input.tool = 'beamWood'; input.weldFirst = null; }
  if (code === 'KeyC') {
    // Clear every player-built part, keep the arena and the bridge ball.
    for (const b of [...world.bodies]) {
      if (!b.isBridgeBall) removeBody(world, b);
    }
    world.joints = [];
  }
}
