import { describe, it, expect } from 'vitest';
import {
  appendRuleEvents,
  cycleRuleEntries,
  createRule,
  getActiveRules,
  getPendingRuleEvents,
  matchingRules,
  toggleRule,
  updateRule,
} from '../habit.js';

describe('createRule', () => {
  it('cria uma regra válida com defaults', () => {
    const rule = createRule({ name: 'Modo Não Perturbe' });
    expect(rule.name).toBe('Modo Não Perturbe');
    expect(rule.enabled).toBe(true);
    expect(rule.icon).toBe('bell');
    expect(rule.description).toBe('');
  });

  it('lança erro quando name é omitido', () => {
    expect(() => createRule({})).toThrow('Rule requires a valid name');
  });

  it('normaliza icon para "bell" quando inválido', () => {
    const rule = createRule({ name: 'teste', icon: 'invalid' });
    expect(rule.icon).toBe('bell');
  });

  it('preserva icon "music" quando válido', () => {
    const rule = createRule({ name: 'teste', icon: 'music' });
    expect(rule.icon).toBe('music');
  });

  it('define gatilho e ação explícitos', () => {
    const rule = createRule({
      name: 'Pausa',
      trigger: 'focus_end',
      action: 'checklist',
    });
    expect(rule.trigger).toBe('focus_end');
    expect(rule.action).toBe('checklist');
  });

  it('valida gatilhos condicionais de ciclos', () => {
    expect(createRule({
      name: 'A cada dois focos',
      category: 'Todas',
      trigger: 'cycle_focus_count',
      afterFocuses: 2,
    })).toMatchObject({
      trigger: 'cycle_focus_count',
      afterFocuses: 2,
    });
    expect(createRule({
      name: 'Descanso concluído',
      category: 'Todas',
      trigger: 'break_end',
    }).trigger).toBe('break_end');
    expect(() => createRule({
      name: 'Inválida',
      trigger: 'cycle_focus_count',
      afterFocuses: 13,
    })).toThrow('1 e 12');
  });

  it('rejeita gatilho ou ação desconhecidos', () => {
    expect(() => createRule({ name: 'teste', trigger: 'device_control' })).toThrow('Gatilho inválido');
    expect(() => createRule({ name: 'teste', action: 'external_app' })).toThrow('Ação inválida');
  });
});

describe('toggleRule', () => {
  it('inverte o estado enabled de uma regra', () => {
    const rules = [{ id: 1, name: 'R1', enabled: true }];
    const toggled = toggleRule(rules, 1);
    expect(toggled[0].enabled).toBe(false);
  });

  it('não altera outras regras', () => {
    const rules = [
      { id: 1, name: 'R1', enabled: true },
      { id: 2, name: 'R2', enabled: false },
    ];
    const toggled = toggleRule(rules, 2);
    expect(toggled[0].enabled).toBe(true);
    expect(toggled[1].enabled).toBe(true);
  });
});

describe('updateRule', () => {
  it('atualiza os campos sem alterar o ID nem o estado de ativação', () => {
    const original = createRule({
      id: 'regra-1',
      name: 'Nome antigo',
      category: 'Estudo',
      enabled: false,
      trigger: 'focus_start',
      action: 'reminder',
    });

    const [updated] = updateRule([original], 'regra-1', {
      name: 'Nome novo',
      category: 'Escrita',
      description: 'Nova descrição',
      trigger: 'focus_end',
      action: 'checklist',
      id: 'outro-id',
      enabled: true,
    });

    expect(updated).toMatchObject({
      id: 'regra-1',
      name: 'Nome novo',
      category: 'Escrita',
      description: 'Nova descrição',
      trigger: 'focus_end',
      action: 'checklist',
      enabled: false,
    });
  });
});

describe('appendRuleEvents', () => {
  it('não duplica IDs e limita o histórico a 300 eventos', () => {
    const previous = Array.from({ length: 300 }, (_, index) => ({
      id: `event-${index}`,
    }));

    const result = appendRuleEvents(previous, [
      { id: 'event-new' },
      { id: 'event-new' },
      { id: 'event-0' },
    ]);

    expect(result).toHaveLength(300);
    expect(result[0].id).toBe('event-new');
    expect(result.filter((event) => event.id === 'event-new')).toHaveLength(1);
    expect(result.filter((event) => event.id === 'event-0')).toHaveLength(1);
  });
});

describe('getPendingRuleEvents', () => {
  it('recupera avisos exibidos do histórico em ordem de criação', () => {
    const history = [
      { id: 'mais-recente', status: 'shown', createdAt: 300 },
      { id: 'dispensado', status: 'dismissed', createdAt: 100 },
      { id: 'mais-antigo', status: 'shown', createdAt: 100 },
      { id: 'confirmado', status: 'confirmed', createdAt: 200 },
    ];

    expect(getPendingRuleEvents(history).map((event) => event.id))
      .toEqual(['mais-antigo', 'mais-recente']);
  });

  it('preserva a ordem das regras disparadas no mesmo evento', () => {
    const history = [
      { id: 'evento:regra-1', status: 'shown', createdAt: 100 },
      { id: 'evento:regra-2', status: 'shown', createdAt: 100 },
    ];

    expect(getPendingRuleEvents(history).map((event) => event.id))
      .toEqual(['evento:regra-1', 'evento:regra-2']);
  });
});

