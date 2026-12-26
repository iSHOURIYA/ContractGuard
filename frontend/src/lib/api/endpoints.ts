import { apiRequest } from './client';
import type {
  AccountUser,
  AuthResponse,
  CreateMonitorPayload,
  HealthLiveData,
  HealthReadyData,
  LoginPayload,
  MonitorDetail,
  MonitorListItem,
  RegisterPayload,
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

// --- Monitors ---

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
