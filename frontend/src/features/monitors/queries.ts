import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import {
  acknowledgeIncident,
  activateMonitor,
  approveContract,
  archiveMonitor,
  captureMonitorContract,
  createMonitor,
  fetchHealthLive,
  fetchHealthReady,
  fetchMonitorAnalytics,
  fetchOverviewAnalytics,
  getCheckById,
  getContractById,
  getIncidentById,
  getMonitorById,
  listIncidents,
  listMonitorChecks,
  listMonitorContracts,
  listMonitorIncidents,
  listMonitors,
  pauseMonitor,
  resumeMonitor,
  runMonitorCheck,
  updateMonitor,
} from '@/lib/api/endpoints';
import { isApiError } from '@/lib/api/errors';
import type {
  CreateMonitorPayload,
  MonitorDetail,
  UpdateMonitorPayload,
} from '@/lib/api/types';

export const monitorKeys = {
  all: ['monitors'] as const,
  list: () => [...monitorKeys.all, 'list'] as const,
  detail: (id: string) => [...monitorKeys.all, 'detail', id] as const,
  contracts: (id: string) => [...monitorKeys.all, 'contracts', id] as const,
  checks: (id: string, limit: number) => [...monitorKeys.all, 'checks', id, limit] as const,
  checksRoot: (id: string) => [...monitorKeys.all, 'checks', id] as const,
  incidents: (id: string) => [...monitorKeys.all, 'incidents', id] as const,
  analytics: (id: string) => [...monitorKeys.all, 'analytics', id] as const,
};

export const contractKeys = {
  detail: (id: string) => ['contracts', 'detail', id] as const,
};

export const checkKeys = {
  detail: (id: string) => ['checks', 'detail', id] as const,
};

export const incidentKeys = {
  all: ['incidents'] as const,
  list: () => [...incidentKeys.all, 'list'] as const,
  detail: (id: string) => [...incidentKeys.all, 'detail', id] as const,
};

export const analyticsKeys = {
  overview: ['analytics', 'overview'] as const,
};

export const healthKeys = {
  live: ['health', 'live'] as const,
  ready: ['health', 'ready'] as const,
};

function shouldRetryRequest(failureCount: number, error: unknown): boolean {
  if (isApiError(error)) {
    // Do not retry client errors (4xx) or explicit auth failures.
    if (error.status >= 400 && error.status < 500) {
      return false;
    }
  }
  return failureCount < 1;
}

// --- Monitors CRUD & lifecycle ---

export function useMonitorsQuery() {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: monitorKeys.list(),
    queryFn: ({ signal }) => {
      if (!token) throw new Error('Authentication required.');
      return listMonitors(token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token),
    staleTime: 30_000,
    retry: shouldRetryRequest,
  });
}

export function useMonitorDetailQuery(id: string | undefined) {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: monitorKeys.detail(id ?? ''),
    queryFn: ({ signal }) => {
      if (!token || !id) throw new Error('Monitor ID and authentication are required.');
      return getMonitorById(id, token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token) && Boolean(id),
    staleTime: 30_000,
    retry: shouldRetryRequest,
  });
}

export function useCreateMonitorMutation() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateMonitorPayload) => {
      if (!token) throw new Error('Authentication required.');
      return createMonitor(payload, token);
    },
    onSuccess: (created: MonitorDetail) => {
      queryClient.setQueryData(monitorKeys.detail(created._id), created);
      void queryClient.invalidateQueries({ queryKey: monitorKeys.list() });
    },
  });
}

export function useUpdateMonitorMutation(id: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateMonitorPayload) => {
      if (!token) throw new Error('Authentication required.');
      return updateMonitor(id, payload, token);
    },
    onSuccess: (updated: MonitorDetail) => {
      queryClient.setQueryData(monitorKeys.detail(id), updated);
      void queryClient.invalidateQueries({ queryKey: monitorKeys.list() });
    },
  });
}

