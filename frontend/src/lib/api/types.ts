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

export interface HealthLiveData {
  status: string;
}

export interface HealthReadyData {
  status: string;
}
