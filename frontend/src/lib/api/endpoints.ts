import { apiRequest } from './client';
import type {
  AccountUser,
  AnalyticsPayload,
  AuthResponse,
  CheckResult,
  ContractRecord,
  CreateMonitorPayload,
  HealthLiveData,
  HealthReadyData,
  IncidentRecord,
  LoginPayload,
  MonitorDetail,
  MonitorListItem,
  RegisterPayload,
  UpdateMonitorPayload,
} from './types';

function encodeId(id: string): string {
  return encodeURIComponent(id);
}

// --- Authentication ---

export function registerAccount(payload: RegisterPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    isProtected: false,
  });
}

export function loginAccount(payload: LoginPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
    isProtected: false,
  });
}

export function fetchCurrentUser(token: string, signal?: AbortSignal): Promise<AccountUser> {
  return apiRequest<AccountUser>('/auth/me', {
    method: 'GET',
    token,
    isProtected: true,
    signal,
  });
}

// --- Monitors CRUD & lifecycle ---

export function listMonitors(token: string, signal?: AbortSignal): Promise<MonitorListItem[]> {
  return apiRequest<MonitorListItem[]>('/monitors', {
    method: 'GET',
    token,
    isProtected: true,
    signal,
  });
}

export function getMonitorById(
  id: string,
  token: string,
  signal?: AbortSignal,
): Promise<MonitorDetail> {
  return apiRequest<MonitorDetail>(`/monitors/${encodeId(id)}`, {
    method: 'GET',
    token,
    isProtected: true,
    signal,
  });
}

export function createMonitor(
  payload: CreateMonitorPayload,
  token: string,
): Promise<MonitorDetail> {
  return apiRequest<MonitorDetail>('/monitors', {
    method: 'POST',
    token,
    isProtected: true,
    body: JSON.stringify(payload),
  });
}

export function updateMonitor(
  id: string,
  payload: UpdateMonitorPayload,
  token: string,
): Promise<MonitorDetail> {
  return apiRequest<MonitorDetail>(`/monitors/${encodeId(id)}`, {
    method: 'PATCH',
    token,
    isProtected: true,
    body: JSON.stringify(payload),
  });
}

export function archiveMonitor(
  id: string,
  token: string,
): Promise<MonitorDetail | { _id?: string; state?: string } | null> {
  return apiRequest<MonitorDetail | { _id?: string; state?: string } | null>(
    `/monitors/${encodeId(id)}`,
    {
      method: 'DELETE',
      token,
      isProtected: true,
    },
  );
}

export function activateMonitor(id: string, token: string): Promise<MonitorDetail> {
  return apiRequest<MonitorDetail>(`/monitors/${encodeId(id)}/activate`, {
    method: 'POST',
    token,
    isProtected: true,
  });
}

export function pauseMonitor(id: string, token: string): Promise<MonitorDetail> {
  return apiRequest<MonitorDetail>(`/monitors/${encodeId(id)}/pause`, {
    method: 'POST',
    token,
    isProtected: true,
  });
}

export function resumeMonitor(id: string, token: string): Promise<MonitorDetail> {
  return apiRequest<MonitorDetail>(`/monitors/${encodeId(id)}/resume`, {
    method: 'POST',
    token,
    isProtected: true,
  });
}

export function runMonitorCheck(id: string, token: string): Promise<CheckResult> {
  return apiRequest<CheckResult>(`/monitors/${encodeId(id)}/check`, {
    method: 'POST',
    token,
    isProtected: true,
  });
}

// --- Contracts ---

export function captureMonitorContract(id: string, token: string): Promise<ContractRecord> {
  return apiRequest<ContractRecord>(`/monitors/${encodeId(id)}/contracts/capture`, {
    method: 'POST',
    token,
    isProtected: true,
  });
}

