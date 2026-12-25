# Shared data, ownership and persistence

Pass 9 defines the MWA data boundary. The browser is a client and cache, not the system of record.

## Canonical record envelope

`src/data/types.ts` defines `DataEnvelope<T>` with:

- Stable record ID, entity kind and workspace scope.
- Explicit owner: MWA, Muse host, WW host or Central host.
- Host ID for remotely owned records.
- Schema version and server revision.
- Created/updated timestamps and updating principal.
- Provenance source system, source ID, source revision and observation time.
- Synchronization state and archive timestamp.
- Typed domain payload.

Supported initial entity kinds: workspace, Space, chat, idea, goal, connector, library item, feed topic and folder. The existing seven Muse Space content kinds remain compatible: Space, chat, idea, goal, connector, library and feed topic. Workspace and folder are MWA organizational records, not additions to the Muse content taxonomy.

## Ownership rules

1. MWA owns its workspace catalogue, memberships, folders, MWA-native Spaces, preferences and orchestration metadata.
2. Muse owns content created on a Muse host. MWA stores a reference/cache and source revision, not a competing authoritative copy.
3. WW owns its execution records and runtime evidence. MWA may index them with immutable source references.
4. Central owns its coordination/knowledge records. MWA may index them with provenance.
5. A host-origin record cannot be mutated through MWA unless that host explicitly authorizes the delegated operation.
6. User identity and workspace membership are resolved by the authenticated service, never trusted from a client envelope.
7. Deletion is a tombstone/archive event where retention, audit or external references require it. Physical purge is a separate governed operation.

## Browser persistence

`src/data/indexedDb.ts` introduces database `mwa-shared-data`, schema version 1:

- `records`: workspace-scoped entity cache with workspace, kind and update indexes.
- `outbox`: explicit mutation queue with workspace and status indexes.
- `metadata`: per-workspace snapshot cursor and receipt time.

Snapshot writes are transactional and reject mixed-workspace records. Outbox entries have stable IDs and idempotency keys. The module does not automatically send queued mutations, fabricate server revisions or claim offline writes are synchronized. Cache contents are disposable and must be revalidated against the server on reconnect. Workspace cache clearing removes its records, outbox entries and snapshot metadata.

IndexedDB is local to one browser profile and is not shared across devices or agents. Sensitive secrets, credentials, session tokens and authorization grants must never be stored in this cache.

## Server persistence target

The backend should use PostgreSQL as the authoritative transactional store, with migrations tracked in source control. The following logical tables are required:

- `workspaces`, `workspace_memberships`, `workspace_invitations`
- `entities` (workspace-scoped typed envelopes and JSONB payload)
- `entity_revisions` (append-only revision/provenance history)
- `mutation_receipts` (idempotency key, actor, result and status)
- `integration_events` (source system, source event ID, cursor, received/processed state)
- `audit_events` (actor, workspace, action, target, policy result and timestamp)

Required constraints: unique source event IDs per integration; unique idempotency keys per actor/workspace; foreign keys for workspace and membership; optimistic concurrency using server revision/ETag; transactionally persisted entity changes and audit events. Workspace-scoped reads/writes must be enforced server-side, preferably with PostgreSQL row-level security in addition to API authorization.

## Synchronization contract

- Server revision is authoritative. Clients submit `baseRevision` and idempotency key.
- Stale base revision returns a conflict response (HTTP 409) with current server revision and a safe conflict summary; never silently last-write-wins across hosts.
- Event ingestion is at-least-once and deduplicated by source system + source event ID.
- Cursors are opaque and scoped to a source/connection/workspace.
- Acknowledgement, execution evidence and verified outcome remain distinct states.
- A local queued mutation is pending, not completed. A transport timeout is ambiguous until queried by idempotency key.
- Cross-host writes require a target-specific delegated authorization and audit trail.

## Backup and recovery

Production PostgreSQL requires encrypted automated backups, point-in-time recovery, documented retention, restore drills and a recorded recovery-point/recovery-time objective. IndexedDB cache is rebuildable and excluded from authoritative backups. No backup or restore capability is claimed until the backend exists and a restore drill passes.

## Current status

The canonical TypeScript envelope and versioned IndexedDB cache/outbox are implemented. The PostgreSQL schema, migrations, server API, multi-device sync, event ingestion, backup and restore remain design contracts only. There is no deployed database. Pass 9 is therefore **BLOCKED** pending backend implementation and integration tests.