describe('getActiveRules', () => {
  it('retorna apenas regras ativadas', () => {
    const rules = [
      { id: 1, enabled: true },
      { id: 2, enabled: false },
    ];
    expect(getActiveRules(rules)).toHaveLength(1);
  });

  describe('matchingRules', () => {
    it('filtra por gatilho, categoria e ativação', () => {
      const rules = [
        createRule({ name: 'Estudo', category: 'Estudo', trigger: 'focus_start' }),
        createRule({ name: 'Escrita', category: 'Escrita', trigger: 'focus_start' }),
        createRule({ name: 'Conclusão', category: 'Estudo', trigger: 'focus_end' }),
        createRule({ name: 'Inativa', category: 'Estudo', trigger: 'focus_start', enabled: false }),
      ];
      expect(matchingRules(rules, { type: 'focus_start', category: 'Estudo' }).map((rule) => rule.name))
        .toEqual(['Estudo']);
    });

    it('não executa regra legada sem gatilho', () => {
      expect(matchingRules([
        { id: 1, name: 'Antiga', enabled: true, category: 'Estudo' },
      ], { type: 'focus_start', category: 'Estudo' })).toEqual([]);
    });

    it('dispara a cada N focos concluídos e exige a categoria Todas', () => {
      const rules = [
        createRule({
          id: 'all',
          name: 'A cada dois',
          category: 'Todas',
          trigger: 'cycle_focus_count',
          afterFocuses: 2,
        }),
        createRule({
          id: 'specific',
          name: 'Categoria específica',
          category: 'Estudo',
          trigger: 'cycle_focus_count',
          afterFocuses: 2,
        }),
      ];

      expect(matchingRules(rules, {
        type: 'cycle_focus_count',
        category: 'Todas',
        completedFocusCount: 1,
      })).toEqual([]);
      expect(matchingRules(rules, {
        type: 'cycle_focus_count',
        category: 'Todas',
        completedFocusCount: 2,
      }).map((rule) => rule.id)).toEqual(['all']);
    });

    it('dispara ao concluir descanso somente para regras Todas', () => {
      const rules = [
        createRule({ id: 'all', name: 'Descanso', category: 'Todas', trigger: 'break_end' }),
        createRule({ id: 'specific', name: 'Estudo', category: 'Estudo', trigger: 'break_end' }),
      ];
      expect(matchingRules(rules, { type: 'break_end', category: 'Todas' }).map((rule) => rule.id))
        .toEqual(['all']);
    });

    describe('cycleRuleEntries', () => {
      it('considera apenas eventos concluídos e identifica cada alerta por evento e regra', () => {
        const rule = createRule({
          id: 'rule-1',
          name: 'A cada dois focos',
          category: 'Todas',
          trigger: 'cycle_focus_count',
          afterFocuses: 2,
        });

        const entries = cycleRuleEntries([rule], [
          { id: 'focus-2', type: 'focus', status: 'completed', routineId: 'classic', timestamp: 200 },
          { id: 'focus-interrupted', type: 'focus', status: 'interrupted', routineId: 'classic', timestamp: 150 },
          { id: 'focus-1', type: 'focus', status: 'completed', routineId: 'classic', timestamp: 100 },
        ]);

        expect(entries).toHaveLength(1);
        expect(entries[0]).toMatchObject({
          id: 'focus-2:rule-1',
          eventType: 'cycle_focus_count',
          status: 'shown',
        });
      });

      it('mantém a contagem de focos separada por rotina', () => {
        const rule = createRule({
          id: 'rule-1',
          name: 'A cada dois focos',
          category: 'Todas',
          trigger: 'cycle_focus_count',
          afterFocuses: 2,
        });

        expect(cycleRuleEntries([rule], [
          { id: 'classic-2', type: 'focus', status: 'completed', routineId: 'classic' },
          { id: 'other-1', type: 'focus', status: 'completed', routineId: 'other' },
          { id: 'classic-1', type: 'focus', status: 'completed', routineId: 'classic' },
        ])).toHaveLength(1);
      });

      it('dispara o gatilho de descanso somente para descansos concluídos', () => {
        const rule = createRule({
          id: 'rule-1',
          name: 'Descanso concluído',
          category: 'Todas',
          trigger: 'break_end',
        });

        expect(cycleRuleEntries([rule], [
          { id: 'break-interrupted', type: 'break', status: 'interrupted', timestamp: 200 },
          { id: 'break-completed', type: 'break', status: 'completed', timestamp: 100 },
        ]).map((entry) => entry.id)).toEqual(['break-completed:rule-1']);
      });
    });
  });
});
