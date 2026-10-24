import fs from 'node:fs';
import path from 'node:path';

const file = path.join(process.cwd(), 'src/pages/Jobs.jsx');
const apply = process.argv.includes('--apply');
if (!fs.existsSync(file)) throw new Error('Jobs.jsx não encontrado');

let code = fs.readFileSync(file, 'utf8');
const oldImport = "import PublicJobFeed33_14 from '../components/PublicJobFeed33_14.jsx';";
const newImport = "import CommunityPosts34_13 from '../components/CommunityPosts34_13.jsx';";
const oldTop = '<PublicJobFeed33_14 />';
const injection = `{source === 'community' && category === 'Todas' && (
              <CommunityPosts34_13
                search={search}
                excludedIds={jobs.filter((job) => job.publicPostId && job.source === 'community').map((job) => job.publicPostId)}
              />
            )}`;

if (code.includes(newImport) && code.includes('CommunityPosts34_13') && !code.includes(oldTop)) {
  console.log('34.13 já instalada; nenhuma modificação necessária.');
  process.exit(0);
}

for (const [needle, expected] of [
  [oldImport, 1],
  [oldTop, 1],
  ['<div className="nexo-jobs-list" key={`search-results-${search}`}>', 1],
]) {
  const count = code.split(needle).length - 1;
  if (count !== expected) {
    throw new Error(`Estrutura divergente (${needle}): ${count} ocorrências. Nenhuma alteração aplicada.`);
  }
}

code = code
  .replace(oldImport, newImport)
  .replace(oldTop, '')
  .replace(
    '<div className="nexo-jobs-list" key={`search-results-${search}`}>',
    `<div className="nexo-jobs-list" key={\`search-results-\${search}\`}>\n            ${injection}`,
  );

if (!apply) {
  console.log('Dry-run aprovado. Use --apply para mover as vagas públicas para Vagas da comunidade.');
  process.exit(0);
}

fs.copyFileSync(file, `${file}.pre34_13.bak`);
fs.writeFileSync(file, code);
console.log('34.13 aplicada. Backup local criado.');
