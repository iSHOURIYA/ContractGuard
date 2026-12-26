import { Plus, Trash2 } from 'lucide-react';
import {
  Controller,
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
} from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import {
  ASSERTION_OPERATORS,
  OPERATOR_LABELS,
  describeAssertionRule,
  operatorRequiresExpected,
  parseExpectedValue,
  slugifyAssertionId,
  type AssertionOperator,
  type ExpectedValueType,
} from '@/lib/assertions';
import type { CreateMonitorFormValues } from './schemas';

interface AssertionEditorProps {
  control: Control<CreateMonitorFormValues>;
  errors: FieldErrors<CreateMonitorFormValues>;
  setValue: UseFormSetValue<CreateMonitorFormValues>;
}

const VALUE_TYPE_OPTIONS: Array<{ value: ExpectedValueType; label: string }> = [
  { value: 'boolean', label: 'Boolean' },
  { value: 'string', label: 'String' },
  { value: 'number', label: 'Number' },
  { value: 'null', label: 'Null' },
  { value: 'json', label: 'JSON / Array' },
];

const MAX_ASSERTIONS = 50;

function generateUniqueId(existingIds: string[], basePath: string, index: number): string {
  const base = slugifyAssertionId(basePath, index);
  const taken = new Set(existingIds.map((id) => id.trim()));
  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

export function AssertionEditor({ control, errors, setValue }: AssertionEditorProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'assertions',
  });

  const watchedAssertions = useWatch({ control, name: 'assertions' }) ?? [];

  const handleAddRule = () => {
    if (fields.length >= MAX_ASSERTIONS) return;
    const existingIds = watchedAssertions.map((r) => r?.id ?? '');
    const id = generateUniqueId(existingIds, '', fields.length);
    append({
      id,
      path: '',
      operator: 'EQUALS',
      valueType: 'boolean',
      expectedRaw: 'true',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-[12.5px] text-text-faint leading-relaxed">
          Rules are saved as configuration only (max {MAX_ASSERTIONS}). ContractGuard does not evaluate assertions in the browser.
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleAddRule}
          disabled={fields.length >= MAX_ASSERTIONS}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add assertion</span>
        </Button>
      </div>

      {typeof errors.assertions?.message === 'string' && (
        <p className="text-[12.5px] text-critical">{errors.assertions.message}</p>
      )}

      {fields.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border-subtle bg-canvas/50 px-5 py-8 text-center space-y-2.5">
          <p className="text-[13.5px] font-medium text-text-primary">
            No assertions configured
          </p>
          <p className="text-[12.5px] text-text-faint max-w-md mx-auto">
            Add optional JSON Pointer rules such as{' '}
            <code className="font-mono text-text-muted">/success</code> equals{' '}
            <code className="font-mono text-text-muted">true</code> or{' '}
            <code className="font-mono text-text-muted">/users/0/email</code> exists.
          </p>
          <div className="pt-1">
            <Button type="button" variant="outline" size="sm" onClick={handleAddRule}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add first rule</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {fields.map((field, index) => {
            const row = watchedAssertions[index];
            const operator = (row?.operator ?? 'EQUALS') as AssertionOperator;
            const valueType = (row?.valueType ?? 'string') as ExpectedValueType;
            const expectedRaw = row?.expectedRaw ?? '';
            const requiresExpected = operatorRequiresExpected(operator);
            const rowErrors = errors.assertions?.[index];

            // Compute human-readable summary preview using parsed typed value.
            const previewParsed = requiresExpected
              ? parseExpectedValue(expectedRaw, valueType, operator)
              : { ok: true as const, value: undefined };
            const summaryText = describeAssertionRule(
              row?.path ?? '',
              operator,
              previewParsed.ok ? previewParsed.value : expectedRaw,
            );

            return (
              <div
                key={field.id}
                className="rounded-lg border border-border-subtle bg-canvas/70 p-4 space-y-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11.5px] text-text-faint">
                    Rule {index + 1} of {fields.length}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => remove(index)}
                    className="h-7 px-2 text-text-muted hover:text-critical hover:bg-critical/10"
                    aria-label={`Remove assertion rule ${index + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </Button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.5fr_1.2fr]">
                  {/* Rule ID */}
                  <div className="space-y-1.5">
                    <Label htmlFor={`assertion-${index}-id`} required>
                      Rule ID
                    </Label>
                    <Controller
                      control={control}
                      name={`assertions.${index}.id`}
                      render={({ field: idField }) => (
                        <Input
                          id={`assertion-${index}-id`}
                          monospace
                          placeholder="success-is-true"
                          hasError={Boolean(rowErrors?.id)}
                          {...idField}
                        />
                      )}
                    />
                    {rowErrors?.id && (
                      <p className="text-[12px] text-critical">{rowErrors.id.message}</p>
                    )}
                  </div>

                  {/* JSON Pointer path */}
                  <div className="space-y-1.5">
                    <Label htmlFor={`assertion-${index}-path`} required>
                      JSON Pointer path
                    </Label>
                    <Controller
                      control={control}
                      name={`assertions.${index}.path`}
                      render={({ field: pathField }) => (
                        <Input
                          id={`assertion-${index}-path`}
                          monospace
                          placeholder="/success"
                          hasError={Boolean(rowErrors?.path)}
                          {...pathField}
                          onBlur={() => {
                            pathField.onBlur();
                            // If rule ID is still a default placeholder, offer a clean slug.
                            const currentId = watchedAssertions[index]?.id ?? '';
                            if (/^rule-\d+$/.test(currentId.trim()) && pathField.value.trim()) {
                              const otherIds = watchedAssertions
                                .filter((_, i) => i !== index)
                                .map((r) => r?.id ?? '');
                              setValue(
                                `assertions.${index}.id`,
                                generateUniqueId(otherIds, pathField.value, index),
                                { shouldValidate: true },
                              );
                            }
                          }}
                        />
                      )}
                    />
                    {rowErrors?.path && (
                      <p className="text-[12px] text-critical">{rowErrors.path.message}</p>
                    )}
                  </div>

                  {/* Operator */}
                  <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                    <Label htmlFor={`assertion-${index}-operator`} required>
                      Operator
                    </Label>
                    <Controller
                      control={control}
                      name={`assertions.${index}.operator`}
                      render={({ field: opField }) => (
                        <Select
                          value={opField.value}
                          onValueChange={(nextOp) => {
                            opField.onChange(nextOp);
                            if (nextOp === 'IN') {
                              setValue(`assertions.${index}.valueType`, 'json');
                              if (!expectedRaw.trim().startsWith('[')) {
                                setValue(`assertions.${index}.expectedRaw`, '["ok"]');
                              }
                            } else if (
                              nextOp === 'GREATER_THAN' ||
                              nextOp === 'LESS_THAN' ||
                              nextOp === 'GREATER_THAN_OR_EQUAL' ||
                              nextOp === 'LESS_THAN_OR_EQUAL'
                            ) {
                              if (valueType === 'boolean' || valueType === 'null') {
                                setValue(`assertions.${index}.valueType`, 'number');
                                setValue(`assertions.${index}.expectedRaw`, '0');
                              }
                            }
                          }}
                        >
                          <SelectTrigger id={`assertion-${index}-operator`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ASSERTION_OPERATORS.map((op) => (
                              <SelectItem key={op} value={op}>
                                {OPERATOR_LABELS[op]} ({op})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>

                {/* Typed Expected value (hidden & omitted for EXISTS) */}
                {requiresExpected && (
                  <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
                    <div className="space-y-1.5">
                      <Label htmlFor={`assertion-${index}-type`}>Value type</Label>
                      <Controller
                        control={control}
                        name={`assertions.${index}.valueType`}
                        render={({ field: typeField }) => (
                          <Select
                            value={operator === 'IN' ? 'json' : typeField.value}
                            disabled={operator === 'IN'}
                            onValueChange={(nextType) => {
                              const typed = nextType as ExpectedValueType;
                              typeField.onChange(typed);
                              if (typed === 'boolean') {
                                setValue(`assertions.${index}.expectedRaw`, 'true', {
                                  shouldValidate: true,
                                });
                              } else if (typed === 'null') {
                                setValue(`assertions.${index}.expectedRaw`, 'null', {
                                  shouldValidate: true,
                                });
                              } else if (typed === 'number') {
                                setValue(`assertions.${index}.expectedRaw`, '', {
                                  shouldValidate: false,
                                });
                              } else if (typed === 'json') {
                                setValue(
                                  `assertions.${index}.expectedRaw`,
                                  operator === 'IN' ? '["ok"]' : '{}',
                                  { shouldValidate: false },
                                );
                              } else {
                                setValue(`assertions.${index}.expectedRaw`, '', {
                                  shouldValidate: false,
                                });
                              }
                            }}
                          >
                            <SelectTrigger id={`assertion-${index}-type`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {VALUE_TYPE_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={`assertion-${index}-expected`} required>
                        {operator === 'IN' ? 'Expected JSON array' : 'Expected value'}
                      </Label>

                      {operator !== 'IN' && valueType === 'boolean' ? (
                        <Controller
                          control={control}
                          name={`assertions.${index}.expectedRaw`}
                          render={({ field: valField }) => (
                            <Select value={valField.value} onValueChange={valField.onChange}>
                              <SelectTrigger id={`assertion-${index}-expected`}>
                                <SelectValue placeholder="Select boolean" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="true">true (boolean)</SelectItem>
                                <SelectItem value="false">false (boolean)</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        />
                      ) : operator !== 'IN' && valueType === 'null' ? (
                        <Input
                          id={`assertion-${index}-expected`}
                          value="null"
                          disabled
                          monospace
                          aria-readonly="true"
                        />
                      ) : (
                        <Controller
                          control={control}
                          name={`assertions.${index}.expectedRaw`}
                          render={({ field: valField }) => (
                            <Input
                              id={`assertion-${index}-expected`}
                              monospace={valueType !== 'string'}
                              type={valueType === 'number' ? 'text' : 'text'}
                              inputMode={valueType === 'number' ? 'decimal' : undefined}
                              placeholder={
                                operator === 'IN'
                                  ? '["ok", "healthy"]'
                                  : valueType === 'number'
                                    ? 'e.g. 200 or 99.5'
                                    : valueType === 'json'
                                      ? '{"status":"ok"}'
                                      : 'Expected string value'
                              }
                              hasError={Boolean(rowErrors?.expectedRaw)}
                              {...valField}
                            />
                          )}
                        />
                      )}

                      {rowErrors?.expectedRaw && (
                        <p className="text-[12px] text-critical">
                          {rowErrors.expectedRaw.message}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Human-readable rule summary */}
                <div className="rounded-md border border-border-subtle/70 bg-surface/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <span className="text-text-muted">
                    Summary:{' '}
                    <span className="font-mono text-text-primary">{summaryText}</span>
                  </span>
                  {requiresExpected && (
                    <span className="font-mono text-[11px] text-text-faint">
                      type: {operator === 'IN' ? 'array' : valueType}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
