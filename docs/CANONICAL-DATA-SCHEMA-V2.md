# Canonical data schema v2 (Pass 44)

## Why v1 needed correction

The v1 IndexedDB key `[workspaceId, id]` assumed entity IDs were globally unique inside a workspace. The integration architecture explicitly allows IDs to be host-local. Two connected Muse hosts can therefore legitimately expose the same entity ID. The old key could overwrite one host's projection with another. The v1 envelope also lacked an explicit record key, tombstone timestamp and origin classification; the outbox lacked a composite workspace key and useful delivery lifecycle metadata.

## Canonical identity

A record is identified by the tuple:

`workspaceId + ownership + hostId (or local) + kind + source/entity id`

The deterministic `recordKey` encodes the final four components. The IndexedDB v2 record store uses `[workspaceId, recordKey]`. Host-owned records require a host ID. IDs are never assumed globally unique across hosts or ownership domains.

## Ownership and provenance

- `ownership` identifies the authoritative owner: MWA, Muse host, WW host, Central host or provider host.
- `hostId` identifies the concrete owning host when ownership is host-based.
- `provenance` retains source system, source record ID, source revision and observation timestamp, with optional source URI/actor.
- `origin` records how the projection entered MWA; it is not an authorization claim.
- `revision` is opaque. Clients do not lexically order provider revisions.

MWA projections and local drafts do not become authoritative copies of source records. Source ACLs and authorization remain server/host enforced.

## Deletion and lifecycle

`archivedAt` is reversible user organization state. `deletedAt` is a tombstone for a deletion operation and must not be conflated with archive. Mutation status distinguishes queued, sending, sent, failed, rejected, conflict and unknown. A timeout or missing receipt remains unknown until reconciliation.

Mutation envelopes may carry target ownership/host, actor, payload hash, attempt count, next/last attempt, sent and resolved timestamps. Idempotency keys are scoped by workspace and operation destination.

## Conflict policy

The client never silently applies last-write-wins across differing opaque revisions. Snapshot merge:
- accepts a new valid identity;
- preserves pending/sending/local-only edits;
- marks divergent revisions as conflict;
- rejects identity changes under the same record key;
- only replaces an unchanged projection with an incoming record when revision identity is compatible.

Conflict resolution requires a source-aware server/host decision and explicit user or policy action. This client helper is defensive cache logic, not distributed consensus.

## IndexedDB migration

Database version 2 retains the original `records` and `outbox` stores as legacy migration sources and creates `records_v2` and `outbox_v2`. Existing records are copied with deterministic identity keys and default migration provenance. Existing outbox rows are copied with explicit retry metadata defaults. New reads/writes use v2 stores. Legacy stores remain until a separately verified cleanup migration; this avoids destructive migration and permits rollback inspection.

## Validation

`src/data/migrations.ts` and tests cover legacy upgrade, host ID collision separation, host ownership validation, opaque revision classification, pending-edit preservation, divergent revision conflict and invalid identity rejection. IndexedDB migration execution still requires browser-level migration tests against real v1 fixtures before production rollout.
