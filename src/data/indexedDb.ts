import type { DataEnvelope, DataSnapshot, MutationEnvelope } from "./types";
import { mergeSnapshotRecord, migrateMutationToV3, stableJson, validateEnvelope } from "./migrations";

const DATABASE_NAME = "mwa-shared-data";
const DATABASE_VERSION = 3;
const LEGACY_RECORDS = "records";
const RECORDS = "records_v2";
const LEGACY_OUTBOX = "outbox";
const OUTBOX = "outbox_v2";
const METADATA = "metadata";

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB is unavailable in this browser context."));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      const tx = request.transaction!;
      if (!db.objectStoreNames.contains(LEGACY_RECORDS)) {
        const legacy = db.createObjectStore(LEGACY_RECORDS, { keyPath: ["workspaceId", "id"] });
        legacy.createIndex("by-workspace", "workspaceId", { unique: false });
      }
      if (!db.objectStoreNames.contains(LEGACY_OUTBOX)) {
        const legacy = db.createObjectStore(LEGACY_OUTBOX, { keyPath: "id" });
        legacy.createIndex("by-workspace", "workspaceId", { unique: false });
      }
      if (!db.objectStoreNames.contains(RECORDS)) {
        const store = db.createObjectStore(RECORDS, { keyPath: ["workspaceId", "recordKey"] });
        store.createIndex("by-workspace", "workspaceId", { unique: false });
        store.createIndex("by-kind", ["workspaceId", "kind"], { unique: false });
        store.createIndex("by-updated", ["workspaceId", "updatedAt"], { unique: false });
        store.createIndex("by-source", ["workspaceId", "provenance.sourceSystem"], { unique: false });
      }
      if (!db.objectStoreNames.contains(OUTBOX)) {
        const store = db.createObjectStore(OUTBOX, { keyPath: ["workspaceId", "id"] });
        store.createIndex("by-workspace", "workspaceId", { unique: false });
        store.createIndex("by-status", ["workspaceId", "status"], { unique: false });
        store.createIndex("by-entity", ["workspaceId", "entityKind", "entityId"], { unique: false });
        store.createIndex("by-idempotency", ["workspaceId", "ownership", "hostId", "idempotencyKey"], { unique: false });
      }
      if (!db.objectStoreNames.contains(METADATA)) db.createObjectStore(METADATA, { keyPath: "key" });
      const oldVersion=(event as IDBVersionChangeEvent).oldVersion;
      if(oldVersion>=2&&oldVersion<3){
        const recordStore=tx.objectStore(RECORDS);
        const recordRequest=recordStore.openCursor();
        recordRequest.onsuccess=()=>{const cursor=recordRequest.result;if(!cursor)return;cursor.update({...cursor.value,schemaVersion:3});cursor.continue();};
        const outbox=tx.objectStore(OUTBOX);
        if(outbox.indexNames.contains("by-idempotency"))outbox.deleteIndex("by-idempotency");
        outbox.createIndex("by-idempotency",["workspaceId","ownership","hostId","idempotencyKey"],{unique:false});
        const cursorRequest=outbox.openCursor();
        cursorRequest.onsuccess=()=>{const cursor=cursorRequest.result;if(!cursor)return;const value=cursor.value as Record<string,unknown>;cursor.update({...value,ownership:value.ownership??"mwa",hostId:value.hostId??"local"});cursor.continue();};
      }
      if (oldVersion < 2) {
        const recordCursor = tx.objectStore(LEGACY_RECORDS).openCursor();
        recordCursor.onsuccess = () => {
          const cursor = recordCursor.result;
          if (!cursor) return;
          const old = cursor.value as Record<string, unknown>;
          const ownership = (old.ownership as string) || "mwa";
          const hostId = (old.hostId as string | null) ?? null;
          const kind = String(old.kind ?? "space");
          const id = String(old.id ?? "");
          const recordKey = [ownership,hostId??"local",kind,id].map(encodeURIComponent).join("|");
          const updatedAt = String(old.updatedAt ?? new Date(0).toISOString());
          const record = { ...old, ownership, hostId, recordKey, schemaVersion: 3,
            deletedAt: (old.deletedAt as string|null) ?? null,
            origin: (old.origin as string) ?? "legacy-migration",
            provenance: old.provenance ?? { sourceSystem:"user",sourceId:id,sourceRevision:null,observedAt:updatedAt } };
          tx.objectStore(RECORDS).put(record);
          cursor.continue();
        };
        const outboxCursor = tx.objectStore(LEGACY_OUTBOX).openCursor();
        outboxCursor.onsuccess = () => {
          const cursor = outboxCursor.result;
          if (!cursor) return;
          const old = cursor.value as Record<string, unknown>;
          tx.objectStore(OUTBOX).put(migrateMutationToV3(old as never));
          cursor.continue();
        };
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open MWA local data store."));
    request.onblocked = () => reject(new Error("MWA data upgrade is blocked by another open tab. Close older MWA tabs and retry."));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("MWA data transaction aborted."));
    tx.onerror = () => reject(tx.error ?? new Error("MWA data transaction failed."));
  });
}

