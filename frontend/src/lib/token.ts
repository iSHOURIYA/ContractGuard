/**
 * Deliberate JWT storage strategy:
 * - Primary source of truth is React application state in AuthContext.
 * - Mirrored to sessionStorage (tab-scoped, cleared on tab close, logout, and 401)
 *   so browser refreshes preserve the session long enough to revalidate via GET /auth/me.
 * - Never written to localStorage, cookies, query params, or console logs.
 * - Tokens expire after 1 hour per backend specification; no refresh endpoint exists.
 */

const TOKEN_STORAGE_KEY = 'contractguard.session.token';

let inMemoryToken: string | null = null;

function getSessionStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

export function readStoredToken(): string | null {
  if (inMemoryToken) {
    return inMemoryToken;
  }
  const storage = getSessionStorage();
  if (!storage) {
    return null;
  }
  try {
    const raw = storage.getItem(TOKEN_STORAGE_KEY);
    if (!raw || typeof raw !== 'string') {
      return null;
    }
    if (isJwtObviouslyExpired(raw)) {
      clearStoredToken();
      return null;
    }
    inMemoryToken = raw;
    return raw;
  } catch {
    return null;
  }
}

export function writeStoredToken(token: string): void {
  inMemoryToken = token;
  const storage = getSessionStorage();
  if (!storage) {
    return;
  }
  try {
    storage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Fallback gracefully to in-memory token if storage is blocked.
  }
}

export function clearStoredToken(): void {
  inMemoryToken = null;
  const storage = getSessionStorage();
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors.
  }
}

/**
 * Best-effort client-side expiry check using ONLY the numeric `exp` claim.
 * Does NOT verify signature or replace GET /auth/me validation.
 */
export function isJwtObviouslyExpired(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) {
    return false;
  }
  try {
    const normalized = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
    const decoded = JSON.parse(atob(padded)) as { exp?: unknown };
    if (typeof decoded.exp === 'number') {
      // Treat tokens expiring in the past as expired.
      return decoded.exp * 1000 <= Date.now();
    }
    return false;
  } catch {
    return false;
  }
}
