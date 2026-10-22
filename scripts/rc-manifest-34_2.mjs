import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { planIntegration } from './integration-plan-34_1.mjs';

const hash = (data) => crypto.createHash('sha256').update(data).digest('hex');
const forbidden = /(^|\/)(\.env($|\.)|[^/]*\.(?:pem|key|p12|sqlite|sqlite3|db)|id_rsa|id_ed25519)(\/|$)/i;

export function listFiles(root, sub = 'dist') {
  const top = path.join(root, sub);
  if (!fs.existsSync(top)) return [];
  const files = [];

  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const absolute = path.join(directory, entry.name);
      const relative = path.relative(root, absolute).replaceAll(path.sep, '/');
      if (entry.isSymbolicLink()) throw new Error(`Link simbólico recusado: ${relative}`);
      if (entry.isDirectory()) {
        walk(absolute);
      } else if (entry.isFile()) {
        if (forbidden.test(relative)) throw new Error(`Arquivo proibido: ${relative}`);
        const data = fs.readFileSync(absolute);
        files.push({ file: relative, bytes: data.length, sha256: hash(data) });
      }
    }
  }

  walk(top);
  return files.sort((left, right) => left.file.localeCompare(right.file));
}

export function releaseCandidate(root = process.cwd()) {
  const checks = planIntegration(root);
  const files = listFiles(root);
  const tracked = spawnSync('git', ['ls-files', '-z'], {
    cwd: root,
    encoding: 'utf8',
  });
  const trackedFiles = tracked.status === 0
    ? tracked.stdout.split('\0').filter(Boolean)
    : [];
  const leaked = trackedFiles.filter((file) => forbidden.test(file));
  return {
    release: 'NEXO-RC1-CANDIDATE',
    status: 'BLOCKED_UNTIL_LIVE_VALIDATION',
    createdAt: null,
    buildPresent: files.some((file) => file.file === 'dist/index.html'),
    fileCount: files.length,
    files,
    integrationSummary: {
      blocks: checks.filter((check) => check.result === 'BLOCK').map((check) => check.id),
      reviews: checks.filter((check) => check.result === 'REVIEW').map((check) => check.id),
    },
    trackedSensitivePaths: leaked,
    trackedCheckAvailable: tracked.status === 0,
    manualGates: [
      'Supabase RLS/SQL migrations validated with two ordinary accounts',
      'Web Push HTTP auth / ownership / revocation validated',
      'Moderation and reports end-to-end validated',
      'HTTPS/PWA and restore drill validated',
      'Privacy and operational runbook reviewed',
    ],
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const root = process.cwd();
  const manifest = releaseCandidate(root);
  const output = path.join(root, 'dist', 'nexo-rc1-manifest.json');
  if (manifest.buildPresent) {
    fs.writeFileSync(output, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log('Manifesto gravado em dist/nexo-rc1-manifest.json (somente hashes e caminhos)');
  }
  console.log(JSON.stringify({
    status: manifest.status,
    buildPresent: manifest.buildPresent,
    fileCount: manifest.fileCount,
    blocks: manifest.integrationSummary.blocks,
    trackedSensitivePaths: manifest.trackedSensitivePaths,
    manualGates: manifest.manualGates,
  }, null, 2));
  process.exitCode = !manifest.buildPresent
    || manifest.trackedSensitivePaths.length
    || manifest.integrationSummary.blocks.length
    ? 2
    : 1;
}
