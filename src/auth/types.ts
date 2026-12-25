export type MwaRole = "owner" | "admin" | "member" | "viewer";

export interface MwaUser {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  emailVerified: boolean;
  status: "active" | "invited" | "suspended";
}

export interface MwaMembership {
  workspaceId: string;
  workspaceName: string;
  role: MwaRole;
  permissions: string[];
}

export interface MwaSession {
  id: string;
  expiresAt: string;
  user: MwaUser;
  memberships: MwaMembership[];
  activeWorkspaceId: string;
}

export interface AuthSessionResponse {
  configured: boolean;
  authenticated: boolean;
  session: MwaSession | null;
}

export interface ApiError {
  error: string;
  message?: string;
  requestId?: string;
}

export interface AdminUserRecord extends MwaUser {
  createdAt: string;
  lastSeenAt: string | null;
  workspaceRole: MwaRole;
}
