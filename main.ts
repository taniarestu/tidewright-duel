// Tidewright Duel — hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (plain HTML, CSS and ES
// modules, fully offline: no network request, no library, no build step).
// This program copies game/ and screenshots/ beside this file into the
// output directory and writes dossier.json there with the vendored
// make.fun library, which is the summary the judge reads.
//
// Local check (never deletes the output directory, only creates it):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The duel: read the rival's public forecast, counter it for +2, trigger
// Tide Sync with two cards of one suit, and turn the lane margin across
// Harbour, Market and Lighthouse into damage. Screenshots in screenshots/
// are the deterministic ?shot= scenes (cover, title, win, loss).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Create the output directory if needed. It is a mount point in the
// grader, so it is never removed; copying over it is enough.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('tidewright-duel: game, screenshots and dossier.json written to ' + out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('tidewright-duel: dossier refused: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
