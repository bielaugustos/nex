import fs from 'node:fs';
import path from 'node:path';

export function assessRelease(root = process.cwd()) {
  const exists = (file) => fs.existsSync(path.join(root, file));
  const checks = [];
  const add = (id, status, detail) => checks.push({ id, status, detail });

  add('build_output', exists('dist/index.html') ? 'pass' : 'warn', 'Execute npm run build antes do release');
  add('web_push_supabase_auth', 'block', 'Backend de convites temporários: não expor API Push antes de autenticação por usuário Supabase');
  add('beta_access_enforcement', 'block', 'Cadastro fechado não está comprovado na autenticação nem nas políticas de autorização');
  add('public_jobs_moderation', 'block', 'Anúncios públicos não devem ser abertos até haver moderação e controles antiabuso');
  add('env_present', exists('server/.env') ? 'warn' : 'pass', 'server/.env só pode permanecer local, ignorado pelo Git e ausente de artefatos');
  add(
    'sqlite_present',
    ['server/push.sqlite', 'server/push.db', 'server/data/push.sqlite'].some(exists) ? 'warn' : 'pass',
    'SQLite deve ficar fora de deploy e ter volume persistente e backup testado',
  );
  add('diagnostics_test', exists('tests/safeDiagnostics32_5_6.test.mjs') ? 'pass' : 'warn', 'Teste de diagnósticos deve existir e rodar');
  add('secure_push_endpoint', 'warn', 'Revisar CORS, limitação de taxa, ownership e autenticação na API com auditoria dinâmica');
  add('supabase_prod_auth', 'manual', 'Verificar Site URL, redirect allowlist, SMTP, limites, rotação de sessões no painel Supabase');
  add('supabase_rls', 'manual', 'Homologar RLS com sessões reais de duas contas e usuário anônimo');
  add('recovery', 'manual', 'Restaurar cópia de teste SQLite e confirmar backup Supabase e plano de rollback');
  add('https', 'manual', 'Verificar HTTPS, service worker e roteamento /api/push no host real');
  add('privacy', 'manual', 'Revisar termos, política de privacidade, retenção e formulário de feedback');
  return checks;
}

export function summarize(checks) {
  return Object.fromEntries(
    ['pass', 'warn', 'block', 'manual'].map((status) => [
      status,
      checks.filter((check) => check.status === status).length,
    ]),
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const checks = assessRelease();
  console.log('NEXO 32.5.7 — gate de release (sem ler valores de segredos)');
  for (const check of checks) {
    console.log(`${check.status.toUpperCase()} ${check.id}: ${check.detail}`);
  }
  console.log('Resumo:', summarize(checks));
  console.log('Status: NÃO APROVADO para publicação; bloqueios requerem implementação e homologação.');
  process.exitCode = checks.some((check) => check.status === 'block') ? 2 : 0;
}
