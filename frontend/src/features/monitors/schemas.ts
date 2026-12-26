import { z } from 'zod';
import {
  ASSERTION_OPERATORS,
  isValidJsonPointer,
  operatorRequiresExpected,
  parseExpectedValue,
  type AssertionOperator,
  type ExpectedValueType,
} from '@/lib/assertions';
import type { CreateMonitorPayload, MonitorAssertion } from '@/lib/api/types';

const EXPECTED_VALUE_TYPES: [ExpectedValueType, ...ExpectedValueType[]] = [
  'string',
  'number',
  'boolean',
  'null',
  'json',
];

export const assertionDraftSchema = z
  .object({
    id: z
      .string()
      .trim()
      .min(1, 'Assertion ID is required.')
      .max(100, 'Assertion ID must be 100 characters or fewer.'),
    path: z
      .string()
      .trim()
      .min(1, 'JSON Pointer path is required (e.g. /success).')
      .refine(isValidJsonPointer, {
        message: 'Use JSON Pointer syntax starting with / (e.g. /success or /users/0/email).',
      }),
    operator: z.enum(ASSERTION_OPERATORS),
    valueType: z.enum(EXPECTED_VALUE_TYPES),
    expectedRaw: z.string(),
  })
  .superRefine((row, ctx) => {
    if (!operatorRequiresExpected(row.operator as AssertionOperator)) {
      return;
    }
    const result = parseExpectedValue(
      row.expectedRaw,
      row.valueType,
      row.operator as AssertionOperator,
    );
    if (!result.ok) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expectedRaw'],
        message: result.message,
      });
    }
  });

export type AssertionDraft = z.infer<typeof assertionDraftSchema>;

const integerField = (label: string, min: number, max: number) =>
  z.coerce
    .number({ invalid_type_error: `${label} must be a whole number.` })
    .finite(`${label} must be a finite number.`)
    .int(`${label} must be an integer.`)
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} must be at most ${max}.`);

export const createMonitorFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Monitor name is required.')
      .max(150, 'Monitor name must be 150 characters or fewer.'),
    description: z
      .string()
      .max(1000, 'Description must be 1000 characters or fewer.')
      .optional(),
    request: z.object({
      url: z
        .string()
        .trim()
        .min(1, 'Endpoint URL is required.')
        .refine(
          (val) => {
            try {
              const parsed = new URL(val);
              return parsed.protocol === 'http:' || parsed.protocol === 'https:';
            } catch {
              return false;
            }
          },
          {
            message: 'Enter a valid URL starting with http:// or https://.',
          },
        ),
      method: z.literal('GET'),
    }),
    config: z.object({
      intervalSeconds: integerField('Interval', 30, 86400),
      timeoutMs: integerField('Timeout', 100, 120000),
      latencyThresholdMs: integerField('Latency threshold', 1, 120000),
      expectedStatusCode: integerField('Expected status code', 100, 599),
      failureThreshold: integerField('Failure threshold', 1, 100),
      recoveryThreshold: integerField('Recovery threshold', 1, 100),
    }),
    assertions: z
      .array(assertionDraftSchema)
      .max(50, 'A monitor can have at most 50 assertions.'),
  })
  .superRefine((values, ctx) => {
    const seen = new Map<string, number>();
    values.assertions.forEach((row, index) => {
      const id = row.id.trim();
      if (!id) return;
      const firstIndex = seen.get(id);
      if (firstIndex !== undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['assertions', index, 'id'],
          message: `Duplicate assertion ID "${id}". Each rule must have a unique ID.`,
        });
      } else {
        seen.set(id, index);
      }
    });
  });

export type CreateMonitorFormValues = z.infer<typeof createMonitorFormSchema>;

export const DEFAULT_CREATE_MONITOR_VALUES: CreateMonitorFormValues = {
  name: '',
  description: '',
  request: {
    url: '',
    method: 'GET',
  },
  config: {
    intervalSeconds: 60,
    timeoutMs: 5000,
    latencyThresholdMs: 1500,
    expectedStatusCode: 200,
    failureThreshold: 2,
    recoveryThreshold: 2,
  },
  assertions: [],
};

export function toCreateMonitorPayload(
  values: CreateMonitorFormValues,
): CreateMonitorPayload {
  const description = values.description?.trim();
  const assertions: MonitorAssertion[] = values.assertions.map((row) => {
    const base: MonitorAssertion = {
      id: row.id.trim(),
      path: row.path.trim(),
      operator: row.operator,
    };

    if (operatorRequiresExpected(row.operator as AssertionOperator)) {
      const parsed = parseExpectedValue(
        row.expectedRaw,
        row.valueType,
        row.operator as AssertionOperator,
      );
      if (parsed.ok) {
        base.expected = parsed.value;
      }
    }
    return base;
  });

  return {
    name: values.name.trim(),
    ...(description ? { description } : {}),
    request: {
      url: values.request.url.trim(),
      method: 'GET',
    },
    config: {
      intervalSeconds: values.config.intervalSeconds,
      timeoutMs: values.config.timeoutMs,
      latencyThresholdMs: values.config.latencyThresholdMs,
      expectedStatusCode: values.config.expectedStatusCode,
      failureThreshold: values.config.failureThreshold,
      recoveryThreshold: values.config.recoveryThreshold,
    },
    assertions,
  };
}
