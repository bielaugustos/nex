import fs from 'node:fs';
import path from 'node:path';
import {
  inspectEvidence34_34,
  templateEvidence34_34,
} from '../src/lib/communityReleaseGate34_34.mjs';

const file = path.resolve('docs/COMMUNITY_RC1_EVIDENCE_34_34.json');

if (process.argv.includes('--init')) {
  if (fs.existsSync(file)) {
    console.log('Registro já existe; não sobrescrito.');
    process.exit(0);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(templateEvidence34_34(), null, 2)}\n`, { flag: 'wx' });
  console.log(`Criado ${file}`);
  process.exit(0);
}

if (!fs.existsSync(file)) {
  console.error('BLOCK: arquivo de evidências ausente. Execute --init.');
  process.exit(2);
}

let data;
try {
  data = JSON.parse(fs.readFileSync(file, 'utf8'));
} catch {
  console.error('BLOCK: JSON de evidências inválido.');
  process.exit(2);
}

const result = inspectEvidence34_34(data);
for (const row of result.checks) {
  console.log(`${row.status === 'verified' ? 'OK' : 'BLOCK'} ${row.id}`);
}
console.log('Status:', result.status);
if (result.status === 'BLOCKED') process.exitCode = 2;
