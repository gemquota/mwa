# MWA authentication and identity contract

**Status:** Client contract and administration surface implemented; server authentication is not implemented or configured.

## Security boundary

MWA is a browser client plus a future server-side control plane. The browser is never an authority for identity, role assignment or permission decisions. The API must validate the session on every protected request and authorize the requested operation against the active workspace membership.

A successful MWA login authenticates the human to MWA. It does **not** grant blanket access to Muse, WW, Central, Android, provider accounts or MCP servers. Each connected system must authenticate and authorize delegated operations independently.

## Identity model

- **User:** stable MWA principal, unique immutable ID, verified primary email, display name, status and security metadata.
- **Identity:** external OIDC identity linked to a user by immutable issuer + subject. Email matching alone must never silently link accounts.
- **Session:** opaque, revocable, server-issued session with expiry, rotation and device/session metadata. Browser stores only secure HttpOnly cookies.
- **Workspace:** tenant and policy boundary.
- **Membership:** user-to-workspace relationship with role and explicit permissions.
- **Invitation:** one-time, expiring, hashed-token invitation scoped to a workspace and intended email.
- **Audit event:** append-only record for authentication, membership, role, invitation, session and policy changes.

## Roles

| Role | Intended scope |
|---|---|
| owner | Workspace ownership, member and policy administration, workspace lifecycle |
| admin | Workspace configuration and member administration, excluding owner transfer/destructive ownership actions |
| member | Normal workspace use and explicitly granted operational capabilities |
| viewer | Read-only access to resources permitted by source and workspace policy |

Roles are coarse defaults, not the final authorization model. Sensitive actions require named permissions (for example `workspace.members.invite`, `workspace.members.role.update`, `connector.operation.approve`, `agent.dispatch`). Deny by default. Enforce at the API and again at the owning adapter/host.

## Client API contract

All endpoints are same-origin by default, versioned under `/api/v1`, use JSON and require credentials to be included. A deployment may set `VITE_MWA_API_BASE_URL` to a separately hosted API origin; that origin must be allow-listed and use secure cross-origin cookie settings.

### `GET /api/v1/auth/session`

Returns:
```json
{
  "configured": true,
  "authenticated": true,
  "session": {
    "id": "opaque-session-id",
    "expiresAt": "2026-12-26T00:00:00Z",
    "activeWorkspaceId": "workspace-id",
    "user": {
      "id": "user-id",
      "email": "person@example.com",
      "name": "Person",
      "emailVerified": true,
      "status": "active"
    },
    "memberships": [{
      "workspaceId": "workspace-id",
      "workspaceName": "Workspace",
      "role": "admin",
      "permissions": ["workspace.members.read"]
    }]
  }
}
```

Unauthenticated sessions return `configured: true`, `authenticated: false`, `session: null`. An unconfigured deployment returns `configured: false`, `authenticated: false`, `session: null`. The client must not infer configuration from a local flag.

### `GET /api/v1/auth/login`

Starts the configured provider's authorization-code flow with PKCE, state and nonce. The server validates the callback, issuer, audience, signature, nonce and state. No provider login route is exposed until a real provider is configured.

### `POST /api/v1/auth/logout`

Revokes the current server-side session, clears the cookie and records an audit event.

### `GET /api/v1/admin/users`

Requires `workspace.members.read`; returns users for the active workspace only, paginated by cursor. Never return all users across tenants by default.

### `POST /api/v1/admin/invitations`

Requires `workspace.members.invite`; validates email, allowed role and workspace policy; creates a one-time invitation and sends it through a configured mail provider. Response is a pending invitation ID, not proof that the recipient accepted.

### Required future endpoints

- `GET /api/v1/admin/invitations`
- `POST /api/v1/admin/invitations/:id/revoke`
- `PATCH /api/v1/admin/members/:id/role`
- `PATCH /api/v1/admin/members/:id/status`
- `GET /api/v1/admin/audit-events`
- `GET /api/v1/auth/sessions`
- `DELETE /api/v1/auth/sessions/:id`

All mutation endpoints require CSRF protection, strict schema validation, authorization, rate limiting and append-only audit records.

## Cookie, CSRF and session requirements

- HTTPS only outside localhost.
- Session cookie: `HttpOnly`, `Secure`, `SameSite=Lax` or stricter where compatible, host-only, narrow path.
- Rotate session identifiers after login, privilege change and sensitive re-authentication.
- Enforce idle and absolute expiry; support per-session revocation and global user revocation.
- Use CSRF tokens or strict origin checks for state-changing requests; do not rely on CORS as CSRF protection.
- Restrict CORS to exact configured origins; never use wildcard origins with credentials.
- Rate-limit login, callback, invitation and recovery routes; protect against enumeration.
- Store only hashed invitation/reset tokens. Never put secrets in browser storage, URLs beyond one-time tokens, logs or Vite `VITE_*` variables.
- Require MFA or phishing-resistant passkeys for owners/admins before production launch.
- Record authentication and administrative events without logging passwords, bearer tokens, cookies or raw one-time tokens.

## Provider and persistence decision

The current MWA repo is a Vite/React client with no API server or database. A provider cannot be correctly installed by adding frontend-only packages. Better Auth with PostgreSQL is the leading self-hosted candidate because MWA needs sessions, workspace membership, invitations and admin controls; the final selection and schema migration are deferred until the actual API deployment and database are selected. Do not use client-only auth or trust a decoded JWT without server-side signature/issuer/audience validation.

## Remote-system delegation

MWA membership grants access to MWA features only. For a remote action, MWA must pass a scoped delegation request to the target adapter. The target validates its own identity, permissions, scope, revocation and operation policy. Remote access is recorded with actor, delegated-by, target, capability, scope, correlation ID and idempotency key.

## Implemented client surface

- Typed session, user, membership, role and admin-user contracts in `src/auth/types.ts`.
- Credentialed session and admin API client in `src/auth/client.ts`.
- Live server session indicator in `src/auth/AuthStatus.tsx`.
- Workspace member list and invite form in `src/admin/UserManagement.tsx`.
- Explicit unconfigured/unavailable/unauthorized states. No mock identities or local role grants.

## Acceptance gates

1. Provision the production API and database; apply reviewed schema migrations.
2. Complete sign-up/login, callback validation, session rotation, logout and revocation.
3. Verify unauthenticated API requests return 401 and insufficient permissions return 403.
4. Verify tenant isolation and role/permission enforcement on every admin endpoint.
5. Verify CSRF, CORS, cookie flags, rate limits, invitation expiry and token hashing.
6. Test admin MFA/passkeys and recovery.
7. Test remote delegation separately from MWA login.
8. Run automated security, integration and browser tests before enabling production access.
