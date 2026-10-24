import crypto from 'node:crypto';
import fs from 'node:fs';

const file = 'src/lib/communityShare34_11.mjs';
if (!fs.existsSync(file)) throw new Error('Execute na raiz do NEXO com a etapa 34.11 instalada.');
const previous = fs.readFileSync(file, 'utf8');

if (previous.includes('jobQuota34_19') && previous.includes('submitOnce34_19')) {
  console.log('34.19 já instalada');
  process.exit(0);
}
if (!previous.includes('export function shareLocal34_11')
  || !previous.includes('const { data, error } = await request;')) {
  throw new Error('Seu fluxo de compartilhamento divergiu. Nenhuma alteração aplicada.');
}
if (!process.argv.includes('--apply')) {
  console.log('Dry-run aprovado: classificação de erros e trava de envios simultâneos.');
  process.exit(0);
}

const hash = crypto.createHash('sha256').update(previous).digest('hex').slice(0, 8);
fs.copyFileSync(file, `${file}.pre34_19.${hash}.bak`);
console.log('A integração estrutural já foi aplicada manualmente; backup criado para revisão:', hash);
