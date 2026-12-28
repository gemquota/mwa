# Canonical data schema v3

## Identity and ownership

The stable client-cache identity is `workspaceId + ownership + hostId + kind + entityId`. The record key is a deterministic encoding of ownership, host (or local), kind and entity ID. Host-local IDs are not assumed globally unique. Ownership domains are MWA, Muse host, WW host, Central host and provider host. Host-owned records require a host identity.

## Record envelope

The record-level `schemaVersion` is 3; the IndexedDB database version is also 3.

The v3 envelope includes schema version, record key, opaque source revision, timestamps, actor, source provenance, sync state, archive timestamp, deletion tombstone and origin. Provenance can include source URI and source actor. Archive is reversible organization state; deletion is a separate tombstone. Origin is descriptive provenance, never authorization.

## Mutation envelope and outbox

Mutation metadata includes operation, base revision, idempotency key, target ownership/host, actor, payload hash, attempt count, next/last attempt, sent/resolved timestamps and distinct queued/sending/sent/failed/rejected/conflict/unknown states. The IndexedDB outbox key is workspace + mutation ID; the idempotency index is workspace + ownership + host + idempotency key. Reuse of a key with a different entity or payload aborts the enqueue.

## Migration

IndexedDB schema version 3 preserves legacy `records` and `outbox` stores and migrates them to `records_v2` and `outbox_v2`. Version 1 to 2 copies record rows with host-qualified keys and mutation defaults. Version 2 to 3 repairs destination metadata and rebuilds the idempotency index with host/ownership scope. Legacy stores are retained for inspection and rollback; no destructive cleanup is performed.

## Merge and conflict semantics

Provider revisions are opaque and cannot be lexically ordered. Pending, sending and local-only edits are preserved. A divergent incoming revision marks the existing projection as conflict. Identity mismatch and invalid provenance are rejected. This is local cache protection, not a distributed conflict-resolution service. Authoritative resolution remains with the source host or explicit user/policy decision.

## Limits

The migration code is committed and CI-tested, but the upgrade has not been exercised against a real browser's v1/v2 IndexedDB fixture. Backend schema adoption, transactional outbox, durable audit, server-side ACLs, backup/restore and cross-host reconciliation remain external acceptance requirements.
