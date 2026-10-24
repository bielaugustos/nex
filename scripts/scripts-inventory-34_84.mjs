import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const scriptsDirectory = path.join(root, 'scripts');
if (!fs.existsSync(path.join(root, 'package.json')) || !fs.existsSync(scriptsDirectory)) {
  throw new Error('Execute na raiz do NEXO.');
}

const names = fs.readdirSync(scriptsDirectory)
  .filter((name) => /\.(mjs|js|cjs)$/.test(name))
  .sort();
const ignored = new Set([
  'node_modules', '.git', 'dist', 'coverage', 'build', '.next', '.vercel', 'archive', '.archive',
]);
const runtimeExtensions = /\.(mjs|cjs|js|jsx|ts|tsx|json|sh|yml|yaml)$/;
const documentationExtensions = /\.(md|mdx|txt)$/;
const references = new Map(names.map((name) => [name, { runtime: [], documentation: [] }]));

function walk(directory, depth = 0) {
  if (depth > 8) return;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      walk(file, depth + 1);
    } else if (
      (runtimeExtensions.test(entry.name) || documentationExtensions.test(entry.name))
      && fs.statSync(file).size < 450000
    ) {
      const relative = path.relative(root, file).replaceAll('\\', '/');
      if (/^scripts\/(?:scripts-inventory-|archive-scripts-|archive-reviewed-|archive-safe-)/.test(relative)) {
        continue;
      }
      const content = fs.readFileSync(file, 'utf8');
      for (const name of names) {
        if (relative === `scripts/${name}` || !content.includes(name)) continue;
        references.get(name)[documentationExtensions.test(entry.name) ? 'documentation' : 'runtime'].push(relative);
      }
    }
  }
}

walk(root);

let tracked = new Set();
try {
  tracked = new Set(
    execFileSync('git', ['ls-files', '--', 'scripts'], { encoding: 'utf8' })
      .split('\n')
      .filter(Boolean),
  );
} catch {
  // The inventory remains useful outside a Git checkout.
}

const items = names.map((name) => {
  const found = references.get(name);
  const historical = /^install[-_]/.test(name);
  const hasRuntimeReferences = found.runtime.length > 0;
  return {
    path: `scripts/${name}`,
    category: historical ? 'historical-installer' : 'operational-or-other',
    tracked: tracked.has(`scripts/${name}`),
    runtimeReferences: found.runtime,
    documentationReferences: found.documentation,
    proposal: historical && !hasRuntimeReferences ? 'REVIEW_ARCHIVE' : 'KEEP',
  };
});

const result = {
  schema: 2,
  generatedAt: new Date().toISOString(),
  total: items.length,
  runtimeReferenced: items.filter((item) => item.runtimeReferences.length).length,
  documentationOnly: items.filter(
    (item) => !item.runtimeReferences.length && item.documentationReferences.length,
  ).length,
  archiveCandidates: items.filter((item) => item.proposal === 'REVIEW_ARCHIVE').length,
  items,
};
const output = path.join(root, 'scripts-inventory-34_84.local.json');
fs.writeFileSync(output, `${JSON.stringify(result, null, 2)}\n`, { mode: 0o600 });
console.log(
  `Scripts: ${result.total}; referências de execução: ${result.runtimeReferenced}; `
  + `apenas documentação: ${result.documentationOnly}; candidatos para revisão: ${result.archiveCandidates}`,
);
console.log(`Relatório: ${output}`);
