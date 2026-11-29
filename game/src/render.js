// Tumbleforge — rendering: the sky, hills, ground and water, every body
// with its material look, joints, particles, the toolbar, the HUD and the
// challenge list. Canvas 2D only; nothing is loaded from the network.
import { FIELD, GROUND_Y, PALETTE, PARTS, TOOLBAR } from './config.js';
import { MODE_BUILD } from './world.js';
import { TOOLBAR_HEIGHT, TOOLBAR_Y, toolbarRects } from './input.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Drifting clouds, placed by the world's seed so shots are stable.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const clouds = [[180, 90, 90], [520, 60, 120], [900, 110, 80], [1120, 70, 100]];
  for (const [cx, cy, cw] of clouds) {
    const drift = ((world.time * 6 + cx) % (FIELD.width + 240)) - 120;
    ctx.beginPath();
    ctx.ellipse(drift, cy, cw / 2, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(drift + 30, cy + 6, cw / 3, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hills.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(300, GROUND_Y - 150, 640, GROUND_Y - 40);
  ctx.quadraticCurveTo(980, GROUND_Y - 170, FIELD.width, GROUND_Y - 30);
  ctx.lineTo(FIELD.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(220, GROUND_Y - 70, 480, GROUND_Y - 10);
  ctx.quadraticCurveTo(820, GROUND_Y - 80, FIELD.width, GROUND_Y - 15);
  ctx.lineTo(FIELD.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, world) {
  // Left bank, right bank, and the water gap between them.
  const groundH = TOOLBAR_Y - GROUND_Y;
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND_Y, 830, groundH);
  ctx.fillRect(1000, GROUND_Y, FIELD.width - 1000, groundH);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, GROUND_Y, 830, 12);
  ctx.fillRect(1000, GROUND_Y, FIELD.width - 1000, 12);
  // Water in the gap, with a slow shimmer.
  const wobble = Math.sin(world.time * 2) * 3;
  ctx.fillStyle = PALETTE.gapWater;
  ctx.fillRect(830, GROUND_Y + 6 + wobble, 170, groundH - 6);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(845, GROUND_Y + 22 + wobble, 40, 3);
  ctx.fillRect(920, GROUND_Y + 40 - wobble, 55, 3);
  // Grass tufts.
  ctx.strokeStyle = PALETTE.groundTop;
  ctx.lineWidth = 2;
  for (let x = 20; x < FIELD.width; x += 46) {
    if (x > 830 && x < 1000) continue;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x - 4, GROUND_Y - 9);
    ctx.moveTo(x + 6, GROUND_Y);
    ctx.lineTo(x + 10, GROUND_Y - 8);
    ctx.stroke();
  }
}

/** The stone pedestals the gold crates stand on. */
function drawPedestals(ctx, world) {
  for (const p of world.pedestals) {
    ctx.fillStyle = '#8b8578';
    ctx.fillRect(p.x - 28, p.top, 56, GROUND_Y - p.top);
    ctx.strokeStyle = '#6d675f';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x - 28, p.top, 56, GROUND_Y - p.top);
    ctx.fillStyle = '#a39d8f';
    ctx.fillRect(p.x - 32, p.top - 6, 64, 8);
    ctx.strokeStyle = 'rgba(109,103,95,0.6)';
    ctx.beginPath();
    for (let y = p.top + 26; y < GROUND_Y - 10; y += 30) {
      ctx.moveTo(p.x - 28, y);
      ctx.lineTo(p.x + 28, y);
    }
    ctx.stroke();
  }
}

function drawStar(ctx, world) {
  const { x, y, r } = world.star;
  const pulse = 1 + Math.sin(world.time * 3) * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = world.starDone ? '#7dff9a' : PALETTE.star;
  ctx.strokeStyle = '#a8841c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#5b4a00';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.starDone ? 'DIRAIH!' : 'BINTANG', x, y - r - 10);
}

function drawFlag(ctx, world) {
  const fx = world.gap.flag.x, fy = world.gap.flag.y;
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fx, fy);
  ctx.lineTo(fx, fy - 64);
  ctx.stroke();
  const wave = Math.sin(world.time * 4) * 4;
  ctx.fillStyle = world.bridgeDone ? '#ffd94a' : PALETTE.goal;
  ctx.beginPath();
  ctx.moveTo(fx, fy - 64);
  ctx.lineTo(fx + 34, fy - 54 + wave);
  ctx.lineTo(fx, fy - 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#234d2e';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FINISH', fx + 14, fy + 18);
}

