import {describe,it,expect} from "bun:test";
import {auditEntry,evaluateCapability,type CapabilityGrant} from "./capabilityPolicy";
const grant:CapabilityGrant={id:"g1",workspaceId:"w",principalId:"p",hostId:"ww",capability:"read_file",risk:"read",grantedBy:"owner",grantedAt:"2026-12-01T00:00:00Z",approvalMode:"none"};
const req={workspaceId:"w",principalId:"p",hostId:"ww",capability:"read_file",risk:"read" as const,now:Date.parse("2026-12-28T00:00:00Z"),hostAuthorized:true,operationApproved:false};
describe("capability administration",()=>{
 it("allows only matching scoped grants",()=>expect(evaluateCapability([grant],req).allowed).toBe(true));
 it("does not let MWA bypass host authorization",()=>expect(evaluateCapability([grant],{...req,hostAuthorized:false}).allowed).toBe(false));
 it("rejects revoked and expired grants",()=>{expect(evaluateCapability([{...grant,revokedAt:"2026-12-27T00:00:00Z"}],req).allowed).toBe(false);expect(evaluateCapability([{...grant,expiresAt:"2026-12-27T00:00:00Z"}],req).allowed).toBe(false);});
 it("requires operation approval for privileged work",()=>expect(evaluateCapability([{...grant,capability:"shell",risk:"privileged",approvalMode:"per-operation"}],{...req,capability:"shell",risk:"privileged"}).allowed).toBe(false));
 it("validates immutable audit envelope identity",()=>expect(auditEntry({actorId:"p",action:"grant",targetId:"g1",timestamp:"bad",correlationId:"c",after:{enabled:true}}).valid).toBe(false));
});
