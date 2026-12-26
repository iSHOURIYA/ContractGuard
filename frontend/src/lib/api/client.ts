import { ApiError } from './errors';

function normalizeBaseUrl(raw: string | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return import.meta.env.PROD
      ? 'https://cgapi.shouriya.tech/api/v1'
      : 'http://localhost:4000/api/v1';
  }
  return trimmed.replace(/\/+$/, '');
}

export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);

export interface ApiRequestOptions extends Omit<RequestInit, 'credentials'> {
  /** Bearer token for protected endpoints. */
  token?: string | null;
  /** Set true for endpoints where 401 means expired/invalid session (not login form invalid credentials). */
  isProtected?: boolean;
  /** Skip Content-Type header when sending no body (still defaults true for JSON requests). */
  json?: boolean;
}

type UnauthorizedListener = (error: ApiError) => void;
let unauthorizedListener: UnauthorizedListener | null = null;

export function registerUnauthorizedListener(listener: UnauthorizedListener | null): void {
  unauthorizedListener = listener;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

async function parseResponseBody(response: Response): Promise<{ parsed: unknown; isJson: boolean; rawText: string }> {
  const contentType = response.headers.get('content-type') ?? '';
  let rawText = '';
  try {
    rawText = await response.text();
  } catch {
    return { parsed: null, isJson: false, rawText: '' };
  }

  if (!rawText.trim()) {
    return { parsed: null, isJson: false, rawText: '' };
  }

  if (contentType.includes('application/json') || rawText.trim().startsWith('{') || rawText.trim().startsWith('[')) {
    try {
      return { parsed: JSON.parse(rawText) as unknown, isJson: true, rawText };
    } catch {
      return { parsed: null, isJson: false, rawText };
    }
  }

  return { parsed: null, isJson: false, rawText };
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { token, isProtected = false, json = true, headers, ...fetchOptions } = options;

  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const requestHeaders = new Headers(headers);

  if (json && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers: requestHeaders,
      // Explicitly omit cookie credentials — API uses Bearer tokens only.
      credentials: 'omit',
    });
  } catch (err) {
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message:
        err instanceof Error && err.message
          ? `Network request failed (${err.message}).`
          : 'Network request failed.',
      isNetworkError: true,
    });
  }

  const { parsed, isJson, rawText } = await parseResponseBody(response);

  // Extract optional request ID from JSON envelope or response header.
  const headerRequestId = response.headers.get('x-request-id') ?? undefined;

  if (isJson && isObject(parsed)) {
    const requestId =
      typeof parsed.requestId === 'string' && parsed.requestId.trim()
        ? parsed.requestId
        : headerRequestId;

    if (response.ok && parsed.success === true) {
      return parsed.data as T;
    }

    if (parsed.success === false && isObject(parsed.error)) {
      const apiError = new ApiError({
        status: response.status,
        code: typeof parsed.error.code === 'string' ? parsed.error.code : `HTTP_${response.status}`,
        message:
          typeof parsed.error.message === 'string' && parsed.error.message.trim()
            ? parsed.error.message
            : `Request failed with status ${response.status}.`,
        details: parsed.error.details,
        requestId,
      });

      if (isProtected && response.status === 401 && unauthorizedListener) {
        unauthorizedListener(apiError);
      }
      throw apiError;
    }
  }

  // Handle non-JSON, empty, or unexpected envelope responses gracefully.
  if (!response.ok) {
    const apiError = new ApiError({
      status: response.status,
      code: `HTTP_${response.status}`,
      message:
        rawText.trim().slice(0, 200) ||
        response.statusText ||
        `Request failed with status ${response.status}.`,
      requestId: headerRequestId,
    });

    if (isProtected && response.status === 401 && unauthorizedListener) {
      unauthorizedListener(apiError);
    }
    throw apiError;
  }

  throw new ApiError({
    status: response.status,
    code: 'INVALID_RESPONSE_ENVELOPE',
    message: 'The server returned an unexpected non-JSON response format.',
    requestId: headerRequestId,
  });
}
