import { describe, expect, it, vi } from 'vitest';
import {
  confirmOfflineDraft,
  createOfflineAssistantAdapters,
  executeOfflineDraft,
  parseOfflineCommand,
} from './offlineAssistant.js';

describe('assistente offline', () => {
  it('extrai um foco planejado sem iniciar o timer', () => {
    const draft = parseOfflineCommand(
      'criar foco de estrutura de dados amanhã às 14h por 40 minutos',
      new Date('2026-11-14T10:00:00'),
    );
    expect(draft).toMatchObject({
      intent: 'focus.create',
      status: 'ready',
      fields: { title: 'estrutura de dados', date: '2026-11-15', startTime: '14:00', targetMinutes: 40 },
    });
  });

  it('solicita campos ausentes e não executa antes da confirmação', async () => {
    const draft = parseOfflineCommand('criar foco de React');
    expect(draft.status).toBe('collecting');
    expect((await executeOfflineDraft(draft, {})).code).toBe('not_confirmed');
  });

  it('preserva texto literal de nota e executa uma única vez', async () => {
    let entries = [];
    const setEntries = (update) => { entries = update(entries); };
    const adapters = createOfflineAssistantAdapters({ setEntries, setPlanItems: vi.fn(), addRule: vi.fn(), now: 100 });
    const draft = confirmOfflineDraft(parseOfflineCommand('crie uma nota com o texto "hello world."'));
    const first = await executeOfflineDraft(draft, adapters);
    const second = await executeOfflineDraft(draft, adapters);
    expect(first.ok).toBe(true);
    expect(second.message).toBe('Ação já executada.');
    expect(entries[0]).toMatchObject({ body: 'hello world.' });
  });

  it('cria regra local de confirmação ao iniciar foco', async () => {
    const addRule = vi.fn();
    const adapters = createOfflineAssistantAdapters({ setEntries: vi.fn(), setPlanItems: vi.fn(), addRule });
    const draft = confirmOfflineDraft(parseOfflineCommand(
      'crie uma regra ao iniciar foco com o aviso "beba água"',
    ));
    const result = await executeOfflineDraft(draft, adapters);
    expect(result.ok).toBe(true);
    expect(addRule).toHaveBeenCalledWith(
      'Confirmação ao iniciar foco',
      'beba água',
      'Todas',
      'focus_start',
      'reminder',
      null,
      null,
    );
  });

  it('não transforma texto comum em escrita', () => {
    expect(parseOfflineCommand('programação').intent).toBeNull();
  });
});
