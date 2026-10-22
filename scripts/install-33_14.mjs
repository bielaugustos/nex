import fs from 'node:fs';

const path = 'src/pages/Jobs.jsx';
const marker = "import PublicJobFeed33_14 from '../components/PublicJobFeed33_14.jsx';";

if (!fs.existsSync(path)) {
  console.error('BLOCK: Jobs.jsx ausente');
  process.exit(2);
}

const source = fs.readFileSync(path, 'utf8');
if (source.includes(marker) && source.includes('<PublicJobFeed33_14 />')) {
  console.log('33.14 já instalada');
} else {
  console.error('BLOCK: formato incompatível ou integração 33.14 ausente; revise manualmente.');
  process.exitCode = 2;
}
