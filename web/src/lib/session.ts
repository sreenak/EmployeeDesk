/**
 * The signed-in HR user and their bearer token.
 *
 * POST /api/session returns a token, which is kept in localStorage and sent
 * as "Authorization: Bearer <token>" on every API call (see lib/api.ts). The
 * API stores only a digest and expires it after 12 hours or on sign-out.
 */
export interface SessionUser {
  id: number;
  name: string;
  title: string;
  team: string;
  email: string;
}

const TOKEN_KEY = "employeedesk.token";

/** Fired on window when the API rejects the token, so the app can return to /login. */
export const SIGNED_OUT_EVENT = "employeedesk:signed-out";

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // storage disabled (e.g. some private modes)
  }
}

export function getToken(): string | null {
  return storage()?.getItem(TOKEN_KEY) ?? null;
}

export function setToken(token: string): void {
  storage()?.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  storage()?.removeItem(TOKEN_KEY);
}

/**
 * Where to go after signing in: only a same-origin path, so ?next= cannot
 * send someone to another site.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\") || next.startsWith("/login")) {
    return "/";
  }
  return next;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** "Good morning" before 12:00, "Good afternoon" before 17:00, otherwise "Good evening". */
export function greeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
