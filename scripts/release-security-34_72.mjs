import {
  existsSync, readdirSync, readFileSync,
} from 'node:fs';
import { join, relative, resolve } from 'node:path';

export function auditPackaging34_72(root = process.cwd()) {
  const risks = [];
  for (const base of ['server', 'src', 'supabase']) {
    const directory = join(root, base);
    if (!existsSync(directory)) continue;
    const visit = (current) => {
      for (const entry of readdirSync(current, { withFileTypes: true })) {
        if (['node_modules', 'dist', '.git'].includes(entry.name)) continue;
        const fullPath = join(current, entry.name);
        if (entry.isDirectory()) visit(fullPath);
        else if (
          entry.isFile()
          && /(^|\/)\.env($|\.)/.test(`/${relative(root, fullPath)}`)
          && !entry.name.endsWith('.example')
        ) {
          risks.push({ kind: 'SECRET_FILE_PRESENT', path: relative(root, fullPath) });
        }
      }
    };
    visit(directory);
  }

  const gitignore = existsSync(join(root, '.gitignore'))
    ? readFileSync(join(root, '.gitignore'), 'utf8')
    : '';
  if (
    !/(^|\n)\s*\.env\*?\s*($|\n)/m.test(gitignore)
    && !/(^|\n)\s*\*\*\/\.env\*?\s*($|\n)/m.test(gitignore)
  ) {
    risks.push({ kind: 'ENV_IGNORE_REVIEW', path: '.gitignore' });
  }

  return {
    packageRisks: risks,
    hasServerTests: existsSync(join(root, 'server')),
    buildPresent: existsSync(join(root, 'dist/index.html')),
    releaseReady: false,
  };
}

if (
  process.argv[1]
  && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)
) {
  const result = auditPackaging34_72();
  console.log(JSON.stringify(result, null, 2));
  console.log('Bloqueado para beta público até comprovação de RLS, contas distintas, backup/restauração, HTTPS/PWA e política de privacidade.');
  if (result.packageRisks.length || !result.buildPresent) process.exitCode = 2;
}
