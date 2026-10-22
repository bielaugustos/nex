import { readFileSync } from 'node:fs';

const path = new URL('../docs/supabase/006_public_job_posts_32_5_5.sql', import.meta.url);
const sql = readFileSync(path, 'utf8');
const checks = {
  'separate public table': /CREATE TABLE IF NOT EXISTS public\.nexo_public_job_posts/i.test(sql),
  'row security enabled': /ALTER TABLE public\.nexo_public_job_posts ENABLE ROW LEVEL SECURITY/i.test(sql),
  'anonymous published-only policy': /visibility='published' OR/i.test(sql),
  'owner-scoped writes': (sql.match(/auth\.uid\(\)\)=owner_id/g) || []).length >= 4,
  'no automated private import': !/INSERT INTO public\.nexo_public_job_posts\s+SELECT/i.test(sql),
};

for (const [name, ok] of Object.entries(checks)) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
}
if (Object.values(checks).some((ok) => !ok)) process.exitCode = 1;
