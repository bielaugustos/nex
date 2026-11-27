import { describe, expect, it } from 'vitest';
import { addNotification } from '../notificationCenter.js';
import { focusFinishedNotice, ruleEventNotice } from '../notificationEvents.js';

describe('NEXO 30.3 — eventos reais', () => {
  it('produz aviso contextual e idempotente de conclusão de foco', () => {
    const timer = {
      finished: true,
      sessionId: 'abc',
      totalDuration: 1500,
      selection: { category: 'Estudos', focusColor: '#3b82f6' },
    };
    const notice = focusFinishedNotice(timer, 100);
    expect(notice.message).toContain('25 min');
    expect(notice.message).toContain('Estudos');
    expect(notice.accentColor).toBe('#3b82f6');
    expect(notice.focusName).toBeNull();
    expect(notice.goal).toBe('Estudos');
    expect(notice.requiresConfirmation).toBe(true);
    expect(addNotification(addNotification([], notice), notice)).toHaveLength(1);
  });

  it('usa a cor explícita de um modo personalizado', () => {
    const notice = focusFinishedNotice({
      finished: true,
      sessionId: 'custom-mode-session',
      totalDuration: 1200,
      selection: {
        focusName: 'Meu foco',
        focusColor: '#8b5cf6',
        category: 'Fundação',
      },
    });

    expect(notice.accentColor).toBe('#8b5cf6');
  });

  it('preserva modo e objetivo para o cabeçalho do toast', () => {
    const notice = focusFinishedNotice({
      finished: true,
      sessionId: 'context-session',
      totalDuration: 1500,
      selection: {
        focusName: 'Leitura',
        focusColor: '#8b5cf6',
        category: 'Escrita',
        goalColor: '#ec4899',
      },
    });

    expect(notice.focusName).toBe('Leitura');
    expect(notice.goal).toBe('Escrita');
    expect(notice.goalColor).toBe('#ec4899');
  });

  it('não envia notificação de pausa ou descanso', () => {
    expect(focusFinishedNotice({ finished: false, sessionId: 'a' })).toBeNull();
    expect(focusFinishedNotice({ finished: true, sessionId: 'b', phase: 'break' })).toBeNull();
  });

  it('preserva nome e conteúdo de uma regra real', () => {
    const item = ruleEventNotice({
      id: 'start:s1:r1',
      status: 'shown',
      ruleName: 'Respirar',
      action: 'checklist',
      category: 'Escrita',
      focusName: 'Leitura',
      focusColor: '#8b5cf6',
      goalColor: '#ec4899',
      message: 'Respire por um minuto',
      createdAt: 123,
    });
    expect(item.title).toContain('Respirar');
    expect(item.message).toContain('Respire');
    expect(item.id).toBe('habit:start:s1:r1');
    expect(item.ruleEventId).toBe('start:s1:r1');
    expect(item.action).toBe('checklist');
    expect(item.focusName).toBe('Leitura');
    expect(item.goal).toBe('Escrita');
    expect(item.accentColor).toBe('#8b5cf6');
    expect(item.goalColor).toBe('#ec4899');
  });

  it('ignora regras já reconhecidas', () => {
    expect(ruleEventNotice({ id: 'a', status: 'confirmed' })).toBeNull();
  });
});
