#!/usr/bin/env node
import fs from 'node:fs';
import { createPushGate } from '../../server/supabasePushGate33_2.mjs';

const checks = [
  ['server/index.mjs', 'NEXO_33_2_AUTH_GATE'],
  ['src/lib/authenticatedPushClient.js', 'NEXO_33_2_AUTH_GATE'],
  ['server/supabasePushGate33_2.mjs', 'createPushGate'],
  ['src/lib/pushBearer33_2.js', 'getPushBearer33_2'],
];
let errors = 0;
for (const [file, marker] of checks) {
  const passed = fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes(marker);
  console.log(`${passed ? 'PASS' : 'BLOCK'} ${file} integration`);
  if (!passed) errors += 1;
}

if (fs.existsSync('server/index.mjs')) {
  const source = fs.readFileSync('server/index.mjs', 'utf8');
  if (/const ownerId = sessionOwner\(request\);/.test(source)) {
    console.log('BLOCK sessionOwner still authorizes requests');
    errors += 1;
  }
  if (!/await identifyPushOwner\(request\)/.test(source)) {
    console.log('BLOCK no Supabase request gate');
    errors += 1;
  }
}

if (errors) process.exitCode = 2;
else console.log('PASS static integration. Live authorization still requires manual validation.');
void createPushGate;
