/**
 * Canonical client-side envelope for data shared across MWA surfaces.
 * Server-owned records remain authoritative; IndexedDB is only a scoped cache.
 */
export type DataEntityKind =
  | "workspace" | "space" | "chat" | "idea" | "goal"
  | "connector" | "library-item" | "feed-topic" | "folder";

export type DataOwnership = "mwa" | "muse-host" | "ww-host" | "central-host";
export type SyncState = "synced" | "pending" | "conflict" | "local-only";

export interface DataProvenance {
  sourceSystem: "mwa" | "muse" | "ww" | "central" | "user";
  sourceId: string;
  sourceRevision?: string | null;
  observedAt: string;
}

export interface DataEnvelope<T = Record<string, unknown>> {
  id: string;
  kind: DataEntityKind;
  workspaceId: string;
  ownership: DataOwnership;
  hostId: string | null;
  schemaVersion: number;
  revision: string | null;
  createdAt: string;
  updatedAt: string;
  updatedBy: string | null;
  provenance: DataProvenance;
  syncState: SyncState;
  archivedAt: string | null;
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
  status: "queued" | "sending" | "conflict" | "rejected";
}

export interface DataSnapshot {
  workspaceId: string;
  records: DataEnvelope[];
  receivedAt: string;
  cursor: string | null;
}
