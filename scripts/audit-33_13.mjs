import fs from 'node:fs';

const checks = [
  ['push_server_gate', 'server/index.mjs', 'NEXO_33_2_AUTH_GATE'],
  ['push_client_gate', 'src/lib/authenticatedPushClient.js', 'NEXO_33_2_AUTH_GATE'],
  ['beta_rls_migration', 'docs/supabase/008_beta_private_rls_33_5.sql', 'CREATE POLICY'],
  ['moderation_migration', 'docs/supabase/009_public_jobs_moderation_33_7.sql', 'moderation_status'],
  ['report_migration', 'docs/supabase/011_job_reports_33_11.sql', 'nexo_report_job_33_11'],
  ['report_ui', 'src/pages/Jobs.jsx', '<JobReport33_12 job={job} />'],
];
let missing = 0;
console.log('NEXO 33.13: auditoria estrutural (não libera produção)');
for (const [name, file, marker] of checks) {
  const passed = fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes(marker);
  console.log(`${passed ? 'PASS' : 'BLOCK'} ${name}`);
  if (!passed) missing += 1;
}
console.log('MANUAL: validar 008/009/010/011 em Supabase staging com duas sessões reais');
console.log('MANUAL: verificar HTTP Push, ownership de dispositivos, CORS e rate limit');
console.log('MANUAL: verificar auto denúncia, duplicata, acesso direto à tabela e revisão admin');
console.log('STATUS: NÃO APROVADO PARA PUBLICAÇÃO — evidências dinâmicas pendentes');
if (missing) process.exitCode = 2;
