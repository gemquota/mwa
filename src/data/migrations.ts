import type { DataEnvelope, DataProvenance, MutationEnvelope } from "./types";

export const CURRENT_DATA_SCHEMA_VERSION = 3;
export type LegacyEnvelope = Omit<DataEnvelope,"schemaVersion"|"recordKey"|"deletedAt"|"origin"> & {recordKey?:string} & Partial<Pick<DataEnvelope,"schemaVersion"|"recordKey"|"deletedAt"|"origin">>;
export function canonicalRecordKey(record:Pick<DataEnvelope,"kind"|"ownership"|"hostId"|"id">):string {
  return [record.ownership,record.hostId??"local",record.kind,record.id].map(encodeURIComponent).join("|");
}
export function migrateRecordV1ToV3(input:LegacyEnvelope):DataEnvelope {
  const provenance:DataProvenance=input.provenance??{sourceSystem:"user",sourceId:input.id,sourceRevision:null,observedAt:input.updatedAt};
  const ownership=input.ownership??"mwa";
  const migrated:DataEnvelope={...input,ownership,hostId:input.hostId??null,provenance,schemaVersion:CURRENT_DATA_SCHEMA_VERSION,recordKey:"",deletedAt:input.deletedAt??null,origin:input.origin??"legacy-migration"};
  migrated.recordKey=canonicalRecordKey(migrated);
  return migrated;
}
export function validateEnvelope(record:DataEnvelope):string[] {
  const errors:string[]=[];
  for(const key of ["id","workspaceId","kind"] as const)if(!record[key]?.trim())errors.push(key+" is required.");
  if(!Number.isInteger(record.schemaVersion)||record.schemaVersion!==CURRENT_DATA_SCHEMA_VERSION)errors.push("Unsupported data schema version.");
  if(!record.recordKey||record.recordKey!==canonicalRecordKey(record))errors.push("Record key does not match its ownership identity.");
  if(!Number.isFinite(Date.parse(record.createdAt))||!Number.isFinite(Date.parse(record.updatedAt)))errors.push("Created and updated timestamps must be valid.");
  if(!record.provenance?.sourceSystem||!record.provenance.sourceId||!Number.isFinite(Date.parse(record.provenance.observedAt)))errors.push("Provenance identity and observed timestamp are required.");
  if(record.ownership!=="mwa"&&!record.hostId)errors.push("Host-owned records require a host ID.");
  return errors;
}
export function classifyRevision(current:string|null,incoming:string|null):"same"|"advance"|"conflict"|"unknown" {
  if(current===incoming)return "same";
  if(current===null&&incoming!==null)return "advance";
  if(current!==null&&incoming===null)return "unknown";
  return "conflict";
}

export function mergeSnapshotRecord(current:DataEnvelope|undefined,incoming:DataEnvelope):DataEnvelope {
 const incomingErrors=validateEnvelope(incoming);
 if(incomingErrors.length)throw new Error("Incoming record is invalid: "+incomingErrors.join(" "));
 if(!current)return incoming;
 if(current.workspaceId!==incoming.workspaceId||current.recordKey!==incoming.recordKey||current.kind!==incoming.kind||current.ownership!==incoming.ownership||current.hostId!==incoming.hostId)throw new Error("Snapshot identity mismatch; refusing to merge records.");
 if(current.syncState==="pending"||current.syncState==="sending"||current.syncState==="local-only"){
  if(current.revision!==incoming.revision)return {...current,syncState:"conflict"};
 }
 const revision=classifyRevision(current.revision,incoming.revision);
 if(revision==="conflict"||revision==="unknown")return {...current,syncState:"conflict"};
 return incoming;
}

export type LegacyMutation = MutationEnvelope & Partial<Pick<MutationEnvelope,"attemptCount"|"nextAttemptAt"|"lastErrorCode"|"payloadHash"|"ownership"|"hostId"|"actorId"|"lastAttemptAt"|"sentAt"|"resolvedAt">>;
export function migrateMutationToV3(input:LegacyMutation):MutationEnvelope {
 return {...input,ownership:input.ownership??"mwa",hostId:input.hostId??"local",attemptCount:Math.max(0,Number(input.attemptCount??0)),nextAttemptAt:input.nextAttemptAt??null,lastErrorCode:input.lastErrorCode??null,payloadHash:input.payloadHash??null};
}
export function mutationDeliveryKey(m:Pick<MutationEnvelope,"workspaceId"|"idempotencyKey"|"entityKind"|"entityId">&Partial<Pick<MutationEnvelope,"ownership"|"hostId">>):string {
 return [m.workspaceId,m.ownership??"mwa",m.hostId??"local",m.entityKind,m.entityId,m.idempotencyKey].map(encodeURIComponent).join("|");
}

export function stableJson(value:unknown):string {
 if(value===null||typeof value!=="object")return JSON.stringify(value)??"undefined";
 if(Array.isArray(value))return "["+value.map(stableJson).join(",")+"]";
 const entries=Object.entries(value as Record<string,unknown>).sort(([a],[b])=>a.localeCompare(b));
 return "{"+entries.map(([key,item])=>JSON.stringify(key)+":"+stableJson(item)).join(",")+"}";
}
