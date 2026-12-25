import type { AdminUserRecord, AuthSessionResponse } from "./types";

const API_BASE = import.meta.env.VITE_MWA_API_BASE_URL ?? "";

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { message?: string; error?: string };
    throw new Error(body.message ?? body.error ?? `Request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export function getAuthSession(signal?: AbortSignal): Promise<AuthSessionResponse> {
  return apiRequest<AuthSessionResponse>("/api/v1/auth/session", { method: "GET", signal });
}

export function getAdminUsers(signal?: AbortSignal): Promise<{ users: AdminUserRecord[]; nextCursor: string | null }> {
  return apiRequest("/api/v1/admin/users", { method: "GET", signal });
}

export function inviteWorkspaceUser(input: { email: string; role: "admin" | "member" | "viewer" }) {
  return apiRequest<{ invitationId: string; status: "pending" }>("/api/v1/admin/invitations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}
