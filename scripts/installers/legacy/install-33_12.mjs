import fs from 'node:fs';

const path = 'src/pages/Jobs.jsx';
const marker = "import JobReport33_12 from '../components/JobReport33_12.jsx';";
const apply = process.argv.includes('--apply');

if (!fs.existsSync(path)) {
  console.error('BLOCK Jobs.jsx não encontrado');
  process.exit(2);
}

const original = fs.readFileSync(path, 'utf8');
if (original.includes(marker) && original.includes('<JobReport33_12 job={job} />')) {
  console.log('33.12 já integrada');
  process.exit(0);
}

console.error('BLOCK: a integração 33.12 não está aplicada; revise o diff antes de instalar.');
if (apply) process.exitCode = 2;
