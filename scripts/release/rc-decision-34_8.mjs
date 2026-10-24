#!/usr/bin/env node
import fs from 'node:fs';

const checks = [
  'supabase_migrations_007_011',
  'two_account_rls',
  'push_http_auth',
  'push_device_ownership',
  'moderation_end_to_end',
  'sqlite_restore',
  'https_pwa',
  'privacy_review',
];
const evidencePath = 'docs/RC1_EVIDENCE_34_4.json';
const manifestPath = 'dist/nexo-rc1-manifest.json';

let evidence;
try {
  evidence = JSON.parse(fs.readFileSync(evidencePath, 'utf8'));
} catch {
  console.log('BLOCK evidence_file_missing');
  process.exit(2);
}

let manifest;
try {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
} catch {
  console.log('BLOCK manifest_missing');
  process.exit(2);
}

const missing = checks.filter((key) => {
  const value = evidence?.checks?.[key];
  return value?.verified !== true
    || typeof value.reference !== 'string'
    || value.reference.trim().length < 8
    || value.reference.length > 240
    || /bearer|eyJ[A-Za-z0-9_-]{15}|service_role|sb_secret_/i.test(value.reference);
});
const blocks = Array.isArray(manifest.blocks) ? manifest.blocks : [];

console.log('NEXO RC1 — avaliação documental (não libera deploy automaticamente)');
console.log('PENDING_EVIDENCE', missing.join(',') || 'none');
console.log('MANIFEST_BLOCKS', blocks.join(',') || 'none');
const ready = missing.length === 0 && blocks.length === 0;
console.log(
  'STATUS',
  ready ? 'DOCUMENTARY_GATES_PASS_MANUAL_APPROVAL_REQUIRED' : 'BLOCKED',
);
if (!ready) process.exitCode = 2;
