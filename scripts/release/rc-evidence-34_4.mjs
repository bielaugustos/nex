#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const manifest = path.join(root, 'dist/nexo-rc1-manifest.json');
const evidence = path.join(root, 'docs/RC1_EVIDENCE_34_4.json');
const required = [
  'supabase_migrations_007_011',
  'two_account_rls',
  'push_http_auth',
  'push_device_ownership',
  'moderation_end_to_end',
  'sqlite_restore',
  'https_pwa',
  'privacy_review',
];
const safeName = /^[a-z0-9_-]{3,50}$/;
const argument = process.argv[2];

if (argument === '--init') {
  if (fs.existsSync(evidence)) {
    console.log('Arquivo já existe: não sobrescrito');
    process.exit(0);
  }
  fs.mkdirSync(path.dirname(evidence), { recursive: true });
  fs.writeFileSync(evidence, `${JSON.stringify({
    schema: 1,
    checks: Object.fromEntries(required.map((name) => [name, {
      verified: false,
      reference: '',
    }])),
  }, null, 2)}\n`);
  console.log('Modelo de evidências criado. Preencha apenas com referências verificáveis, sem tokens.');
  process.exit(0);
}

if (!fs.existsSync(manifest)) {
  console.error('BLOCK: gerar primeiro o manifesto da RC1');
  process.exit(2);
}

let manifestData;
let evidenceData;
try {
  manifestData = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  evidenceData = JSON.parse(fs.readFileSync(evidence, 'utf8'));
} catch {
  console.error('BLOCK: arquivo de evidências ausente ou JSON inválido. Execute --init.');
  process.exit(2);
}

if (!manifestData || !evidenceData || evidenceData.schema !== 1 || !evidenceData.checks) {
  console.error('BLOCK: estrutura inválida');
  process.exit(2);
}

let pending = 0;
for (const name of required) {
  const item = evidenceData.checks[name];
  const validReference = item
    && item.verified === true
    && typeof item.reference === 'string'
    && item.reference.trim().length >= 8
    && item.reference.length <= 240
    && safeName.test(item.reference.trim().split(/\s+/)[0])
    && !/bearer|eyJ[A-Za-z0-9_-]{15}|service_role|sb_secret_/i.test(item.reference);
  console.log(`${validReference ? 'PASS' : 'BLOCK'} ${name}`);
  if (!validReference) pending += 1;
}

const blocked = Array.isArray(manifestData.blocks) ? manifestData.blocks.length : 0;
console.log(
  `Manifesto presente: ${path.basename(manifest)}; bloqueios do manifesto=${blocked}; evidências pendentes=${pending}`,
);
if (blocked || pending) process.exitCode = 2;