export async function cacheSnapshot(snapshot: DataSnapshot): Promise<void> {
  const db = await openDatabase();
  try {
    const tx = db.transaction([RECORDS, METADATA], "readwrite");
    const records = tx.objectStore(RECORDS);
    for (const record of snapshot.records) {
      if (record.workspaceId !== snapshot.workspaceId) {
        tx.abort();
        throw new Error("Snapshot contains a record from a different workspace.");
      }
      const errors=validateEnvelope(record);
      if(errors.length){tx.abort();throw new Error("Snapshot record rejected: "+errors.join(" "));}
      const existing=records.get([record.workspaceId,record.recordKey]);
      existing.onsuccess=()=>{try{records.put(mergeSnapshotRecord(existing.result as DataEnvelope|undefined,{...record,syncState:"synced"}));}catch{tx.abort();}};
    }
    tx.objectStore(METADATA).put({
      key: `snapshot:${snapshot.workspaceId}`,
      receivedAt: snapshot.receivedAt,
      cursor: snapshot.cursor,
      schemaVersion: DATABASE_VERSION,
    });
    await transactionDone(tx);
  } finally {
    db.close();
  }
}

export async function readCachedRecords(workspaceId: string): Promise<DataEnvelope[]> {
  const db = await openDatabase();
  try {
    const tx = db.transaction(RECORDS, "readonly");
    const request = tx.objectStore(RECORDS).index("by-workspace").getAll(workspaceId);
    const result = await new Promise<DataEnvelope[]>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result as DataEnvelope[]);
      request.onerror = () => reject(request.error);
    });
    await transactionDone(tx);
    return result;
  } finally {
    db.close();
  }
}

export async function queueMutation(mutation: MutationEnvelope): Promise<void> {
  const db = await openDatabase();
  try {
    const tx = db.transaction(OUTBOX, "readwrite");
    const store = tx.objectStore(OUTBOX);
    const ownership = mutation.ownership ?? "mwa";
    const hostId = mutation.hostId ?? "local";
    const lookup = store.index("by-idempotency").get([mutation.workspaceId, ownership, hostId, mutation.idempotencyKey]);
    lookup.onsuccess = () => {
      const existing = lookup.result as MutationEnvelope | undefined;
      if (existing) {
        if (existing.entityKind !== mutation.entityKind || existing.entityId !== mutation.entityId ||
            (existing.payloadHash ?? null) !== (mutation.payloadHash ?? null) ||
            stableJson(existing.payload) !== stableJson(mutation.payload)) tx.abort();
        return;
      }
      store.add({ ...mutation, ownership, hostId,
        status: "queued", attemptCount: mutation.attemptCount ?? 0, nextAttemptAt: mutation.nextAttemptAt ?? null });
    };
    await transactionDone(tx);
  } finally {
    db.close();
  }
}

export async function readQueuedMutations(workspaceId: string): Promise<MutationEnvelope[]> {
  const db = await openDatabase();
  try {
    const tx = db.transaction(OUTBOX, "readonly");
    const request = tx.objectStore(OUTBOX).index("by-status").getAll(IDBKeyRange.bound([workspaceId, "queued"], [workspaceId, "queued"]));
    const result = await new Promise<MutationEnvelope[]>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result as MutationEnvelope[]);
      request.onerror = () => reject(request.error);
    });
    await transactionDone(tx);
    return result;
  } finally {
    db.close();
  }
}

export async function clearWorkspaceCache(workspaceId: string): Promise<void> {
  const db = await openDatabase();
  try {
    const tx = db.transaction([RECORDS, OUTBOX, LEGACY_RECORDS, LEGACY_OUTBOX, METADATA], "readwrite");
    const records = tx.objectStore(RECORDS).index("by-workspace");
    const outbox = tx.objectStore(OUTBOX).index("by-workspace");
    for (const index of [records, outbox]) {
      const request = index.openKeyCursor(IDBKeyRange.only(workspaceId));
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) { cursor.delete(); cursor.continue(); }
      };
    }
    for (const name of [LEGACY_RECORDS, LEGACY_OUTBOX]) {
      const legacyIndex = tx.objectStore(name).index("by-workspace");
      const request = legacyIndex.openKeyCursor(IDBKeyRange.only(workspaceId));
      request.onsuccess = () => { const cursor=request.result; if(cursor){cursor.delete();cursor.continue();} };
    }
    tx.objectStore(METADATA).delete(`snapshot:${workspaceId}`);
    await transactionDone(tx);
  } finally {
    db.close();
  }
}

export async function saveLocalRecord(record: DataEnvelope): Promise<void> {
  const db=await openDatabase();
  try { const errors=validateEnvelope(record); if(errors.length)throw new Error("Local record rejected: "+errors.join(" ")); const tx=db.transaction(RECORDS,"readwrite"); tx.objectStore(RECORDS).put(record); await transactionDone(tx); }
  finally { db.close(); }
}
export async function removeLocalRecord(workspaceId:string,recordKey:string):Promise<void> {
  const db=await openDatabase();
  try { const tx=db.transaction(RECORDS,"readwrite"); tx.objectStore(RECORDS).delete([workspaceId,recordKey]); await transactionDone(tx); }
  finally { db.close(); }
}
