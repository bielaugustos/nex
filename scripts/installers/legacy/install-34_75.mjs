import {
  copyFileSync, existsSync, readFileSync, writeFileSync,
} from 'node:fs';

const target = 'src/lib/accountStorage32_3_3.js';
if (!existsSync(target)) {
  console.error('BLOCK: accountStorage ausente');
  process.exit(2);
}

const input = readFileSync(target, 'utf8');
const marker = '// NEXO_34_75_SCOPED_PRIVATE_KEYS';
if (input.includes(marker)) {
  console.log('34.75 já aplicada');
  process.exit(0);
}

const old = "  if (!key.startsWith('nexo_') && !key.startsWith('nexo:diary-draft:')) return key;";
const replacement = `  ${marker}
  const privatePrefixes = ['nexo_', 'nexo-', 'nexo:diary-draft:', 'focus-', 'plan-', 'diary-', 'job-', 'rules-'];
  if (!privatePrefixes.some((prefix) => key.startsWith(prefix))) return key;`;

if (input.split(old).length !== 2) {
  console.error('BLOCK: estrutura diferente; sem alterações');
  process.exit(2);
}
if (!process.argv.includes('--apply')) {
  console.log('34.75 dry-run OK; verifique possíveis dados legados antes de aplicar');
  process.exit(0);
}

copyFileSync(target, `${target}.bak34_75`);
writeFileSync(target, input.replace(old, replacement));
console.log('34.75 aplicada; compare diff e teste logout/login. Não versionar .bak34_75.');
