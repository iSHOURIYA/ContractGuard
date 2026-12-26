export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
export interface JsonObject { [key: string]: JsonValue; }

export type JsonSchema = {
  $schema?: string;
  type?: 'null' | 'boolean' | 'number' | 'string' | 'array' | 'object';
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  additionalProperties?: boolean;
  anyOf?: JsonSchema[];
};

export type ViolationCode =
  | 'FIELD_REMOVED'
  | 'FIELD_ADDED'
  | 'TYPE_CHANGED'
  | 'ARRAY_ITEM_MISMATCH'
  | 'STATUS_MISMATCH'
  | 'ASSERTION_FAILED'
  | 'LATENCY_EXCEEDED'
  | 'INVALID_JSON'
  | 'REQUEST_TIMEOUT'
  | 'NETWORK_ERROR'
  | 'RESPONSE_TOO_LARGE';

export type CheckOutcome = 'PASS' | 'WARNING' | 'FAIL' | 'ERROR';

export interface Violation {
  path: string;
  code: ViolationCode;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  expected?: unknown;
  actual?: unknown;
  breaking: boolean;
  message: string;
}
