import fs from 'node:fs';

const file = 'src/pages/Jobs.jsx';
const marker = "import OwnedPublicJobs33_16_17 from '../components/OwnedPublicJobs33_16_17.jsx';";

if (!fs.existsSync(file)) {
  console.error('BLOCK: src/pages/Jobs.jsx ausente');
  process.exit(2);
}

const source = fs.readFileSync(file, 'utf8');
if (source.includes(marker) && source.includes('<OwnedPublicJobs33_16_17 />')) {
  console.log('33.16/17 já instalada');
} else {
  console.error('BLOCK: Jobs.jsx incompatível ou integração ausente; revise manualmente.');
  process.exitCode = 2;
}
