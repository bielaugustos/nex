import fs from 'node:fs';

const file = 'src/pages/Jobs.jsx';
const oldImport = "import OwnedPublicJobs33_16_17 from '../components/OwnedPublicJobs33_16_17.jsx';";
const newImport = "import OwnedPublicJobs33_18 from '../components/OwnedPublicJobs33_18.jsx';";

if (!fs.existsSync(file)) {
  console.error('BLOCK Jobs.jsx ausente');
  process.exit(2);
}

const before = fs.readFileSync(file, 'utf8');
if (before.includes(newImport) && before.includes('<OwnedPublicJobs33_18 />')) {
  console.log('33.18 já instalada');
  process.exit(0);
}
if (before.split(oldImport).length !== 2 || before.split('<OwnedPublicJobs33_16_17 />').length !== 2) {
  console.error('BLOCK Jobs.jsx divergiu; não aplicar substituição automática');
  process.exit(2);
}
if (!fs.existsSync('src/components/OwnedPublicJobs33_18.jsx')) {
  console.error('BLOCK novo componente ausente');
  process.exit(2);
}
if (!process.argv.includes('--apply')) {
  console.log('Dry-run aprovado; execute --apply');
  process.exit(0);
}

fs.writeFileSync(`${file}.pre33_18.bak`, before);
fs.writeFileSync(
  file,
  before
    .replace(oldImport, newImport)
    .replace('<OwnedPublicJobs33_16_17 />', '<OwnedPublicJobs33_18 />'),
);
console.log('33.18 aplicada; confira git diff');
