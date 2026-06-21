// Centralized API configuration and helpers for the external API

const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

const TOKEN_KEY = 'urlist-auth-token';

export function getApiUrl(path: string): string {
  return `${API_URL}${path}`;
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
}

export function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return {};
}

/**
 * Fetch wrapper that adds auth headers and API base URL automatically.
 * Use for all authenticated API calls.
 */
export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);

  const token = getAuthToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  return fetch(getApiUrl(path), {
    ...init,
    headers,
  });
}
