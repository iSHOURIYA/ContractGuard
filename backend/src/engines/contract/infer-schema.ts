import type { JsonSchema, JsonValue } from './types.js';

export interface InferenceOptions {
  maxDepth?: number;
}

const defaultMaxDepth = 32;

function valueType(value: JsonValue): NonNullable<JsonSchema['type']> {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'object') return 'object';
  return typeof value as 'boolean' | 'number' | 'string';
}

export function inferSchema(value: JsonValue, options: InferenceOptions = {}): JsonSchema {
  const maxDepth = options.maxDepth ?? defaultMaxDepth;

  function infer(current: JsonValue, depth: number): JsonSchema {
    if (depth > maxDepth) throw new RangeError(`JSON exceeds maximum inference depth of ${maxDepth}`);
    const type = valueType(current);
    if (type === 'object' && typeof current === 'object' && current !== null && !Array.isArray(current)) {
      const properties: Record<string, JsonSchema> = {};
      for (const [key, child] of Object.entries(current)) properties[key] = infer(child, depth + 1);
      return { type, properties, required: Object.keys(properties), additionalProperties: true };
    }
    if (type === 'array' && Array.isArray(current)) {
      const items = current.length === 0 ? {} : mergeSchemas(current.map((item) => infer(item, depth + 1)));
      return { type, items };
    }
    return { type };
  }

  return infer(value, 0);
}

function mergeSchemas(schemas: JsonSchema[]): JsonSchema {
  const types = [...new Set(schemas.map((schema) => schema.type).filter((type): type is NonNullable<JsonSchema['type']> => Boolean(type)))];
  if (types.length === 1) return schemas[0] ?? {};
  return { anyOf: schemas };
}
