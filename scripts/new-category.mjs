#!/usr/bin/env node
// npm run new-category -- personal/car "Car" "Payments, maintenance and insurance"
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import { MODES, formatContext, slugify, vaultDir } from './_shared.mjs';

const [target, title, summary = ''] = process.argv.slice(2);
const [mode, name] = (target || '').split('/');
if (!MODES.includes(mode) || !name) {
  console.error('Usage: npm run new-category -- <personal|business>/<name> "Title" "One-line summary"');
  process.exit(1);
}
const slug = slugify(name);
const dir = path.join(vaultDir(), mode, slug);
if (existsSync(dir)) {
  console.log(`Already exists: ${mode}/${slug}`);
  process.exit(0);
}
mkdirSync(dir, { recursive: true });
writeFileSync(path.join(dir, 'CONTEXT.md'), formatContext(title || name, summary, ''));
writeFileSync(path.join(dir, 'tasks.md'), '# Tasks\n\n');
writeFileSync(path.join(dir, 'notes.md'), '# Notes\n\n');
console.log(`✓ Created ${mode}/${slug}`);
