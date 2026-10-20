import { JOB_MODALITIES } from './jobRecords.js';

const clean = (value, max) => String(value ?? '').trim().slice(0, max);

function valueAfterLabel(source, labels) {
  const pattern = labels.join('|');
  const match = source.match(new RegExp(`(?:${pattern})\\s*[:\\-]\\s*([^\\n|]+)`, 'i'));
  return match ? clean(match[1], 160) : '';
}

function findModality(source) {
  const normalized = source.toLocaleLowerCase('pt-BR');
  if (normalized.includes('híbrido') || normalized.includes('hibrido')) return 'Híbrido';
  if (normalized.includes('remoto')) return 'Remoto';
  if (normalized.includes('presencial')) return 'Presencial';
  return 'Não informado';
}

function findSalary(source) {
  const match = source.match(/(?:R\$\s*)\d{1,3}(?:\.\d{3})+(?:,\d{2})?|\bR\$\s*\d{4,8}(?:,\d{2})?/i);
  return match ? clean(match[0], 100) : '';
}

function findCategory(source) {
  const categories = ['Tecnologia', 'Logística', 'Operações', 'Administração', 'Comunicação'];
  const normalized = source.toLocaleLowerCase('pt-BR');
  return categories.find((category) => normalized.includes(category.toLocaleLowerCase('pt-BR'))) || 'Outros';
}

export function summarizeJobText(value) {
  const source = clean(value, 12000);
  if (source.length < 10) throw new Error('Cole um texto de vaga com mais informações.');

  const lines = source.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const title = valueAfterLabel(source, ['cargo', 'vaga', 'título', 'titulo']) || lines[0] || '';
  const company = valueAfterLabel(source, ['empresa', 'companhia', 'organização', 'organizacao']);
  if (!title || !company) {
    throw new Error('Informe o cargo na primeira linha e a empresa com “Empresa: nome”.');
  }

  const location = valueAfterLabel(source, ['local', 'localização', 'localizacao', 'cidade']);
  const description = clean(source, 3000);

  return {
    title: clean(title, 160),
    company: clean(company, 160),
    location,
    category: findCategory(source),
    modality: findModality(source),
    salary: findSalary(source),
    description,
    type: '',
    url: '',
    notes: '',
  };
}
