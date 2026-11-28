import { describe, expect, it } from 'vitest';
import { normalizeNativeActionMessage } from '../securityGuards.js';

describe('security guards', () => {
  it('accepts only known native notification payloads', () => {
    expect(normalizeNativeActionMessage({
      type: 'NEXO_NATIVE_ACTION',
      action: 'open',
      payload: {
        category: 'focus',
        title: '  foco  ',
        message: '  confira seu foco  ',
      },
    })).toEqual({
      action: 'open',
      payload: {
        category: 'focus',
        title: 'foco',
        message: 'confira seu foco',
      },
    });
  });

  it('rejects unknown categories and missing content', () => {
    expect(normalizeNativeActionMessage({
      type: 'NEXO_NATIVE_ACTION',
      payload: { category: 'admin', title: 'x', message: 'y' },
    })).toBeNull();
    expect(normalizeNativeActionMessage({
      type: 'NEXO_NATIVE_ACTION',
      payload: { category: 'journal', title: '', message: 'x' },
    })).toBeNull();
  });
});
