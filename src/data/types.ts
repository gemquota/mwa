/**
 * Canonical client-side envelope for data shared across MWA surfaces.
 * Server-owned records remain authoritative; IndexedDB is only a scoped cache.
 */
export type DataEntityKind =
  | "workspace" | "space" | "chat" | "idea" | "goal"
  | "connector" | "library-item" | "feed-topic" | "feed-item" | "channel" | "work-item" | "project" | "milestone" | "agent" | "delegation" | "workflow" | "automation" | "task" | "evidence" | "knowledge-document" | "notification" | "event" | "folder";

export type DataOwnership = "mwa" | "muse-host" | "ww-host" | "central-host" | "provider-host";
export type SyncState = "synced" | "pending" | "conflict" | "local-only" | "sending" | "failed" | "unknown";

export interface DataProvenance {
  sourceSystem: "mwa" | "muse" | "ww" | "central" | "user";
  sourceId: string;
  sourceRevision?: string | null;
  observedAt: string;\n  sourceUri?: string | null;\n  sourceActorId?: string | null;
}

export interface DataEnvelope<T = Record<string, unknown>> {
  id: string;
  kind: DataEntityKind;
  workspaceId: string;
  ownership: DataOwnership;
  hostId: string | null;
  schemaVersion: number;
  recordKey: string;
  revision: string | null;
  createdAt: string;
  updatedAt: string;
  updatedBy: string | null;
  provenance: DataProvenance;
  syncState: SyncState;
  archivedAt: string | null;
  deletedAt: string | null;
  origin: string;
  data: T;
}

export interface MutationEnvelope<T = Record<string, unknown>> {
  id: string;
  workspaceId: string;
  entityKind: DataEntityKind;
  entityId: string;
  operation: "create" | "update" | "archive" | "restore";
  baseRevision: string | null;
  idempotencyKey: string;
  createdAt: string;
  payload: T;
  status: "queued" | "sending" | "conflict" | "rejected" | "sent" | "failed" | "unknown";
  attemptCount?: number;
  nextAttemptAt?: string | null;
  lastErrorCode?: string | null;
  payloadHash?: string | null;
}

export interface DataSnapshot {
  workspaceId: string;
  records: DataEnvelope[];
  receivedAt: string;
  cursor: string | null;\n  schemaVersion?: number;
}

