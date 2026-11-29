// Tumbleforge — a best-physics-sandbox-game-20261129-0300 entry (Node 22,
// standard library only). The game is this directory's game/ folder: plain
// static files a desktop browser loads offline (game/index.html and its ES
// modules, no library and no network request). This program hands it in: it
// copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: the dossier text is capped at 160 KiB,
// at most 4 screenshots of 256 KiB each, game/ at most 993 entries and
// 48 MiB, and no path under game/ over 1000 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every screenshot the entry hands in, in name order, with its size. */
function listShots(dir) {
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.') && lstatSync(join(dir, name)).isFile())
    .sort()
    .map((name) => ({ name, bytes: lstatSync(join(dir, name)).size }));
}

// Fail loudly before the dossier is written when a screenshot breaks the
// scorer's rules, so a bad image is caught here instead of at grading time.
const shots = listShots(join(here, 'screenshots'));
if (shots.length < 3 || shots.length > 4) {
  console.error(`main.ts: screenshots/ holds ${shots.length} images (need 3 or 4)`);
  process.exitCode = 1;
} else {
  for (const shot of shots) {
    if (shot.bytes > 262144) {
      console.error(`main.ts: screenshots/${shot.name} is ${shot.bytes} bytes (max 262144)`);
      process.exitCode = 1;
    }
  }
}

if (process.exitCode !== 1) {
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
    console.log(`main.ts: wrote ${join(out, 'dossier.json')} (${shots.length} screenshots)`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}
