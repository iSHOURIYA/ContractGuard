import type {
  AnalyticsPayload,
  CheckResult,
  ContractRecord,
  IncidentRecord,
  NormalizedAnalytics,
} from './types';

function asFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asNonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function pickNumber(obj: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    const val = asFiniteNumber(obj[key]);
    if (val !== null) return val;
  }
  return null;
}

function pickString(obj: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const val = asNonEmptyString(obj[key]);
    if (val !== null) return val;
  }
  return null;
}

export function getContractId(contract: ContractRecord): string {
  return contract._id ?? contract.id ?? '';
}

export function getContractSchema(contract: ContractRecord): unknown {
  if (contract.schema !== undefined) return contract.schema;
  if (contract.jsonSchema !== undefined) return contract.jsonSchema;
  return undefined;
}

export function getCheckId(check: CheckResult): string {
  return check._id ?? check.id ?? check.runId ?? '';
}

export function getCheckTimestamp(check: CheckResult): string | undefined {
  return check.checkedAt ?? check.createdAt;
}

export function getIncidentId(incident: IncidentRecord): string {
  return incident._id ?? incident.id ?? '';
}

export function getIncidentCode(incident: IncidentRecord): string | null {
  return pickString(incident, ['violationCode', 'code']);
}

export function getIncidentPath(incident: IncidentRecord): string | null {
  return pickString(incident, ['normalizedPath', 'path']);
}

export function getIncidentCount(incident: IncidentRecord): number | null {
  return pickNumber(incident, ['occurrenceCount', 'occurrences', 'repeatCount', 'count']);
}

export function getIncidentOpenedAt(incident: IncidentRecord): string | undefined {
  return incident.openedAt ?? incident.firstSeenAt ?? incident.createdAt;
}

export function getIncidentLastSeenAt(incident: IncidentRecord): string | undefined {
  return incident.lastSeenAt ?? incident.updatedAt ?? incident.createdAt;
}

/**
 * Defensively normalize analytics responses without inventing defaults.
 * Missing fields always remain `null` and render as "—".
 */
export function normalizeAnalytics(payload: AnalyticsPayload | undefined | null): NormalizedAnalytics {
  if (!payload || typeof payload !== 'object') {
    return {
      executedChecks: null,
      availabilityPct: null,
      contractCompliancePct: null,
      avgLatencyMs: null,
      p95LatencyMs: null,
      openIncidents: null,
      windowLabel: null,
      raw: {},
    };
  }

  const latencyObj =
    payload.latency && typeof payload.latency === 'object'
      ? (payload.latency as Record<string, unknown>)
      : null;

  const incidentsObj =
    payload.incidents && typeof payload.incidents === 'object'
      ? (payload.incidents as Record<string, unknown>)
      : null;

  const windowObj =
    payload.window && typeof payload.window === 'object'
      ? (payload.window as Record<string, unknown>)
      : null;

  const avgLatencyMs =
    pickNumber(payload, ['avgLatencyMs', 'averageLatencyMs', 'meanLatencyMs']) ??
    (latencyObj ? pickNumber(latencyObj, ['avgMs', 'averageMs', 'avg', 'meanMs']) : null);

  const p95LatencyMs =
    pickNumber(payload, ['p95LatencyMs', 'latencyP95Ms']) ??
    (latencyObj ? pickNumber(latencyObj, ['p95Ms', 'p95']) : null);

  const openIncidents =
    pickNumber(payload, ['openIncidents', 'openIncidentCount', 'activeIncidents']) ??
    (incidentsObj ? pickNumber(incidentsObj, ['open', 'openCount', 'active']) : null);

  const windowLabel =
    pickString(payload, ['windowLabel', 'period', 'range']) ??
    (windowObj
      ? pickString(windowObj, ['label', 'description']) ??
        (asFiniteNumber(windowObj.days) !== null ? `Last ${windowObj.days} days` : null)
      : null);

  return {
    executedChecks: pickNumber(payload, [
      'executedChecks',
      'totalChecks',
      'checksExecuted',
      'checkCount',
    ]),
    availabilityPct: pickNumber(payload, [
      'availabilityPercentage',
      'availabilityPercent',
      'availabilityPct',
      'availability',
      'sampledAvailabilityPercentage',
    ]),
    contractCompliancePct: pickNumber(payload, [
      'contractCompliancePercentage',
      'contractCompliancePercent',
      'contractCompliancePct',
      'compliancePercentage',
      'compliancePercent',
      'contractCompliance',
    ]),
    avgLatencyMs,
    p95LatencyMs,
    openIncidents,
    windowLabel,
    raw: payload,
  };
}
