const isSeparator = (line) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line);

export const isTableLine = (line) => /^\s*\|.*\|\s*$/.test(line);

export function splitRow(line) {
  const body = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells = [];
  let current = '';
  for (let i = 0; i < body.length; i += 1) {
    if (body[i] === '\\' && body[i + 1] === '|') {
      current += '|';
      i += 1;
    } else if (body[i] === '|') {
      cells.push(current);
      current = '';
    } else {
      current += body[i];
    }
  }
  cells.push(current);
  // Remove só um espaço de cada lado para não perder espaços digitados.
  return cells.map((cell) => cell.replace(/^ /, '').replace(/ $/, ''));
}

export function parseTable(markdown = '') {
  const lines = String(markdown).split('\n').filter((line) => line.trim());
  const rows = lines.filter((line, index) => !(index === 1 && isSeparator(line))).map(splitRow);
  const width = Math.max(1, ...rows.map((row) => row.length));
  const normalized = rows.map((row) => Array.from({ length: width }, (_, index) => row[index] || ''));
  return normalized.length ? normalized : [Array(width).fill('')];
}

export function serializeTable(rows) {
  const width = Math.max(1, ...rows.map((row) => row.length));
  const line = (row) => `| ${Array.from({ length: width }, (_, index) => String(row[index] || '').replace(/\|/g, '\\|').replace(/\n/g, ' ')).join(' | ')} |`;
  const [header = [], ...body] = rows;
  return [line(header), `| ${Array(width).fill('---').join(' | ')} |`, ...body.map(line)].join('\n');
}

export const emptyTable = (cols = 2, rows = 2) => serializeTable(
  Array.from({ length: rows }, () => Array(cols).fill('')),
);

// Verdadeiro quando as linhas formam uma tabela markdown (cabeçalho + separador).
export const isTableBlock = (lines) => lines.length >= 2 && lines.every(isTableLine) && isSeparator(lines[1]);
