// BLEND hand-in: assemble the entry's output directory.
//
// What this script does, in order:
//   1. finds the repository root from its own file location (the grader
//      runs it from /, so the working directory is useless here),
//   2. makes sure the output directory exists (never removing it),
//   3. copies game/ and screenshots/ into it, file for file,
//   4. asks the dossier library to describe the result and writes that
//      description as dossier.json.
//
// It reads nothing from the network and writes nothing outside the output
// directory, so running it twice on the same repository gives the same
// bytes twice.

import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

// Where the repository lives: the directory holding this file.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// Where the finished entry goes. The grader sets MAKEFUN_OUTPUT_DIR;
// running it by hand falls back to /output.
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The dossier caps are the gate's own numbers for this bounty: the text
// holds at most 163,840 UTF-8 bytes, at most 4 screenshots of at most
// 256 KiB each, game/ at most 993 entries and 48 MiB in all.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

/** Copy one tree onto another, directory by directory, file by file. */
function mirrorTree(fromDir: string, toDir: string): void {
  mkdirSync(toDir, { recursive: true });
  for (const entry of readdirSync(fromDir, { withFileTypes: true })) {
    const from = join(fromDir, entry.name);
    const to = join(toDir, entry.name);
    if (entry.isDirectory()) {
      mirrorTree(from, to);
    } else {
      copyFileSync(from, to);
    }
  }
}

// The output directory is handed to us empty and writable; create it if it
// is missing, but never remove it — as the grader's user that would fail.
mkdirSync(outDir, { recursive: true });

// The playable game and its screenshots, exactly as they sit in the repo.
mirrorTree(join(repoRoot, 'game'), join(outDir, 'game'));
mirrorTree(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));

// The dossier, byte for byte what the library writes from those two trees.
const dossier = buildDossier(outDir, dossierCaps);
writeFileSync(join(outDir, 'dossier.json'), dossier);