export function listMonitorContracts(
  id: string,
  token: string,
  signal?: AbortSignal,
): Promise<ContractRecord[]> {
  return apiRequest<ContractRecord[]>(`/monitors/${encodeId(id)}/contracts`, {
    method: 'GET',
    token,
    isProtected: true,
    signal,
  });
}

export function getContractById(
  id: string,
  token: string,
  signal?: AbortSignal,
): Promise<ContractRecord> {
  return apiRequest<ContractRecord>(`/contracts/${encodeId(id)}`, {
    method: 'GET',
    token,
    isProtected: true,
    signal,
  });
}

export function approveContract(
  id: string,
  token: string,
): Promise<ContractRecord | { contract?: ContractRecord; monitor?: MonitorDetail }> {
  return apiRequest<ContractRecord | { contract?: ContractRecord; monitor?: MonitorDetail }>(
    `/contracts/${encodeId(id)}/approve`,
    {
      method: 'POST',
      token,
      isProtected: true,
    },
  );
}

// --- Check history ---

export function listMonitorChecks(
  id: string,
  limit: number,
  token: string,
  signal?: AbortSignal,
): Promise<CheckResult[]> {
  const safeLimit = Math.min(100, Math.max(1, Math.round(limit)));
  return apiRequest<CheckResult[]>(
    `/monitors/${encodeId(id)}/checks?limit=${safeLimit}`,
    {
      method: 'GET',
      token,
      isProtected: true,
      signal,
    },
  );
}

export function getCheckById(
  id: string,
  token: string,
  signal?: AbortSignal,
): Promise<CheckResult> {
  return apiRequest<CheckResult>(`/checks/${encodeId(id)}`, {
    method: 'GET',
    token,
    isProtected: true,
    signal,
  });
}

// --- Incidents ---

export function listIncidents(token: string, signal?: AbortSignal): Promise<IncidentRecord[]> {
  return apiRequest<IncidentRecord[]>('/incidents', {
    method: 'GET',
    token,
    isProtected: true,
    signal,
  });
}

export function listMonitorIncidents(
  id: string,
  token: string,
  signal?: AbortSignal,
): Promise<IncidentRecord[]> {
  return apiRequest<IncidentRecord[]>(`/monitors/${encodeId(id)}/incidents`, {
    method: 'GET',
    token,
    isProtected: true,
    signal,
  });
}

export function getIncidentById(
  id: string,
  token: string,
  signal?: AbortSignal,
): Promise<IncidentRecord> {
  return apiRequest<IncidentRecord>(`/incidents/${encodeId(id)}`, {
    method: 'GET',
    token,
    isProtected: true,
    signal,
  });
}

export function acknowledgeIncident(id: string, token: string): Promise<IncidentRecord> {
  return apiRequest<IncidentRecord>(`/incidents/${encodeId(id)}/acknowledge`, {
    method: 'POST',
    token,
    isProtected: true,
  });
}

// --- Analytics ---

export function fetchOverviewAnalytics(
  token: string,
  signal?: AbortSignal,
): Promise<AnalyticsPayload> {
  return apiRequest<AnalyticsPayload>('/analytics/overview', {
    method: 'GET',
    token,
    isProtected: true,
    signal,
  });
}

export function fetchMonitorAnalytics(
  id: string,
  token: string,
  signal?: AbortSignal,
): Promise<AnalyticsPayload> {
  return apiRequest<AnalyticsPayload>(`/monitors/${encodeId(id)}/analytics`, {
    method: 'GET',
    token,
    isProtected: true,
    signal,
  });
}

// --- Service health ---

export function fetchHealthLive(signal?: AbortSignal): Promise<HealthLiveData> {
  return apiRequest<HealthLiveData>('/health/live', {
    method: 'GET',
    isProtected: false,
    signal,
  });
}

export function fetchHealthReady(signal?: AbortSignal): Promise<HealthReadyData> {
  return apiRequest<HealthReadyData>('/health/ready', {
    method: 'GET',
    isProtected: false,
    signal,
  });
}