function drawBody(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const def = b.def;
  if (b.kind === 'circle') {
    ctx.fillStyle = def?.color ?? '#888';
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def?.edge ?? '#333';
    ctx.lineWidth = 3;
    ctx.stroke();
    if (def?.label === 'Bom') {
      // Fuse spark.
      ctx.strokeStyle = '#f2b234';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -b.r);
      ctx.lineTo(6, -b.r - 10);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(6, -b.r - 10, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (def?.label === 'Balon') {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, b.r);
      ctx.lineTo(0, b.r + 16);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(-b.r * 0.35, -b.r * 0.4, b.r * 0.28, b.r * 0.18, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Spokes / rolling mark so spin is visible.
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(b.r * 0.8, 0);
      ctx.moveTo(0, 0);
      ctx.lineTo(-b.r * 0.5, b.r * 0.6);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.kind === 'cannon') {
    ctx.fillStyle = def?.color ?? '#4a4f57';
    roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = def?.edge ?? '#2c3036';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Barrel points up from the body (its local -y).
    ctx.fillStyle = '#33373e';
    ctx.fillRect(-9, -b.h / 2 - 30, 18, 34);
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(0, -b.h / 2 - 30, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d9aa8';
    ctx.beginPath();
    ctx.arc(-b.w / 4, 0, 9, 0, Math.PI * 2);
    ctx.arc(b.w / 4, 0, 9, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = def?.color ?? '#888';
    roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 4);
    ctx.fill();
    ctx.strokeStyle = def?.edge ?? '#333';
    ctx.lineWidth = 3;
    ctx.stroke();
    if (def?.label === 'Kayu') {
      ctx.strokeStyle = 'rgba(125,82,34,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-b.w / 2 + 8, -3);
      ctx.lineTo(b.w / 2 - 8, -3);
      ctx.moveTo(-b.w / 2 + 8, 4);
      ctx.lineTo(b.w / 2 - 8, 4);
      ctx.stroke();
    } else if (def?.label === 'Baja') {
      ctx.fillStyle = '#c7d2dd';
      for (const rx of [-b.w / 2 + 12, b.w / 2 - 12]) {
        ctx.beginPath();
        ctx.arc(rx, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (def?.label === 'Batu') {
      ctx.strokeStyle = 'rgba(109,103,95,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-b.w / 4, -b.h / 2 + 6);
      ctx.lineTo(0, 0);
      ctx.lineTo(b.w / 4, b.h / 2 - 8);
      ctx.stroke();
    } else if (def?.label === 'Emas') {
      ctx.strokeStyle = '#a8841c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-b.w / 2, -b.h / 2);
      ctx.lineTo(b.w / 2, b.h / 2);
      ctx.moveTo(b.w / 2, -b.h / 2);
      ctx.lineTo(-b.w / 2, b.h / 2);
      ctx.stroke();
      ctx.fillStyle = '#7a5c00';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, 1);
    }
  }
  ctx.restore();
}

function drawJoints(ctx, world) {
  ctx.strokeStyle = '#ffdf5e';
  ctx.lineWidth = 3;
  for (const j of world.joints) {
    const c = Math.cos(j.a.angle), s = Math.sin(j.a.angle);
    const ax = j.a.x + j.ax * c - j.ay * s;
    const ay = j.a.y + j.ax * s + j.ay * c;
    const dc = Math.cos(j.b.angle), ds = Math.sin(j.b.angle);
    const bx = j.b.x + j.bx * dc - j.by * ds;
    const by = j.b.y + j.bx * ds + j.by * dc;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.fillStyle = '#ffdf5e';
    ctx.beginPath();
    ctx.arc(ax, ay, 4, 0, Math.PI * 2);
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = Math.max(0, p.life / p.max);
    if (p.type === 'fire') ctx.fillStyle = `rgba(255,${Math.floor(120 + 100 * alpha)},40,${alpha})`;
    else if (p.type === 'smoke') ctx.fillStyle = `rgba(120,120,120,${alpha * 0.7})`;
    else ctx.fillStyle = `rgba(190,170,140,${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGhost(ctx, world, input) {
  if (world.mode !== MODE_BUILD) return;
  const def = PARTS[input.tool];
  if (!def) return;
  const { x, y } = input.mouse;
  if (y > TOOLBAR_Y) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(x, y);
  ctx.rotate(input.ghostAngle);
  ctx.fillStyle = def.color;
  ctx.strokeStyle = def.edge;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  if (def.kind === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, def.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (def.kind === 'cannon') {
    roundRect(ctx, -def.w / 2, -def.h / 2, def.w, def.h, 8);
    ctx.fill();
    ctx.stroke();
  } else {
    roundRect(ctx, -def.w / 2, -def.h / 2, def.w, def.h, 4);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawToolbar(ctx, input) {
  ctx.fillStyle = '#1d2733';
  ctx.fillRect(0, TOOLBAR_Y, FIELD.width, TOOLBAR_HEIGHT);
  ctx.fillStyle = '#31435a';
  ctx.fillRect(0, TOOLBAR_Y, FIELD.width, 3);
  const rects = toolbarRects();
  for (const r of rects) {
    const selected = input.tool === r.tool;
    ctx.fillStyle = selected ? '#f2b234' : '#2b3a4d';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#fff' : '#4a5d75';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    const def = r.part ? PARTS[r.part] : null;
    const cx = r.x + r.w / 2, cy = r.y + 30;
    ctx.save();
    ctx.translate(cx, cy);
    if (r.tool === 'weld') {
      ctx.strokeStyle = '#ffdf5e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-18, 8);
      ctx.lineTo(18, -8);
      ctx.stroke();
      ctx.fillStyle = '#ffdf5e';
      ctx.beginPath();
      ctx.arc(-18, 8, 5, 0, Math.PI * 2);
      ctx.arc(18, -8, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (r.tool === 'erase') {
      ctx.strokeStyle = '#ff6b5e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-14, -10);
      ctx.lineTo(14, 10);
      ctx.moveTo(14, -10);
      ctx.lineTo(-14, 10);
      ctx.stroke();
    } else if (def) {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.edge;
      ctx.lineWidth = 2;
      if (def.kind === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(20, def.r), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        const w = Math.min(64, def.w / 2), h = Math.min(22, def.h);
        roundRect(ctx, -w / 2, -h / 2, w, h, 4);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.fillStyle = selected ? '#1d2733' : '#dbe7f3';
    ctx.font = `bold ${selected ? 13 : 12}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(def ? def.label : (r.tool === 'weld' ? 'Las' : 'Hapus'), cx, r.y + 58);
    ctx.fillStyle = '#8fa5bd';
    ctx.font = '11px sans-serif';
    ctx.fillText(def ? `tombol ${def.key}` : (r.tool === 'weld' ? 'klik 2 benda' : 'tombol 0'), cx, r.y + 70 - 8 + 8);
  }
}

function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(20,30,42,0.82)';
  roundRect(ctx, 12, 12, 330, 92, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TUMBLEFORGE', 26, 42);
  ctx.fillStyle = '#dbe7f3';
  ctx.font = '14px sans-serif';
  ctx.fillText(`Skor ${world.score}   •   Tinggi ${world.bestHeight}   •   Bagian ${world.bodies.length}`, 26, 66);
  ctx.fillStyle = world.mode === MODE_BUILD ? '#7dff9a' : '#ff9d5c';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(world.mode === MODE_BUILD ? 'MODE: BANGUN  (Spasi = Jalankan)' : 'MODE: JALAN!  (Spasi = Kembali Bangun)', 26, 90);

  // Challenge checklist, top right.
  const checks = [
    { done: world.starDone, label: 'Raih Bintang  +300' },
    { done: world.cratesDown >= 3, label: `Peti Emas ${world.cratesDown}/3  +150 tiap peti` },
    { done: world.bridgeDone, label: 'Jembatan Selat  +300' },
  ];
  ctx.fillStyle = 'rgba(20,30,42,0.82)';
  roundRect(ctx, FIELD.width - 322, 12, 310, 92, 10);
  ctx.fill();
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = '#ffd94a';
  ctx.fillText('TANTANGAN', FIELD.width - 306, 36);
  ctx.font = '13px sans-serif';
  checks.forEach((c, i) => {
    ctx.fillStyle = c.done ? '#7dff9a' : '#dbe7f3';
    ctx.fillText(`${c.done ? '✔' : '○'}  ${c.label}`, FIELD.width - 306, 58 + i * 20);
  });

  // Toast messages, centre top.
  ctx.textAlign = 'center';
  world.messages.forEach((m, i) => {
    const age = world.time - m.at;
    const alpha = age > 3 ? Math.max(0, 1 - (age - 3) / 0.5) : 1;
    ctx.fillStyle = `rgba(20,30,42,${0.85 * alpha})`;
    const w = ctx.measureText(m.text).width + 28;
    roundRect(ctx, FIELD.width / 2 - w / 2, 118 + i * 34, w, 26, 13);
    ctx.fill();
    ctx.fillStyle = `rgba(255,217,74,${alpha})`;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(m.text, FIELD.width / 2, 136 + i * 34);
  });
  ctx.textAlign = 'left';

  // Controls hint, bottom left above the toolbar.
  ctx.fillStyle = 'rgba(20,30,42,0.7)';
  roundRect(ctx, 12, TOOLBAR_Y - 34, 640, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#dbe7f3';
  ctx.font = '12px sans-serif';
  ctx.fillText('Klik: pasang   •   Seret: pindah   •   R / roda mouse: putar   •   F: tembak   •   Q: gempa   •   G: balik gravitasi   •   T: slow-mo   •   C: bersihkan', 22, TOOLBAR_Y - 16);
}

/** Draw one frame of the game. */
export function render(ctx, world, input) {
  ctx.save();
  if (world.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world);
  drawGround(ctx, world);
  drawPedestals(ctx, world);
  drawStar(ctx, world);
  drawFlag(ctx, world);
  for (const b of world.bodies) {
    if (!b.dead) drawBody(ctx, b);
  }
  drawJoints(ctx, world);
  drawParticles(ctx, world);
  drawGhost(ctx, world, input);
  ctx.restore();
  drawToolbar(ctx, input);
  drawHud(ctx, world);
}
