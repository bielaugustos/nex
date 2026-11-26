import { describe, expect, it } from 'vitest';
import { productivityReport } from '../productivityReport.js';

const now = new Date(2026, 9, 17, 12);
const date = (day) => new Date(2026, 9, day, 10).getTime();

describe('relatórios de produtividade', () => {
  it('usa segundos reais e agrupa objetivos', () => {
    const report = productivityReport([
      { timestamp: date(17), actualSeconds: 90, minutes: 100, category: 'Estudo' },
      { timestamp: date(16), actualSeconds: 30, category: 'Estudo' },
      { timestamp: date(16), actualSeconds: 60, category: 'Escrita' },
      { timestamp: date(9), actualSeconds: 9000, category: 'Estudo' },
    ], 7, now);

    expect(report.seconds).toBe(180);
    expect(report.count).toBe(3);
    expect(report.averageSeconds).toBe(60);
    expect(report.activeDays).toBe(2);
    expect(report.categories[0]).toEqual({ name: 'Estudo', seconds: 120, sessions: 2 });
  });

  it('não inventa sessões para períodos vazios', () => {
    const report = productivityReport([], 30, now);

    expect(report.seconds).toBe(0);
    expect(report.daily).toHaveLength(30);
    expect(report.categories).toEqual([]);
  });

  it('não inclui eventos futuros nem sessões fora do período', () => {
    const report = productivityReport([
      { timestamp: date(18), minutes: 10 },
      { timestamp: date(1), minutes: 20 },
    ], 7, now);

    expect(report.count).toBe(0);
  });
});
