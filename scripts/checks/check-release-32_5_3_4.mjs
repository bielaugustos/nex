#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const issues = [];
const warnings = [];
const read = (file) => (
  existsSync(join(root, file))
    ? readFileSync(join(root, file), 'utf8')
    : ''
);

const server = read('server/index.mjs');
const vite = read('vite.config.js');

if (!server) issues.push('server/index.mjs não encontrado; execute na raiz do NEXO.');
if (!vite) issues.push('vite.config.js não encontrado.');
if (/server\.listen\([^\n]*'127\.0\.0\.1'/.test(server)) {
  warnings.push('Backend escuta apenas 127.0.0.1; requer proxy no mesmo host (não funciona em container remoto sem adaptação).');
}
if (/admin\/invite/.test(server) && /session\/exchange/.test(server)) {
  issues.push('Autenticação Push ainda depende de convites de desenvolvimento; NÃO publicar até vincular à identidade Supabase no backend.');
}
if (existsSync(join(root, 'server/.env'))) {
  warnings.push('server/.env presente; nunca inclua esse arquivo em ZIP, commits ou imagens.');
}
if (existsSync(join(root, 'server/.nexo-push-data'))) {
  warnings.push('SQLite local presente; exclua dos artefatos e planeje armazenamento durável/backup.');
}
if (vite.includes('127.0.0.1:8787')) {
  warnings.push('Proxy localhost do Vite serve apenas para dev/preview; produção requer rewrite/proxy na hospedagem.');
}
if (!read('server/persistentStore.mjs').includes('node:sqlite')) {
  warnings.push('Verifique dependências Node e compatibilidade da versão em produção.');
}

console.log('NEXO 32.5.3/4 — verificação estática (sem imprimir segredos)');
console.log('BLOQUEIOS:');
issues.forEach((message) => console.log(`- ${message}`));
console.log('ATENÇÕES:');
warnings.forEach((message) => console.log(`- ${message}`));
console.log(`Resultado: ${issues.length} bloqueio(s), ${warnings.length} atenção(ões).`);
process.exitCode = issues.length ? 2 : 0;
