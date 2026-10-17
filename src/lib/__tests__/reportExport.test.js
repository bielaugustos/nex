import { describe, expect, it } from 'vitest';
import { reportData, reportCsv, reportFilename } from '../reportExport.js';

describe('exportação de relatórios', () => {
  const now = new Date(2026, 9, 17, 12);
  const timestamp = new Date(2026, 9, 16, 10).getTime();

  it('não conta descansos nem sessões fora do período', () => {
    const data = reportData([
      { timestamp, actualSeconds: 600, title: 'Estudo', category: 'Estudo' },
      { timestamp, actualSeconds: 300, phase: 'break', category: 'Descanso' },
      { timestamp: new Date(2026, 8, 16).getTime(), actualSeconds: 600 },
    ], [], [], 'month', 0, now);
    expect(data.metrics.seconds).toBe(600);
    expect(data.sessions).toHaveLength(1);
  });

  it('escapa células e preserva acentos e quebra de linha', () => {
    const data = reportData([{ timestamp, actualSeconds: 60, title: 'Texto; "citado"\nlinha', category: 'Estudo' }], [], [], 'month', 0, now);
    const csv = reportCsv(data);
    expect(csv).toContain('"Texto; ""citado""\nlinha"');
    expect(csv.startsWith('\uFEFF')).toBe(true);
  });

  it('inclui a revisão sem modificar o original', () => {
    const baseline = reportData([], [], [], 'month', 0, now);
    const review = { key: baseline.period.key, worked: 'Aprendi bastante' };
    const data = reportData([], [review], [], 'month', 0, now);
    expect(reportCsv(data)).toContain('Aprendi bastante');
    expect(reportFilename(data, 'pdf')).toMatch(/\.pdf$/);
  });
});
