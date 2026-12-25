import type { DataEnvelope, DataSnapshot, MutationEnvelope } from "./types";

const DATABASE_NAME = "mwa-shared-data";
const DATABASE_VERSION = 1;
const RECORDS = "records";
const OUTBOX = "outbox";
const METADATA = "metadata";

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB is unavailable in this browser context."));
  }
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(RECORDS)) {
        const store = db.createObjectStore(RECORDS, { keyPath: ["workspaceId", "id"] });
        store.createIndex("by-workspace", "workspaceId", { unique: false });
        store.createIndex("by-kind", ["workspaceId", "kind"], { unique: false });
        store.createIndex("by-updated", ["workspaceId", "updatedAt"], { unique: false });
      }
      if (!db.objectStoreNames.contains(OUTBOX)) {
        const store = db.createObjectStore(OUTBOX, { keyPath: "id" });
        store.createIndex("by-workspace", "workspaceId", { unique: false });
        store.createIndex("by-status", ["workspaceId", "status"], { unique: false });
      }
      if (!db.objectStoreNames.contains(METADATA)) {
        db.createObjectStore(METADATA, { keyPath: "key" });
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
      records.put({ ...record, syncState: "synced" satisfies DataEnvelope["syncState"] });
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
    tx.objectStore(OUTBOX).add({ ...mutation, status: "queued" });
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
    const tx = db.transaction([RECORDS, OUTBOX, METADATA], "readwrite");
    const records = tx.objectStore(RECORDS).index("by-workspace");
    const outbox = tx.objectStore(OUTBOX).index("by-workspace");
    for (const index of [records, outbox]) {
      const request = index.openKeyCursor(IDBKeyRange.only(workspaceId));
      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) { cursor.delete(); cursor.continue(); }
      };
    }
    tx.objectStore(METADATA).delete(`snapshot:${workspaceId}`);
    await transactionDone(tx);
  } finally {
    db.close();
  }
}
