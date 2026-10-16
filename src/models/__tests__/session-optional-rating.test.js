import { describe, it, expect } from 'vitest';
import { createSession } from '../session.js';

describe('avaliação opcional', () => {
  it('não inventa avaliação', () => {
    expect(createSession({ title: 'Sem nota' }).rating).toBeNull();
    expect(createSession({ title: 'Sem nota', rating: '' }).rating).toBeNull();
  });

  it('aceita notas válidas e rejeita inválidas', () => {
    expect(createSession({ title: 'A', rating: 5 }).rating).toBe(5);
    expect(createSession({ title: 'B', rating: 0 }).rating).toBeNull();
    expect(createSession({ title: 'C', rating: 6 }).rating).toBeNull();
  });
});
