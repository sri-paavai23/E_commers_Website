"use client";

const CSRF_COOKIE_NAME = "amazing_store_csrf";

/**
 * Reads the double-submit CSRF token from document.cookie on the client.
 */
export function getAdminCsrfToken(): string {
  if (typeof document === "undefined") {
    return "";
  }

  const entries = document.cookie.split(";");
  for (const entry of entries) {
    const trimmed = entry.trim();
    if (trimmed.startsWith(`${CSRF_COOKIE_NAME}=`)) {
      return decodeURIComponent(trimmed.slice(CSRF_COOKIE_NAME.length + 1));
    }
  }
  return "";
}

/**
 * Wrapper around fetch that automatically attaches `x-csrf-token` on admin mutations.
 */
export async function adminFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const isMutation = method !== "GET" && method !== "HEAD" && method !== "OPTIONS";

  const headers = new Headers(init.headers);
  if (isMutation) {
    const csrfToken = getAdminCsrfToken();
    if (csrfToken) {
      headers.set("x-csrf-token", csrfToken);
    }
  }

  return fetch(input, {
    ...init,
    headers,
    credentials: "same-origin",
  });
}
