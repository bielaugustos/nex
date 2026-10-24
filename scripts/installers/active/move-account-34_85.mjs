import fs from 'node:fs';
import path from 'node:path';

const focusPath = path.resolve('src/pages/Focus.jsx');
const habitsPath = path.resolve('src/pages/Habits.jsx');
const apply = process.argv.includes('--apply');
const confirm = process.argv.includes('--confirm');
const component = "import NexoAccount from '../components/NexoAccount.jsx';";
const anchor = '      <DataManagement />';
const render = '<NexoAccount />';

function count(source, value) {
  return source.split(value).length - 1;
}

if (!fs.existsSync(focusPath) || !fs.existsSync(habitsPath)) {
  console.error('BLOCK: execute na raiz do NEXO.');
  process.exit(2);
}

const focus = fs.readFileSync(focusPath, 'utf8');
const habits = fs.readFileSync(habitsPath, 'utf8');
const alreadyApplied = count(focus, component) === 0
  && count(focus, render) === 0
  && count(habits, component) === 1
  && count(habits, render) === 1;

if (alreadyApplied) {
  console.log('34.85 já aplicada; nenhum arquivo alterado.');
  process.exit(0);
}

if (
  count(focus, component) !== 1
  || count(focus, render) !== 1
  || count(habits, component) !== 0
  || count(habits, render) !== 0
  || count(habits, anchor) !== 1
) {
  console.error('BLOCK: estrutura diferente; não aplicamos uma substituição insegura.');
  process.exit(2);
}

const nextFocus = focus.replace(`${component}\n`, '').replace(render, '');
const nextHabits = habits
  .replace(
    "import DataManagement from '../components/DataManagement.jsx';",
    `import DataManagement from '../components/DataManagement.jsx';\n${component}`,
  )
  .replace(anchor, `${anchor}\n      ${render}`);

if (!apply) {
  console.log('34.85 dry-run OK: mover Conta na Nuvem da aba Foco para o final de Regras.');
  process.exit(0);
}
if (!confirm) {
  console.error('BLOCK: use --apply --confirm após revisar/commitar seus arquivos.');
  process.exit(2);
}

const focusBackup = `${focusPath}.pre34_85.bak`;
const habitsBackup = `${habitsPath}.pre34_85.bak`;
fs.copyFileSync(focusPath, focusBackup);
fs.copyFileSync(habitsPath, habitsBackup);
try {
  fs.writeFileSync(focusPath, nextFocus);
  fs.writeFileSync(habitsPath, nextHabits);
} catch (error) {
  fs.copyFileSync(focusBackup, focusPath);
  fs.copyFileSync(habitsBackup, habitsPath);
  throw error;
}
console.log('34.85 aplicada. Verifique o diff de Focus.jsx e Habits.jsx.');
