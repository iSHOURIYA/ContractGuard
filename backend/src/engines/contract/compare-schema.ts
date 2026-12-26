import type { JsonSchema, JsonValue, Violation } from './types.js';

const pointer = (path: string, key: string): string => `${path}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`;

function actualType(value: JsonValue): NonNullable<JsonSchema['type']> {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'object') return 'object';
  return typeof value as 'boolean' | 'number' | 'string';
}

export function compareResponse(schema: JsonSchema, actual: JsonValue, maxViolations = 100): Violation[] {
  const violations: Violation[] = [];
  const add = (violation: Violation) => { if (violations.length < maxViolations) violations.push(violation); };

  function compare(currentSchema: JsonSchema, current: JsonValue, path: string): void {
    if (violations.length >= maxViolations) return;
    if (currentSchema.anyOf) {
      if (!currentSchema.anyOf.some((candidate) => candidate.type === actualType(current))) {
        add({ path, code: 'TYPE_CHANGED', severity: 'HIGH', expected: currentSchema.anyOf, actual: actualType(current), breaking: true, message: `Expected one of the approved types but received ${actualType(current)}` });
      }
      return;
    }
    const expectedType = currentSchema.type;
    const receivedType = actualType(current);
    if (expectedType && expectedType !== receivedType) {
      add({ path, code: 'TYPE_CHANGED', severity: 'HIGH', expected: expectedType, actual: receivedType, breaking: true, message: `Expected ${expectedType} but received ${receivedType}` });
      return;
    }
    if (expectedType === 'object' && typeof current === 'object' && current !== null && !Array.isArray(current)) {
      const properties = currentSchema.properties ?? {};
      const required = new Set(currentSchema.required ?? []);
      for (const key of required) {
        if (!(key in current)) add({ path: pointer(path, key), code: 'FIELD_REMOVED', severity: 'HIGH', expected: properties[key], breaking: true, message: `Required field ${key} is missing` });
      }
      for (const [key, observed] of Object.entries(current)) {
        const expected = properties[key];
        if (!expected) {
          add({ path: pointer(path, key), code: 'FIELD_ADDED', severity: 'LOW', actual: observed, breaking: false, message: `New field ${key} was observed` });
        } else compare(expected, observed, pointer(path, key));
      }
    }
    if (expectedType === 'array' && Array.isArray(current) && currentSchema.items) {
      current.forEach((item, index) => compare(currentSchema.items as JsonSchema, item, pointer(path, String(index))));
    }
  }

  compare(schema, actual, '');
  return violations;
}
