import fs from 'node:fs';
import path from 'node:path';

export function transformPushSettings(input) {
  if (input.includes('NEXO_33_4_SUPABASE_PUSH_UI')) {
    return { content: input, changed: false };
  }
  throw new Error('Âncora ausente/duplicada: NEXO_33_4_SUPABASE_PUSH_UI');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const target = path.resolve('src/components/NexoWebPushSettings.jsx');
  if (!fs.existsSync(target)) {
    console.error(`Instalação recusada: não encontrado ${target}`);
    process.exitCode = 1;
  } else if (transformPushSettings(fs.readFileSync(target, 'utf8')).changed === false) {
    console.log('33.4 já instalada — sem alterações.');
  }
}
