# Workspace and Space management API contract

Pass 7 defines the browser-facing contract for workspace and Space lifecycle operations. These endpoints are client contracts only until a server implementation is deployed. The client uses credentialed requests and never fabricates workspace membership or Space records.

## Workspace catalogue

- `GET /api/v1/workspaces` returns `{ workspaces: WorkspaceRecord[], activeWorkspaceId: string | null }`.
- `POST /api/v1/workspaces` accepts `{ name, description? }` and returns the created workspace.
- `POST /api/v1/auth/active-workspace` accepts `{ workspaceId }`; the server must verify membership and return the selected active workspace ID.
- Every workspace response includes a server-derived role. The UI treats this as display data, not an authorization grant.

## Space catalogue and folders

- `GET /api/v1/workspaces/:workspaceId/spaces?includeArchived=true` returns `{ spaces, folders, nextCursor }`.
- `POST /api/v1/workspaces/:workspaceId/spaces` accepts `{ name, description?, kind }`.
- `POST /api/v1/workspaces/:workspaceId/folders` accepts `{ name, parentId? }`.
- `PATCH /api/v1/spaces/:spaceId` accepts only supported lifecycle changes: `pinned`, `archived`, and `folderId`.

## Space identity and compatibility

Space kinds preserve the seven source content kinds: `space`, `chat`, `idea`, `goal`, `connector`, `library`, and `feed-topic`. Each item has a stable ID and workspace ID.

Ownership is explicit:

- `mwa`: created and owned by the MWA service.
- `muse-host`: hosted by a separately identified Muse Space host.

Remote records carry host status and an authorization state. A remote launch link is rendered only when the host reports `available`, the requesting identity is `authorized`, and the server supplies a launch URL. MWA login alone is never treated as host authorization.

## UI behaviour

- Search filters the loaded catalogue by name, description and host.
- Grid/list presentation is local UI state.
- Pin/archive/folder changes are server mutations; the client updates only from the returned record.
- Archived records are hidden by default.
- Workspace switching is server-confirmed before the catalogue changes.
- API errors remain visible; there is no seeded or local demo data.
- Pagination is represented by `nextCursor`; the current first implementation does not yet expose incremental paging.

## Required server enforcement

The server must enforce membership and per-operation permissions, workspace isolation, CSRF protections, audit events, input validation, stable IDs and idempotent create semantics. It must not trust client-supplied ownership, host status, role or authorization fields. Host operations require a separate delegated authorization check at the Muse host.

## Current implementation status

The MWA client contract and catalogue UI are implemented. No workspace/Space API, database persistence, remote Muse host adapter or runtime end-to-end acceptance is deployed yet. Consequently the UI displays an explicit unavailable state when the API cannot be reached.
