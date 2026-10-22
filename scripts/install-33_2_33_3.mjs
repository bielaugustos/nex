import fs from 'node:fs';
import path from 'node:path';

const apply = process.argv.includes('--apply');
const root = process.cwd();
const files = [
  'server/supabasePushGate33_2.mjs',
  'src/lib/pushBearer33_2.js',
  'tests/supabasePushGate33_2.test.mjs',
];

const missing = files.filter((file) => !fs.existsSync(path.join(root, file)));
for (const file of files) {
  console.log(`${missing.includes(file) ? 'MISSING' : 'OK'} ${file}`);
}
if (missing.length) {
  console.error(`Faltam ${missing.length} arquivo(s) da integração 33.2/33.3.`);
  process.exitCode = 1;
} else {
  console.log(apply
    ? 'Arquivos da integração já estão presentes; nenhuma alteração adicional foi necessária.'
    : 'Dry-run aprovado. Os arquivos de suporte já estão integrados.');
}
