import { describe, expect, it } from 'vitest';
import { evaluateAssertions } from '../../src/engines/assertions/evaluate.js';

describe('assertion engine', () => {
  it('evaluates business rules without executing user code', () => {
    const results = evaluateAssertions({ success: true, balance: 10, currency: 'INR' }, [
      { id: 'success', path: '/success', operator: 'EQUALS', expected: true },
      { id: 'balance', path: '/balance', operator: 'GREATER_THAN_OR_EQUAL', expected: 0 },
      { id: 'currency', path: '/currency', operator: 'IN', expected: ['USD', 'INR'] },
    ]);
    expect(results.every((result) => result.passed)).toBe(true);
  });

  it('fails missing and invalid values deterministically', () => {
    const results = evaluateAssertions({ active: false }, [
      { id: 'exists', path: '/missing', operator: 'EXISTS' },
      { id: 'active', path: '/active', operator: 'EQUALS', expected: true },
    ]);
    expect(results.map((result) => result.passed)).toEqual([false, false]);
  });
});
