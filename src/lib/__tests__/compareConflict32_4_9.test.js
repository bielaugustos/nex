import { describe, expect, it } from 'vitest';
import { compareValues } from '../compareConflict32_4_9.mjs';

describe('compareConflict32_4_9', () => {
  it('returns differences by field', () => {
    expect(compareValues({ a: 1, b: 2 }, { a: 1, b: 3 })).toEqual([
      { field: 'b', local: 2, remote: 3 },
    ]);
  });

  it('returns no differences for identical records', () => {
    expect(compareValues({ a: 'x' }, { a: 'x' })).toHaveLength(0);
  });

  it('includes fields missing from one side', () => {
    expect(compareValues({ a: 1 }, {})).toHaveLength(1);
  });
});
