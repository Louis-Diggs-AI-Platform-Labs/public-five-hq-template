#!/usr/bin/env node
// Builds a clean, shareable copy of this project with NO personal or business data.
//   npm run make-template                 → ../five-hq-template
//   npm run make-template -- ../some/dir  → custom folder
//
// What it leaves out: vault/ (your data), .env files (your keys), .git history,
// node_modules, build output, and the blocklist itself.
// Safety check: it scans every copied file for the words in .template-blocklist
// (one per line — your name, company, family names, emails…) and for anything
// that looks like an API key. If it finds one, it stops and tells you where.
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'fs';
import path from 'path';
import { ROOT } from './_shared.mjs';

// Args: [output folder] [--repo owner/name]  (--repo adds a one-click "Deploy to Vercel" button)
const args = process.argv.slice(2);
const repoIdx = args.indexOf('--repo');
const repo = repoIdx >= 0 ? args.splice(repoIdx, 2)[1] : '';
const out = path.resolve(ROOT, args[0] || '../five-hq-template');
if (out === ROOT || out.startsWith(ROOT + path.sep)) {
  console.error('Pick an output folder outside this project.');
  process.exit(1);
}

const SKIP = new Set(['vault', 'node_modules', '.next', '.git', '.vercel', 'out', '.template-blocklist']);
const skip = (name) => SKIP.has(name) || /^\.env(\..*)?$/.test(name) && name !== '.env.example' || name.endsWith('.tsbuildinfo') || name === 'next-env.d.ts';

// Rebuild from scratch, but keep the template's own .git so you can commit updates.
if (existsSync(out)) for (const e of readdirSync(out)) if (e !== '.git') rmSync(path.join(out, e), { recursive: true, force: true });
cpSync(ROOT, out, {
  recursive: true,
  filter: (src) => {
    const rel = path.relative(ROOT, src);
    if (!rel) return true;
    return !rel.split(path.sep).some(skip);
  },
});

// ── Safety scan ──────────────────────────────────────────
const blockFile = path.join(ROOT, '.template-blocklist');
const words = existsSync(blockFile)
  ? readFileSync(blockFile, 'utf8').split('\n').map((w) => w.trim()).filter((w) => w && !w.startsWith('#'))
  : [];
const secretPatterns = [/sk-ant-[A-Za-z0-9_-]{10,}/, /eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{20,}/, /ghp_[A-Za-z0-9]{20,}/, /sk_live_[A-Za-z0-9]{10,}/];

const hits = [];
function scan(dir) {
  for (const e of readdirSync(dir)) {
    const p = path.join(dir, e);
    if (e === '.git') continue;
    if (statSync(p).isDirectory()) {
      scan(p);
      continue;
    }
    if (!/\.(md|mdx|ts|tsx|js|mjs|json|sql|css|txt|example|svg|html|ya?ml)$/i.test(e) && !e.startsWith('.')) continue;
    const text = readFileSync(p, 'utf8');
    const lower = text.toLowerCase();
    for (const w of words) if (lower.includes(w.toLowerCase())) hits.push(`${path.relative(out, p)} contains "${w}"`);
    for (const re of secretPatterns) if (re.test(text)) hits.push(`${path.relative(out, p)} looks like it contains an API key`);
  }
}
scan(out);

if (hits.length) {
  for (const e of readdirSync(out)) if (e !== '.git') rmSync(path.join(out, e), { recursive: true, force: true });
  console.error('✗ Template NOT created — personal or secret content found:\n  ' + hits.join('\n  '));
  console.error('Remove those from the project files (keep personal things in vault/ or .env.local) and run again.');
  process.exit(1);
}

// After the privacy scan passes, add the deploy button for the public repo.
if (repo) {
  const readme = path.join(out, 'README.md');
  const url = `https://github.com/${repo}`;
  // One click: copies the repo, creates a free Supabase database (Vercel Marketplace integration)
  // and asks only for the Claude API key.
  const stores = [{ type: 'integration', integrationSlug: 'supabase', productSlug: 'supabase', protocol: 'storage' }];
  const deploy =
    'https://vercel.com/new/clone?repository-url=' + encodeURIComponent(url) +
    '&project-name=five-hq&repository-name=five-hq' +
    '&env=' + encodeURIComponent('ANTHROPIC_API_KEY,SETUP_CODE') +
    '&envDescription=' + encodeURIComponent('ANTHROPIC_API_KEY: your Claude key from console.anthropic.com (pay per use). SETUP_CODE: make up any private code; you will type it once when creating your login so nobody else can claim your site.') +
    '&envLink=' + encodeURIComponent(`${url}/blob/main/docs/14-costs.md`) +
    '&stores=' + encodeURIComponent(JSON.stringify(stores));
  const button = `[![Deploy with Vercel](https://vercel.com/button)](${deploy})`;
  writeFileSync(readme, readFileSync(readme, 'utf8').replace('<!-- DEPLOY_BUTTON -->', button));
}

console.log(`✓ Clean template created at ${out}
  Scanned for ${words.length} blocklisted word(s) and API-key patterns: none found.

${existsSync(path.join(out, '.git')) ? `Update it:
  cd ${out}
  git add -A && git commit -m "Update template" && git push` : `Publish it:
  cd ${out}
  git init && git add . && git commit -m "F.I.V.E. HQ template"
  gh repo create <your-org>/five-hq-template --public --source . --push`}`);
if (!words.length) console.log('\nTip: create .template-blocklist (one word per line: your name, company, family names) for a stronger check.');
