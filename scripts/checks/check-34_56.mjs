import fs from 'node:fs';

const file = 'src/pages/Jobs.jsx';
const source = fs.readFileSync(file, 'utf8');
const checks = [
  ['save_remote_sync', source.includes('NEXO_34_55_SAVE_SYNC')],
  ['public_service', source.includes('publishJob34_47')],
  ['single_local_update', !source.includes('const save = (values) => {')],
  ['safe_delete', source.includes('deleteOwnedJob34_31')],
  ['compiled_build', fs.existsSync('dist/index.html')],
];
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'BLOCK'} ${name}`);
console.log('MANUAL: testar conta A/B/anônimo, edição após moderação, RLS, publicação, retirada e dados privados.');
if (checks.some(([, ok]) => !ok)) process.exitCode = 2;
