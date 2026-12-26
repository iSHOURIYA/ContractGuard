export interface ApiErrorInit {
  status: number;
  code: string;
  message: string;
  details?: unknown;
  requestId?: string;
  isNetworkError?: boolean;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly requestId?: string;
  readonly isNetworkError: boolean;

  constructor({
    status,
    code,
    message,
    details,
    requestId,
    isNetworkError = false,
  }: ApiErrorInit) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
    this.isNetworkError = isNetworkError;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isRouteNotDeployedError(error: unknown): boolean {
  if (!isApiError(error)) return false;
  return (
    error.status === 404 &&
    (error.code === 'NOT_FOUND' || /route not found/i.test(error.message))
  );
}

export function formatValidationDetails(details: unknown): string[] {
  if (!Array.isArray(details)) return [];
  const messages: string[] = [];
  for (const item of details) {
    if (typeof item === 'string' && item.trim()) {
      messages.push(item.trim());
    } else if (item && typeof item === 'object') {
      const record = item as { path?: unknown; field?: unknown; message?: unknown };
      const pathStr = Array.isArray(record.path)
        ? record.path.join('.')
        : typeof record.path === 'string'
          ? record.path
          : typeof record.field === 'string'
            ? record.field
            : '';
      const msgStr = typeof record.message === 'string' ? record.message : '';
      if (pathStr && msgStr) {
        messages.push(`${pathStr}: ${msgStr}`);
      } else if (msgStr) {
        messages.push(msgStr);
      }
    }
  }
  return messages;
}

export function getUserFriendlyErrorMessage(error: unknown, fallback = 'Request failed. Please try again.'): string {
  if (!isApiError(error)) {
    return error instanceof Error && error.message ? error.message : fallback;
  }

  if (error.isNetworkError) {
    return 'Unable to reach the ContractGuard API. Check that the backend is running, your network is connected, and CORS allows this origin.';
  }

  switch (error.status) {
    case 400:
      return error.code === 'INVALID_ID'
        ? 'The requested monitor ID is invalid.'
        : error.message || 'Please check the submitted fields and try again.';
    case 401:
      return error.code === 'INVALID_CREDENTIALS'
        ? 'Invalid email or password.'
        : 'Your session has expired. Please sign in again.';
    case 403:
      return error.message || 'Access denied by server policy (possible CORS origin restriction).';
    case 404:
      return error.code === 'MONITOR_NOT_FOUND'
        ? 'Monitor not found. It may belong to another account or no longer exist.'
        : error.message || 'The requested resource was not found.';
    case 409:
      return error.code === 'EMAIL_ALREADY_REGISTERED'
        ? 'An account with this email address is already registered.'
        : error.message || 'A conflict prevented this request from completing.';
    case 503:
      return 'The ContractGuard backend or database is temporarily unavailable. Please retry shortly.';
    case 500:
      return 'An unexpected server error occurred. Please retry or contact support with the request ID.';
    default:
      return error.message || fallback;
  }
}
