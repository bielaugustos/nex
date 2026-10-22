import { existsSync, readFileSync } from 'node:fs';

const path = 'src/pages/Jobs.jsx';
const source = readFileSync(path, 'utf8');
const checks = {
  service: source.includes('NEXO_34_47_PUBLICATION_SERVICE'),
  publish: source.includes('publishJob34_47(supabase, job)'),
  retract: source.includes('retractJob34_47(supabase, job)'),
  archive: source.includes('archiveJobPublication34_47(supabase, job)'),
  safeDelete: source.includes('deleteOwnedJob34_31({'),
  noPrematureDelete: !/const remove = async \(job\) => \{\s*if \(!isManualJob\(job\)\) return;\s*setJobs\(/.test(source),
  publicFeed: source.includes('fetchApprovedPublicJobs33_14'),
};
Object.entries(checks).forEach(([key, value]) => console.log(value ? 'PASS' : 'BLOCK', key));
console.log('MANUAL: homologar 3 perfis no Supabase, publicação, alteração, retirada, offline, RLS, Web Push e rollback.');
if (!existsSync('src/lib/jobPublicationService34_47.mjs') || !Object.values(checks).every(Boolean)) {
  process.exitCode = 2;
}
