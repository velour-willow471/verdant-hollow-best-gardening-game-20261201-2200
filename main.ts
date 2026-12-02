// Verdant Hollow — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ to /output and writes
// /output/dossier.json with buildDossier from the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Before it writes the dossier it runs its own checks over the tree, so a
// local run fails loudly instead of handing the grader a broken entry.

import { cpSync, existsSync, mkdirSync, readdirSync, lstatSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Walk a directory tree and count entries, bytes and over-long paths.
function walkTree(root) {
  const found = { entries: 0, bytes: 0, longPaths: [] };
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop();
    const dir = rel === '' ? root : join(root, rel);
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
      found.entries += 1;
      if (Buffer.byteLength(relPath) > caps.game_path_max_bytes) found.longPaths.push(relPath);
      const st = lstatSync(join(root, relPath));
      if (st.isDirectory()) stack.push(relPath);
      else if (st.isFile()) found.bytes += st.size;
      else throw new Error(`game/${relPath} is not a plain file or directory`);
    }
  }
  return found;
}

function checkEntry() {
  const problems = [];
  const gameDir = join(here, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  const tree = walkTree(gameDir);
  if (tree.entries > caps.game_max_files) problems.push(`game/ has ${tree.entries} entries (max ${caps.game_max_files})`);
  if (tree.bytes > caps.game_max_bytes) problems.push(`game/ is ${tree.bytes} bytes (max ${caps.game_max_bytes})`);
  for (const p of tree.longPaths.slice(0, 3)) problems.push(`game/${p} is over ${caps.game_path_max_bytes} bytes long`);
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > caps.screenshots.max) {
      problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    }
    for (const name of shots) {
      const st = lstatSync(join(shotsDir, name));
      if (!st.isFile()) problems.push(`screenshots/${name} is not a file`);
      else if (st.size > caps.screenshots.max_bytes) problems.push(`screenshots/${name} is ${st.size} bytes (max ${caps.screenshots.max_bytes})`);
      else if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name} has a bad name`);
    }
  }
  return problems;
}

const problems = checkEntry();
if (problems.length > 0) {
  for (const p of problems) console.error(`main.ts: ${p}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: buildDossier refused the entry: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
console.log(`main.ts: wrote ${out}/dossier.json`);
