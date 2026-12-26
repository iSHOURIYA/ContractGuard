import type { JsonSchema, JsonValue, Violation } from './types.js';

const pointer = (path: string, key: string): string => `${path}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`;
const hasOwn = (value: object, key: string): boolean => Object.prototype.hasOwnProperty.call(value, key);

function actualType(value: JsonValue): NonNullable<JsonSchema['type']> {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'object') return 'object';
  return typeof value as 'boolean' | 'number' | 'string';
}

function compareNode(schema: JsonSchema, actual: JsonValue, path: string): Violation[] {
  if (schema.anyOf) {
    const candidates = schema.anyOf.map((candidate) => compareNode(candidate, actual, path)).sort((left, right) => left.length - right.length);
    const best = candidates[0] ?? [];
    return best;
  }
  const expectedType = schema.type;
  const receivedType = actualType(actual);
  if (expectedType && expectedType !== receivedType) return [{ path, code: 'TYPE_CHANGED', severity: 'HIGH', expected: expectedType, actual: receivedType, breaking: true, message: `Expected ${expectedType} but received ${receivedType}` }];

  const violations: Violation[] = [];
  if (expectedType === 'object' && typeof actual === 'object' && actual !== null && !Array.isArray(actual)) {
    const properties = schema.properties ?? {};
    for (const key of schema.required ?? []) if (!hasOwn(actual, key)) violations.push({ path: pointer(path, key), code: 'FIELD_REMOVED', severity: 'HIGH', expected: properties[key], breaking: true, message: `Required field ${key} is missing` });
    for (const [key, observed] of Object.entries(actual)) {
      const expected = properties[key];
      if (!expected) violations.push({ path: pointer(path, key), code: 'FIELD_ADDED', severity: schema.additionalProperties === false ? 'MEDIUM' : 'LOW', actual: observed, breaking: schema.additionalProperties === false, message: `New field ${key} was observed` });
      else violations.push(...compareNode(expected, observed, pointer(path, key)));
    }
  }
  if (expectedType === 'array' && Array.isArray(actual) && schema.items) actual.forEach((item, index) => violations.push(...compareNode(schema.items as JsonSchema, item, pointer(path, String(index)))));
  return violations;
}

export function compareResponse(schema: JsonSchema, actual: JsonValue, maxViolations = 100): Violation[] {
  if (maxViolations < 1) return [];
  return compareNode(schema, actual, '').slice(0, maxViolations);
}
