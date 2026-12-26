import { describe, expect, it } from 'vitest';
import { compareResponse } from '../../src/engines/contract/compare-schema.js';
import { inferSchema } from '../../src/engines/contract/infer-schema.js';

describe('contract engines', () => {
  it('infers nested objects, arrays and required fields', () => {
    expect(inferSchema({ id: 1, roles: ['admin'], user: { active: true } })).toEqual({
      type: 'object',
      properties: { id: { type: 'number' }, roles: { type: 'array', items: { type: 'string' } }, user: { type: 'object', properties: { active: { type: 'boolean' } }, required: ['active'], additionalProperties: true } },
      required: ['id', 'roles', 'user'],
      additionalProperties: true,
    });
  });

  it('reports nested type changes, removals and additive fields', () => {
    const baseline = inferSchema({ id: 101, name: 'John', balance: 5000 });
    const violations = compareResponse(baseline, { id: '101', fullName: 'John' });
    expect(violations.map((violation) => violation.code)).toEqual(expect.arrayContaining(['TYPE_CHANGED', 'FIELD_REMOVED', 'FIELD_REMOVED', 'FIELD_ADDED']));
    expect(violations).toHaveLength(4);
    expect(violations.find((violation) => violation.path === '/fullName')?.breaking).toBe(false);
  });

  it('rejects excessive nesting', () => {
    expect(() => inferSchema({ value: { value: { value: 1 } } }, { maxDepth: 1 })).toThrow(RangeError);
  });
});
