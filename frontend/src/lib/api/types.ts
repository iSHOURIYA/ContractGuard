import type { AssertionOperator } from '@/lib/assertions';

export type ApiSuccessEnvelope<T> = {
  success: true;
  data: T;
};

export type ApiErrorDetail = {
  path?: string | Array<string | number>;
  field?: string;
  message?: string;
  code?: string;
  [key: string]: unknown;
};

export type ApiErrorEnvelope = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[] | Record<string, unknown> | unknown;
  };
  requestId?: string;
};

/** Account user object returned by auth endpoints (uses `id`, NOT `_id`). */
export interface AccountUser {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: AccountUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export type KnownMonitorState = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
export type MonitorState = KnownMonitorState | (string & {});

export type KnownMonitorHealth = 'UNKNOWN' | 'HEALTHY' | 'DEGRADED' | 'FAILING';
export type MonitorHealth = KnownMonitorHealth | (string & {});

export interface MonitorRequestConfig {
  url: string;
  method: 'GET' | (string & {});
}

export interface MonitorPolicyConfig {
  intervalSeconds: number;
  timeoutMs: number;
  latencyThresholdMs: number;
  expectedStatusCode: number;
  failureThreshold: number;
  recoveryThreshold: number;
}

export interface MonitorAssertion {
  id: string;
  path: string;
  operator: AssertionOperator | (string & {});
  expected?: unknown;
}

/**
 * List item returned by GET /monitors.
 * Per API_DOCUMENTATION.md, the list response may omit fields present in detail/create responses.
 */
export interface MonitorListItem {
  _id: string;
  userId?: string;
  name: string;
  description?: string | null;
  request?: MonitorRequestConfig;
  config?: Partial<MonitorPolicyConfig>;
  assertions?: MonitorAssertion[];
  activeContractId?: string | null;
  state: MonitorState;
  health: MonitorHealth;
  consecutiveFailures?: number;
  consecutiveSuccesses?: number;
  lastCheckedAt?: string | null;
  nextRunAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

/** Full monitor object returned by POST /monitors and GET /monitors/:id. */
export interface MonitorDetail {
  _id: string;
  userId?: string;
  name: string;
  description?: string | null;
  request: MonitorRequestConfig;
  config: MonitorPolicyConfig;
  assertions: MonitorAssertion[];
  activeContractId: string | null;
  state: MonitorState;
  health: MonitorHealth;
  consecutiveFailures?: number;
  consecutiveSuccesses?: number;
  lastCheckedAt: string | null;
  nextRunAt: string | null;
  leaseUntil?: string | null;
  leaseToken?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMonitorPayload {
  name: string;
  description?: string;
  request: {
    url: string;
    method: 'GET';
  };
  config: MonitorPolicyConfig;
  assertions?: MonitorAssertion[];
}

export interface UpdateMonitorPayload {
  name?: string;
  description?: string;
  request?: {
    url?: string;
    method?: 'GET';
  };
  config?: Partial<MonitorPolicyConfig>;
  assertions?: MonitorAssertion[];
}

// --- Contracts ---

export type KnownContractStatus = 'DRAFT' | 'APPROVED' | 'SUPERSEDED';
export type ContractStatus = KnownContractStatus | (string & {});

export interface ContractRecord {
  _id?: string;
  id?: string;
  monitorId?: string;
  version?: number;
  status: ContractStatus;
  schema?: Record<string, unknown> | unknown;
  jsonSchema?: Record<string, unknown> | unknown;
  sourceHttpStatus?: number;
  capturedAt?: string;
  approvedAt?: string | null;
  supersededAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

// --- Check history & violations ---

export type KnownCheckOutcome = 'PASS' | 'WARNING' | 'FAIL' | 'ERROR';
export type CheckOutcome = KnownCheckOutcome | (string & {});

export type CheckTrigger = 'MANUAL' | 'SCHEDULED' | (string & {});

export interface CheckViolation {
  code?: string;
  type?: string;
  path?: string;
  pointer?: string;
  message?: string;
  expected?: unknown;
  observed?: unknown;
  actual?: unknown;
  severity?: string;
  ruleId?: string;
  [key: string]: unknown;
}

export interface CheckResult {
  _id?: string;
  id?: string;
  runId?: string;
  monitorId?: string;
  contractId?: string | null;
  contractVersion?: number | null;
  outcome: CheckOutcome;
  httpStatus?: number | null;
  latencyMs?: number | null;
  responseSizeBytes?: number | null;
  availabilityPassed?: boolean | null;
  contractPassed?: boolean | null;
  assertionsPassed?: boolean | null;
  latencyPassed?: boolean | null;
  violations?: CheckViolation[];
  errorMessage?: string | null;
  errorCode?: string | null;
  trigger?: CheckTrigger;
  checkedAt?: string;
  createdAt?: string;
  [key: string]: unknown;
}

// --- Incidents ---

export type KnownIncidentStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
export type IncidentStatus = KnownIncidentStatus | (string & {});

export interface IncidentRecord {
  _id?: string;
  id?: string;
  monitorId?: string;
  monitorName?: string;
  contractId?: string | null;
  contractVersion?: number | null;
  status: IncidentStatus;
  title?: string;
  summary?: string;
  message?: string;
  violationCode?: string;
  code?: string;
  path?: string;
  normalizedPath?: string;
  severity?: string;
  occurrenceCount?: number;
  occurrences?: number;
  firstSeenAt?: string;
  lastSeenAt?: string;
  openedAt?: string;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
}

// --- Analytics ---

export type AnalyticsPayload = Record<string, unknown>;

export interface NormalizedAnalytics {
  executedChecks: number | null;
  availabilityPct: number | null;
  contractCompliancePct: number | null;
  avgLatencyMs: number | null;
  p95LatencyMs: number | null;
  openIncidents: number | null;
  windowLabel: string | null;
  raw: AnalyticsPayload;
}

export interface HealthLiveData {
  status: string;
}

export interface HealthReadyData {
  status: string;
}
