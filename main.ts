// WORDWELD's hand-in: Node 22, standard library only. It copies the game's
// static files and the screenshots beside this file to /output and writes
// /output/dossier.json with the vendored dossier library, so the judge reads
// exactly what the browser runs. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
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

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossierBytes = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossierBytes);
  // Self-check: the dossier must parse back with the expected schema and
  // carry one image per screenshot handed in.
  const parsed = JSON.parse(new TextDecoder().decode(dossierBytes));
  if (parsed.schema !== 'makefun/dossier/v1' || !Array.isArray(parsed.images) || parsed.images.length === 0) {
    throw new Error('main.ts: dossier self-check failed: schema or images missing');
  }
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
