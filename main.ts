// Twin Tanks — Midnight Aquarium: hand-in program for the make.fun spot-the-difference bounty.
// Node 22, standard library only. Copies game/ and screenshots/ beside this file into /output
// (MAKEFUN_OUTPUT_DIR stands in outside the grader) and writes dossier.json with the kit's
// vendored buildDossier, unchanged. Both runs must write identical bytes: no clocks, no random.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// Caps mirror the kit's gate: 4 screenshots of at most 256 KiB, 993 game entries, 48 MiB of game
// files, 1000-byte paths, and the 160 KiB source-text budget inside dossier.json.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log('Twin Tanks hand-in ready: game/, screenshots/ and dossier.json in ' + outDir);
} catch (err) {
  console.error('main.ts: dossier refused: ' + (err instanceof Error ? err.message : String(err)));
  process.exitCode = 1;
}
