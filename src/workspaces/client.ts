import type { MwaRole } from "../auth/types";

export interface WorkspaceRecord {
  id: string;
  name: string;
  description?: string | null;
  role: MwaRole;
  status: "active" | "archived";
  updatedAt: string;
}

export interface SpaceRecord {
  id: string;
  workspaceId: string;
  name: string;
  description?: string | null;
  kind: "space" | "chat" | "idea" | "goal" | "connector" | "library" | "feed-topic";
  ownership: "mwa" | "muse-host";
  hostId?: string | null;
  hostName?: string | null;
  hostStatus: "available" | "disconnected" | "unknown";
  authorization: "authorized" | "not-authorized" | "unknown";
  folderId?: string | null;
  pinned: boolean;
  archived: boolean;
  updatedAt: string;
  launchUrl?: string | null;
}

export interface SpaceFolder {
  id: string;
  workspaceId: string;
  name: string;
  parentId?: string | null;
  order: number;
}

export interface WorkspaceCatalogueResponse {
  workspaces: WorkspaceRecord[];
  activeWorkspaceId: string | null;
}

export interface SpaceCatalogueResponse {
  spaces: SpaceRecord[];
  folders: SpaceFolder[];
  nextCursor: string | null;
}

const API_BASE = import.meta.env.VITE_MWA_API_BASE_URL ?? "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { message?: string; error?: string };
    throw new Error(body.message ?? body.error ?? `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function getWorkspaces(signal?: AbortSignal) {
  return request<WorkspaceCatalogueResponse>("/api/v1/workspaces", { signal });
}

export function setActiveWorkspace(workspaceId: string) {
  return request<{ activeWorkspaceId: string }>("/api/v1/auth/active-workspace", {
    method: "POST",
    body: JSON.stringify({ workspaceId }),
  });
}

export function getWorkspaceSpaces(workspaceId: string, signal?: AbortSignal) {
  return request<SpaceCatalogueResponse>(
    `/api/v1/workspaces/${encodeURIComponent(workspaceId)}/spaces?includeArchived=true`,
    { signal },
  );
}

export function createWorkspace(input: { name: string; description?: string }) {
  return request<{ workspace: WorkspaceRecord }>("/api/v1/workspaces", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function createSpace(workspaceId: string, input: {
  name: string;
  description?: string;
  kind: SpaceRecord["kind"];
}) {
  return request<{ space: SpaceRecord }>(
    `/api/v1/workspaces/${encodeURIComponent(workspaceId)}/spaces`,
    { method: "POST", body: JSON.stringify(input) },
  );
}

export function createSpaceFolder(workspaceId: string, input: {
  name: string;
  parentId?: string | null;
}) {
  return request<{ folder: SpaceFolder }>(
    `/api/v1/workspaces/${encodeURIComponent(workspaceId)}/folders`,
    { method: "POST", body: JSON.stringify(input) },
  );
}

export function updateSpace(spaceId: string, patch: {
  pinned?: boolean;
  archived?: boolean;
  folderId?: string | null;
}) {
  return request<{ space: SpaceRecord }>(`/api/v1/spaces/${encodeURIComponent(spaceId)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}
