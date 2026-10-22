import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const target = resolve('src/pages/Jobs.jsx');
const apply = process.argv.includes('--apply');
const old = `  const remove = async (job) => {
    if (!isManualJob(job)) return;
    setJobs((current) => current.filter((item) => item.id !== job.id));
    try {`;
const replacement = `  const remove = async (job) => {
    if (!isManualJob(job)) return;
    // 34.45: removeLocal exclui a cópia local somente após confirmação e retirada remota.
    try {`;
const source = readFileSync(target, 'utf8');
const count = source.split(old).length - 1;
if (count !== 1) {
  if (source.includes(replacement)) {
    console.log('34.45 já aplicada; sem modificações.');
    process.exit(0);
  }
  console.error('BLOQUEADO: estrutura inesperada de Jobs.jsx. Nada foi alterado.');
  process.exit(2);
}
if (!source.includes('removeLocal: async (value) => {') || !source.includes('deleteOwnedJob34_31({')) {
  console.error('BLOQUEADO: pontos de segurança ausentes.');
  process.exit(2);
}
if (!apply) {
  console.log('Dry-run OK; execute --apply para corrigir a remoção prematura.');
  process.exit(0);
}
copyFileSync(target, `${target}.bak34_45`);
writeFileSync(target, source.replace(old, replacement));
console.log('34.45 aplicada; backup criado (não comitar .bak34_45).');
