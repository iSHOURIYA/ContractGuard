import type { JsonValue } from '../contract/types.js';

export type AssertionOperator = 'EXISTS' | 'EQUALS' | 'NOT_EQUALS' | 'GREATER_THAN' | 'LESS_THAN' | 'GREATER_THAN_OR_EQUAL' | 'LESS_THAN_OR_EQUAL' | 'CONTAINS' | 'IN';
export interface Assertion { id: string; path: string; operator: AssertionOperator; expected?: JsonValue; }
export interface AssertionResult { assertion: Assertion; passed: boolean; message: string; }

function readPointer(value: JsonValue, path: string): { exists: boolean; value?: JsonValue } {
  if (!path || path === '/') return { exists: true, value };
  let current: JsonValue = value;
  for (const segment of path.split('/').slice(1).map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'))) {
    if (Array.isArray(current)) {
      const index = Number(segment);
      if (!Number.isInteger(index) || index < 0 || index >= current.length) return { exists: false };
      current = current[index] as JsonValue;
    } else if (typeof current === 'object' && current !== null && segment in current) {
      current = current[segment] as JsonValue;
    } else return { exists: false };
  }
  return { exists: true, value: current };
}

export function evaluateAssertion(root: JsonValue, assertion: Assertion): AssertionResult {
  const found = readPointer(root, assertion.path);
  const actual = found.value;
  let passed = false;
  switch (assertion.operator) {
    case 'EXISTS': passed = found.exists; break;
    case 'EQUALS': passed = found.exists && actual === assertion.expected; break;
    case 'NOT_EQUALS': passed = found.exists && actual !== assertion.expected; break;
    case 'GREATER_THAN': passed = found.exists && typeof actual === 'number' && typeof assertion.expected === 'number' && actual > assertion.expected; break;
    case 'LESS_THAN': passed = found.exists && typeof actual === 'number' && typeof assertion.expected === 'number' && actual < assertion.expected; break;
    case 'GREATER_THAN_OR_EQUAL': passed = found.exists && typeof actual === 'number' && typeof assertion.expected === 'number' && actual >= assertion.expected; break;
    case 'LESS_THAN_OR_EQUAL': passed = found.exists && typeof actual === 'number' && typeof assertion.expected === 'number' && actual <= assertion.expected; break;
    case 'CONTAINS': passed = typeof actual === 'string' && typeof assertion.expected === 'string' ? actual.includes(assertion.expected) : Array.isArray(actual) && assertion.expected !== undefined && actual.includes(assertion.expected); break;
    case 'IN': passed = Array.isArray(assertion.expected) && found.exists && assertion.expected.includes(actual as JsonValue); break;
  }
  return { assertion, passed, message: passed ? 'Assertion passed' : `Assertion ${assertion.id} failed at ${assertion.path}` };
}

export function evaluateAssertions(root: JsonValue, assertions: Assertion[]): AssertionResult[] {
  return assertions.map((assertion) => evaluateAssertion(root, assertion));
}
