import fs from 'node:fs';
import path from 'node:path';

export function inspectPwaBuild(root) {
  const index = path.join(root, 'dist/index.html');
  const serviceWorker = path.join(root, 'dist/sw.js');
  const manifest = path.join(root, 'dist/manifest.webmanifest');
  const errors = [];
  for (const [name, file] of [
    ['index', index],
    ['service-worker', serviceWorker],
    ['manifest', manifest],
  ]) {
    if (!fs.existsSync(file)) errors.push(`${name}-missing`);
  }

  let parsed = null;
  if (fs.existsSync(manifest)) {
    try {
      parsed = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    } catch {
      errors.push('manifest-invalid');
    }
  }
  if (parsed && (!parsed.name || !parsed.start_url || !Array.isArray(parsed.icons) || !parsed.icons.length)) {
    errors.push('manifest-incomplete');
  }
  if (fs.existsSync(serviceWorker) && !fs.readFileSync(serviceWorker, 'utf8').includes('precache')) {
    errors.push('sw-precache-not-detected');
  }

  return {
    status: errors.length ? 'BLOCKED' : 'BUILT_NOT_HOMOLOGATED',
    errors,
    manual: [
      'HTTPS e domínio real',
      'instalação móvel',
      'atualização de versão sem perda de dados',
      'offline/online',
      'Push e permissões',
      'desinstalação e limpeza de cache',
    ],
  };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const result = inspectPwaBuild(process.cwd());
  console.log(JSON.stringify(result, null, 2));
  if (result.errors.length) process.exitCode = 2;
}
