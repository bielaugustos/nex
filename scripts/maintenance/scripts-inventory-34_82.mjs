import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const directory = path.join(root, 'scripts');
if (!fs.existsSync(path.join(root, 'package.json')) || !fs.existsSync(directory)) {
  throw new Error('Execute na raiz do NEXO.');
}

const scripts = fs.readdirSync(directory)
  .filter((name) => /\.(?:mjs|js|cjs)$/.test(name))
  .sort();
const ignoredDirectories = new Set([
  'node_modules', '.git', 'dist', 'build', 'coverage', '.next', '.vercel', 'archive', '.archive',
]);
const references = new Map(scripts.map((name) => [name, []]));
const visited = [];

function walk(current, depth = 0) {
  if (depth > 9) return;
  for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
    if (ignoredDirectories.has(entry.name)) continue;
    const file = path.join(current, entry.name);
    if (entry.isDirectory()) walk(file, depth + 1);
    else if (
      /\.(?:json|js|jsx|ts|tsx|mjs|cjs|md|yml|yaml|sh)$/.test(entry.name)
      && fs.statSync(file).size < 600000
    ) {
      visited.push(file);
    }
  }
}

walk(root);
for (const file of visited) {
  const relativeFile = path.relative(root, file);
  const content = fs.readFileSync(file, 'utf8');
  for (const name of scripts) {
    if (relativeFile === `scripts/${name}`) continue;
    if (content.includes(name)) references.get(name).push(relativeFile);
  }
}

let tracked = new Set();
try {
  tracked = new Set(
    execFileSync('git', ['ls-files', '--', 'scripts'], {
      cwd: root,
      encoding: 'utf8',
    }).split('\n').filter(Boolean),
  );
} catch {
  // The inventory remains useful outside a Git checkout.
}

const items = scripts.map((name) => {
  const found = references.get(name);
  const category = /^install[-_]/.test(name)
    ? 'historical-installer'
    : /test|verify|audit|check|probe|gate|release|rc-|homolog|regression|security/i.test(name)
      ? 'validation-or-release'
      : 'other';
  return {
    path: `scripts/${name}`,
    category,
    tracked: tracked.has(`scripts/${name}`),
    references: found,
    proposal: found.length
      ? 'KEEP_REFERENCED'
      : category === 'historical-installer'
        ? 'REVIEW_ARCHIVE_ONLY'
        : 'REVIEW_KEEP',
  };
});

const result = {
  generatedAt: new Date().toISOString(),
  total: items.length,
  referenced: items.filter((item) => item.references.length).length,
  reviewArchiveCandidates: items.filter((item) => item.proposal === 'REVIEW_ARCHIVE_ONLY').length,
  notice: 'References are heuristic; no files were changed. Git history and external CI may depend on scripts.',
  items,
};
const output = path.join(root, 'scripts-inventory-34_82.local.json');
fs.writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`, { mode: 0o600 });
console.log(`Inventário: ${items.length} scripts; ${result.referenced} referenciados; ${result.reviewArchiveCandidates} instaladores para revisão.`);
console.log(`Relatório: ${output}`);
