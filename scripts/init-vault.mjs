#!/usr/bin/env node
// Creates your private vault/ folder.
//   npm run vault:init            → copy the demo data from vault.example/ (to explore)
//   npm run vault:init -- --blank → same categories, but empty (to start for real)
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { MODES, ROOT, formatContext, parseContext, vaultDir } from './_shared.mjs';

const dest = vaultDir();
const example = path.join(ROOT, 'vault.example');
const blank = process.argv.includes('--blank');

if (existsSync(dest)) {
  console.log(`vault/ already exists at ${dest} — nothing to do.`);
  process.exit(0);
}

if (!blank) {
  cpSync(example, dest, { recursive: true });
  console.log('✓ Created vault/ from the demo data. Edit or replace anything in it — it is git-ignored.');
  process.exit(0);
}

mkdirSync(dest, { recursive: true });
writeFileSync(path.join(dest, 'inbox.md'), '# Inbox\n\n');
for (const mode of MODES) {
  const src = path.join(example, mode);
  mkdirSync(path.join(dest, mode), { recursive: true });
  writeFileSync(
    path.join(dest, mode, 'CONTEXT.md'),
    `# ${mode === 'personal' ? 'Personal' : 'Business'}\n\n> Who and what this mode covers.\n\n## Standing rules\n\n- \n`,
  );
  for (const slug of readdirSync(src, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)) {
    const { title, summary } = parseContext(readFileSync(path.join(src, slug, 'CONTEXT.md'), 'utf8'), slug);
    const d = path.join(dest, mode, slug);
    mkdirSync(d, { recursive: true });
    writeFileSync(path.join(d, 'CONTEXT.md'), formatContext(title, summary, ''));
    writeFileSync(path.join(d, 'tasks.md'), '# Tasks\n\n');
    writeFileSync(path.join(d, 'notes.md'), '# Notes\n\n');
  }
}
console.log('✓ Created an empty vault/ with the starter categories.');