export function useArchiveMonitorMutation() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => {
      if (!token) throw new Error('Authentication required.');
      return archiveMonitor(id, token);
    },
    onSuccess: (_data, id) => {
      void queryClient.invalidateQueries({ queryKey: monitorKeys.list() });
      void queryClient.invalidateQueries({ queryKey: monitorKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: analyticsKeys.overview });
    },
  });
}

export function useActivateMonitorMutation(id: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => {
      if (!token) throw new Error('Authentication required.');
      return activateMonitor(id, token);
    },
    onSuccess: (updated) => {
      if (updated && updated._id) {
        queryClient.setQueryData(monitorKeys.detail(id), updated);
      } else {
        void queryClient.invalidateQueries({ queryKey: monitorKeys.detail(id) });
      }
      void queryClient.invalidateQueries({ queryKey: monitorKeys.list() });
    },
  });
}

export function usePauseMonitorMutation(id: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => {
      if (!token) throw new Error('Authentication required.');
      return pauseMonitor(id, token);
    },
    onSuccess: (updated) => {
      if (updated && updated._id) {
        queryClient.setQueryData(monitorKeys.detail(id), updated);
      } else {
        void queryClient.invalidateQueries({ queryKey: monitorKeys.detail(id) });
      }
      void queryClient.invalidateQueries({ queryKey: monitorKeys.list() });
    },
  });
}

export function useResumeMonitorMutation(id: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => {
      if (!token) throw new Error('Authentication required.');
      return resumeMonitor(id, token);
    },
    onSuccess: (updated) => {
      if (updated && updated._id) {
        queryClient.setQueryData(monitorKeys.detail(id), updated);
      } else {
        void queryClient.invalidateQueries({ queryKey: monitorKeys.detail(id) });
      }
      void queryClient.invalidateQueries({ queryKey: monitorKeys.list() });
    },
  });
}

export function useRunCheckMutation(id: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => {
      if (!token) throw new Error('Authentication required.');
      return runMonitorCheck(id, token);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: monitorKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: monitorKeys.list() });
      void queryClient.invalidateQueries({ queryKey: monitorKeys.checksRoot(id) });
      void queryClient.invalidateQueries({ queryKey: monitorKeys.incidents(id) });
      void queryClient.invalidateQueries({ queryKey: monitorKeys.analytics(id) });
      void queryClient.invalidateQueries({ queryKey: incidentKeys.list() });
      void queryClient.invalidateQueries({ queryKey: analyticsKeys.overview });
    },
  });
}

// --- Contracts ---

export function useMonitorContractsQuery(id: string | undefined, enabled = true) {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: monitorKeys.contracts(id ?? ''),
    queryFn: ({ signal }) => {
      if (!token || !id) throw new Error('Monitor ID and authentication are required.');
      return listMonitorContracts(id, token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token) && Boolean(id) && enabled,
    staleTime: 20_000,
    retry: shouldRetryRequest,
  });
}

export function useContractDetailQuery(id: string | undefined, enabled = true) {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: contractKeys.detail(id ?? ''),
    queryFn: ({ signal }) => {
      if (!token || !id) throw new Error('Contract ID and authentication are required.');
      return getContractById(id, token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token) && Boolean(id) && enabled,
    staleTime: 60_000,
    retry: shouldRetryRequest,
  });
}

export function useCaptureContractMutation(monitorId: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => {
      if (!token) throw new Error('Authentication required.');
      return captureMonitorContract(monitorId, token);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: monitorKeys.contracts(monitorId) });
      void queryClient.invalidateQueries({ queryKey: monitorKeys.detail(monitorId) });
    },
  });
}

export function useApproveContractMutation(monitorId: string) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (contractId: string) => {
      if (!token) throw new Error('Authentication required.');
      return approveContract(contractId, token);
    },
    onSuccess: (_data, contractId) => {
      void queryClient.invalidateQueries({ queryKey: monitorKeys.contracts(monitorId) });
      void queryClient.invalidateQueries({ queryKey: monitorKeys.detail(monitorId) });
      void queryClient.invalidateQueries({ queryKey: monitorKeys.list() });
      void queryClient.invalidateQueries({ queryKey: contractKeys.detail(contractId) });
    },
  });
}

