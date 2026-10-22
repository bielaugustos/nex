#!/usr/bin/env node
import { readFileSync } from 'node:fs';

const sql = readFileSync(
  new URL('../docs/supabase/009_public_jobs_moderation_33_7.sql', import.meta.url),
  'utf8',
);
const rules = {
  'moderation required': /moderation_status\s*<>\s*'approved'/i.test(sql),
  'no client self approval': /NEW\.moderation_status IS DISTINCT FROM OLD\.moderation_status/.test(sql),
  'draft-only insertion': /visibility\s*=\s*'draft' AND moderation_status\s*=\s*'pending'/.test(sql),
  'restrictions enforced at RLS': (sql.match(/AS RESTRICTIVE/g) || []).length >= 3,
  'update invalidates approval': /NEW\.moderation_status := 'pending'/.test(sql),
  'submissions limit': /recent_count >= 5/.test(sql),
  'trigger registered': /CREATE TRIGGER nexo_jobs_moderation_guard_33_7/.test(sql),
};

for (const [label, passed] of Object.entries(rules)) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${label}`);
}
if (Object.values(rules).some((passed) => !passed)) process.exitCode = 1;
