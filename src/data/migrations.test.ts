import {describe,it,expect} from "bun:test";
import {canonicalRecordKey,classifyRevision,mergeSnapshotRecord,migrateRecordV1ToV2,validateEnvelope} from "./migrations";
const legacy={id:"42",kind:"space" as const,workspaceId:"w",ownership:"muse-host" as const,hostId:"muse-a",revision:"r1",createdAt:"2026-12-01T00:00:00Z",updatedAt:"2026-12-02T00:00:00Z",updatedBy:null,provenance:{sourceSystem:"muse" as const,sourceId:"42",sourceRevision:"r1",observedAt:"2026-12-02T00:00:00Z"},syncState:"synced" as const,archivedAt:null,data:{name:"Example"}};
describe("canonical data migration v2",()=>{
 it("migrates legacy records without losing source identity",()=>{const v=migrateRecordV1ToV2(legacy);expect(v.schemaVersion).toBe(2);expect(v.hostId).toBe("muse-a");expect(v.recordKey).toBe(canonicalRecordKey(v));expect(validateEnvelope(v)).toEqual([]);});
 it("separates same source IDs across hosts and ownership domains",()=>{const a=migrateRecordV1ToV2(legacy);const b=migrateRecordV1ToV2({...legacy,hostId:"muse-b"});const c=migrateRecordV1ToV2({...legacy,ownership:"mwa",hostId:null});expect(new Set([a.recordKey,b.recordKey,c.recordKey]).size).toBe(3);});
 it("rejects host-owned records without host identity",()=>expect(validateEnvelope({...migrateRecordV1ToV2(legacy),hostId:null}).length).toBeGreaterThan(0));
 it("preserves pending local edits when a remote revision diverges",()=>{const local=migrateRecordV1ToV2({...legacy,syncState:"pending"});const remote=migrateRecordV1ToV2({...legacy,revision:"r2",syncState:"synced"});expect(mergeSnapshotRecord(local,remote).syncState).toBe("conflict");});
 it("rejects invalid incoming records",()=>{const bad=migrateRecordV1ToV2(legacy);bad.recordKey="wrong";expect(()=>mergeSnapshotRecord(undefined,bad)).toThrow();});
 it("distinguishes safe revision advances from conflicts and unknown versions",()=>{expect(classifyRevision("r1","r1")).toBe("same");expect(classifyRevision(null,"r2")).toBe("advance");expect(classifyRevision("r1","r2")).toBe("conflict");expect(classifyRevision("r1",null)).toBe("unknown");});
});