// --- Checks ---

export function useMonitorChecksQuery(
  id: string | undefined,
  limit = 50,
  enabled = true,
) {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: monitorKeys.checks(id ?? '', limit),
    queryFn: ({ signal }) => {
      if (!token || !id) throw new Error('Monitor ID and authentication are required.');
      return listMonitorChecks(id, limit, token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token) && Boolean(id) && enabled,
    staleTime: 15_000,
    retry: shouldRetryRequest,
  });
}

export function useCheckDetailQuery(id: string | undefined) {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: checkKeys.detail(id ?? ''),
    queryFn: ({ signal }) => {
      if (!token || !id) throw new Error('Check ID and authentication are required.');
      return getCheckById(id, token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token) && Boolean(id),
    staleTime: 60_000,
    retry: shouldRetryRequest,
  });
}

// --- Incidents ---

export function useIncidentsQuery(enabled = true) {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: incidentKeys.list(),
    queryFn: ({ signal }) => {
      if (!token) throw new Error('Authentication required.');
      return listIncidents(token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token) && enabled,
    staleTime: 20_000,
    retry: shouldRetryRequest,
  });
}

export function useMonitorIncidentsQuery(id: string | undefined, enabled = true) {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: monitorKeys.incidents(id ?? ''),
    queryFn: ({ signal }) => {
      if (!token || !id) throw new Error('Monitor ID and authentication are required.');
      return listMonitorIncidents(id, token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token) && Boolean(id) && enabled,
    staleTime: 20_000,
    retry: shouldRetryRequest,
  });
}

export function useIncidentDetailQuery(id: string | undefined) {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: incidentKeys.detail(id ?? ''),
    queryFn: ({ signal }) => {
      if (!token || !id) throw new Error('Incident ID and authentication are required.');
      return getIncidentById(id, token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token) && Boolean(id),
    staleTime: 20_000,
    retry: shouldRetryRequest,
  });
}

export function useAcknowledgeIncidentMutation() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (incidentId: string) => {
      if (!token) throw new Error('Authentication required.');
      return acknowledgeIncident(incidentId, token);
    },
    onSuccess: (updated, incidentId) => {
      if (updated) {
        queryClient.setQueryData(incidentKeys.detail(incidentId), updated);
      }
      void queryClient.invalidateQueries({ queryKey: incidentKeys.list() });
      void queryClient.invalidateQueries({ queryKey: incidentKeys.detail(incidentId) });
      void queryClient.invalidateQueries({ queryKey: analyticsKeys.overview });
      // Also refresh any monitor-scoped incident caches.
      void queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey[0] === 'monitors' && query.queryKey[1] === 'incidents',
      });
    },
  });
}

// --- Analytics ---

export function useOverviewAnalyticsQuery() {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: analyticsKeys.overview,
    queryFn: ({ signal }) => {
      if (!token) throw new Error('Authentication required.');
      return fetchOverviewAnalytics(token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token),
    staleTime: 30_000,
    retry: shouldRetryRequest,
  });
}

export function useMonitorAnalyticsQuery(id: string | undefined, enabled = true) {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: monitorKeys.analytics(id ?? ''),
    queryFn: ({ signal }) => {
      if (!token || !id) throw new Error('Monitor ID and authentication are required.');
      return fetchMonitorAnalytics(id, token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token) && Boolean(id) && enabled,
    staleTime: 30_000,
    retry: shouldRetryRequest,
  });
}

// --- Service health ---

export function useHealthLiveQuery() {
  return useQuery({
    queryKey: healthKeys.live,
    queryFn: ({ signal }) => fetchHealthLive(signal),
    staleTime: 60_000,
    retry: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });
}

export function useHealthReadyQuery() {
  return useQuery({
    queryKey: healthKeys.ready,
    queryFn: ({ signal }) => fetchHealthReady(signal),
    staleTime: 60_000,
    retry: false,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });
}
