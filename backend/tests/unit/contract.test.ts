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

  it('validates nested anyOf alternatives instead of only top-level types', () => {
    const schema = { anyOf: [{ type: 'object', properties: { id: { type: 'number' } }, required: ['id'] }, { type: 'array', items: { type: 'string' } }] } as const;
    const violations = compareResponse(schema, { id: 'wrong' });
    expect(violations[0]?.path).toBe('/id');
    expect(violations[0]?.code).toBe('TYPE_CHANGED');
  });

  it('escapes JSON Pointer path segments', () => {
    const schema = inferSchema({ 'a/b~c': 1 });
    const violations = compareResponse(schema, {});
    expect(violations[0]?.path).toBe('/a~1b~0c');
  });

  it('supports heterogeneous array items', () => {
    const schema = inferSchema([1, 'two']);
    expect(compareResponse(schema, [2, 'three'])).toHaveLength(0);
    expect(compareResponse(schema, [true])).toHaveLength(1);
  });
});
