import { readFileSync } from 'node:fs';
import { analyzeDeleteFlow34_46 } from './deleteFlow34_46.mjs';

const source = readFileSync('src/pages/Jobs.jsx', 'utf8');
const result = analyzeDeleteFlow34_46(source);
console.log('NEXO 34.46 — fluxo de exclusão:', result);
if (!result.valid) process.exitCode = 2;
console.log('A verificação é estática; falta testar a exclusão real no Supabase.');
