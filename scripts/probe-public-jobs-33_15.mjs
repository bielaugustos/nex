#!/usr/bin/env node
// Read-only staging probe. Never print URLs, credentials, or row contents.
const url = process.env.NEXO_STAGING_SUPABASE_URL;
const publishableKey = process.env.NEXO_STAGING_SUPABASE_PUBLISHABLE_KEY;
if (!url || !publishableKey || !/^https:\/\//.test(url)) {
  console.error('INCOMPLETE: configure HTTPS URL e chave publishable de homologação');
  process.exit(2);
}

const target = new URL('/rest/v1/nexo_public_job_posts', url);
target.searchParams.set('select', 'id,visibility,moderation_status');
target.searchParams.set('limit', '50');

try {
  const response = await fetch(target, {
    headers: { apikey: publishableKey },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error('Endpoint de leitura indisponível');
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Resposta inesperada');
  const unsafe = rows.filter(
    (row) => row.visibility !== 'published' || row.moderation_status !== 'approved',
  );
  if (unsafe.length) {
    console.error('FAIL: visitante consegue consultar anúncios não aprovados');
    process.exit(1);
  }
  console.log('PASS: consulta anônima sem anúncios não aprovados');
  console.log('ATENÇÃO: validação parcial; execute o roteiro manual completo.');
} catch {
  console.error('INCOMPLETE/FAIL: consulta de homologação não pôde ser verificada.');
  process.exit(2);
}
