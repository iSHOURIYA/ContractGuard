export const ASSERTION_OPERATORS = [
  'EXISTS',
  'EQUALS',
  'NOT_EQUALS',
  'GREATER_THAN',
  'LESS_THAN',
  'GREATER_THAN_OR_EQUAL',
  'LESS_THAN_OR_EQUAL',
  'CONTAINS',
  'IN',
] as const;

export type AssertionOperator = (typeof ASSERTION_OPERATORS)[number];

export const OPERATOR_LABELS: Record<AssertionOperator, string> = {
  EXISTS: 'Exists',
  EQUALS: 'Equals',
  NOT_EQUALS: 'Not equals',
  GREATER_THAN: 'Greater than',
  LESS_THAN: 'Less than',
  GREATER_THAN_OR_EQUAL: 'Greater than or equal',
  LESS_THAN_OR_EQUAL: 'Less than or equal',
  CONTAINS: 'Contains',
  IN: 'In list',
};

export const OPERATOR_SYMBOLS: Record<AssertionOperator, string> = {
  EXISTS: 'exists',
  EQUALS: '==',
  NOT_EQUALS: '!=',
  GREATER_THAN: '>',
  LESS_THAN: '<',
  GREATER_THAN_OR_EQUAL: '>=',
  LESS_THAN_OR_EQUAL: '<=',
  CONTAINS: 'contains',
  IN: 'in',
};

export type ExpectedValueType = 'string' | 'number' | 'boolean' | 'null' | 'json';

export function operatorRequiresExpected(operator: AssertionOperator): boolean {
  return operator !== 'EXISTS';
}

export function isValidJsonPointer(pointer: string): boolean {
  if (!pointer.startsWith('/')) return false;
  // Per RFC 6901, `~` must only be followed by `0` or `1`.
  if (/~(?![01])/.test(pointer)) return false;
  return true;
}

export function parseExpectedValue(
  raw: string,
  valueType: ExpectedValueType,
  operator: AssertionOperator,
): { ok: true; value: unknown } | { ok: false; message: string } {
  if (operator === 'EXISTS') {
    return { ok: true, value: undefined };
  }

  if (operator === 'IN') {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return { ok: false, message: 'Enter a valid JSON array, e.g. ["ok", "healthy"].' };
      }
      return { ok: true, value: parsed };
    } catch {
      return { ok: false, message: 'Enter a valid JSON array, e.g. ["ok", "healthy"].' };
    }
  }

  switch (valueType) {
    case 'string':
      return { ok: true, value: raw };
    case 'number': {
      const trimmed = raw.trim();
      if (!trimmed) {
        return { ok: false, message: 'Enter a numeric value.' };
      }
      const num = Number(trimmed);
      if (!Number.isFinite(num)) {
        return { ok: false, message: 'Enter a valid finite number.' };
      }
      return { ok: true, value: num };
    }
    case 'boolean': {
      if (raw === 'true') return { ok: true, value: true };
      if (raw === 'false') return { ok: true, value: false };
      return { ok: false, message: 'Select true or false.' };
    }
    case 'null':
      return { ok: true, value: null };
    case 'json': {
      try {
        const parsed: unknown = JSON.parse(raw);
        return { ok: true, value: parsed };
      } catch {
        return { ok: false, message: 'Enter valid JSON (e.g. true, 42, "ok", ["a"], {"k":"v"}).' };
      }
    }
  }
}

export function formatExpectedValue(value: unknown): string {
  if (value === undefined) return '—';
  if (typeof value === 'string') return JSON.stringify(value);
  if (value === null) return 'null';
  if (typeof value === 'boolean' || typeof value === 'number') return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function detectExpectedValueType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

export function describeAssertionRule(
  path: string,
  operator: string,
  expected: unknown,
): string {
  const safePath = path.trim() || '<path>';
  if (operator === 'EXISTS') {
    return `${safePath} must exist in the JSON response`;
  }
  const op =
    operator in OPERATOR_LABELS
      ? OPERATOR_LABELS[operator as AssertionOperator].toLowerCase()
      : operator.toLowerCase().replace(/_/g, ' ');
  return `${safePath} ${op} ${formatExpectedValue(expected)}`;
}

export function slugifyAssertionId(path: string, index: number): string {
  const cleaned = path
    .trim()
    .replace(/^\/+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || `rule-${index + 1}`;
}
