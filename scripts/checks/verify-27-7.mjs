import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();

const walk = (directory) => readdirSync(directory, { withFileTypes: true }).flatMap((item) => {
  const path = join(directory, item.name);
  return item.isDirectory() ? walk(path) : [path];
});

const source = walk(join(root, 'src')).filter((path) => /\.(js|jsx)$/.test(path));
const missingImports = [];

for (const file of source) {
  const content = readFileSync(file, 'utf8');
  for (const match of content.matchAll(/(?:import|export)\s+(?:[^'";]*?\s+from\s+)?['"](\.[^'"]+)['"]/g)) {
    const specifier = match[1];
    // Vite raw imports resolve to the underlying source file.
    const base = join(file, '..', specifier.replace(/\?raw$/, ''));
    const candidates = [
      base,
      `${base}.js`,
      `${base}.jsx`,
      join(base, 'index.js'),
      join(base, 'index.jsx'),
    ];

    if (!candidates.some((candidate) => existsSync(candidate))) {
      missingImports.push(`${relative(root, file)}: ${specifier}`);
    }
  }
}

for (const file of source.filter((path) => path.endsWith('.js'))) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
}

if (missingImports.length) {
  console.error(`Imports relativos ausentes:\n${missingImports.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`OK: ${source.length} módulos examinados, imports relativos encontrados e JS sintaticamente válido.`);
}

console.log('Nota: checagem estática não substitui Vitest, build nem testes no navegador.');
