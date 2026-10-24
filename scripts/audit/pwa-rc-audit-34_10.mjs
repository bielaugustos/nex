#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function auditDist(root) {
  const dist = path.join(root, 'dist');
  const checks = [];
  const record = (id, passed, note) => checks.push({
    id,
    result: passed ? 'PASS' : 'BLOCK',
    note,
  });

  if (!fs.existsSync(dist) || !fs.statSync(dist).isDirectory()) {
    return [{ id: 'dist', result: 'BLOCK', note: 'Execute npm run build' }];
  }

  const exists = (file) => fs.existsSync(path.join(dist, file));
  record('index', exists('index.html'), 'HTML da build');
  record('manifest', exists('manifest.webmanifest'), 'PWA manifest');
  record('service_worker', exists('sw.js'), 'Service worker presente');

  let manifest = {};
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(dist, 'manifest.webmanifest'), 'utf8'));
  } catch {
    // The missing/invalid manifest is reported by the metadata check.
  }
  record(
    'pwa_metadata',
    Boolean(manifest.name || manifest.short_name) && Boolean(manifest.icons?.length),
    'Nome e ícones da PWA',
  );

  let privateArtifact = false;
  let largestJsBytes = 0;
  let assetCount = 0;
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      const relative = path.relative(dist, full);
      if (entry.isSymbolicLink()) {
        privateArtifact = true;
        continue;
      }
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (/(^|\/)(\.env(?:\.|$)|.*\.sqlite(?:$|-)|.*\.pem$|.*\.key$|.*secret.*)/i.test(relative)) {
        privateArtifact = true;
      }
      if (relative.endsWith('.js')) {
        largestJsBytes = Math.max(largestJsBytes, fs.statSync(full).size);
        assetCount += 1;
      }
    }
  }
  walk(dist);
  record(
    'no_private_artifacts',
    !privateArtifact,
    'Sem arquivos sensíveis ou links simbólicos em dist',
  );
  return [
    ...checks,
    {
      id: 'largest_js_kib',
      result: largestJsBytes > 500 * 1024 ? 'WARN' : 'PASS',
      note: `Maior JS: ${Math.round(largestJsBytes / 1024)} KiB; arquivos JS: ${assetCount}. Verificar lazy-loading sem desativar aviso.`,
    },
  ];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const checks = auditDist(process.cwd());
  for (const check of checks) {
    console.log(`${check.result} ${check.id}: ${check.note}`);
  }
  console.log(
    'MANUAL: verificar HTTPS, service worker em navegador real, funcionamento offline, versão de cache após deploy e rollback',
  );
  if (checks.some((check) => check.result === 'BLOCK')) process.exitCode = 2;
}
