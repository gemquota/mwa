import {describe,it,expect} from "bun:test";
import {assessRelease,productionReleaseGates,type ReleaseGate} from "./readiness";
const evidence={evidence:"https://github.com/gemquota/mwa/actions/runs/123",evidenceCapturedAt:"2026-12-28T00:00:00.000Z",evidenceOwner:"release-operator",evidenceEnvironment:"ci",evidenceCommit:"a".repeat(40)};
const passing=():ReleaseGate[]=>productionReleaseGates.map(g=>({...g,status:"pass",...evidence}));
describe("release readiness",()=>{
 it("blocks release while any required gate is blocked or unrun",()=>expect(assessRelease(productionReleaseGates).ready).toBe(false));
 it("permits release only when every required gate passes with complete evidence",()=>{const r=assessRelease(passing());expect(r.ready).toBe(true);expect(r.blocking).toHaveLength(0);expect(r.passed).toBe(productionReleaseGates.length);});
 it("rejects a pass status without evidence",()=>{const gates=passing();gates[0]={...gates[0],evidence:undefined};const r=assessRelease(gates);expect(r.ready).toBe(false);expect(r.blocking.some(g=>g.id==="ci"&&g.status==="fail")).toBe(true);});
 it("rejects insecure, stale-shaped or incomplete evidence",()=>{const gates=passing();gates[0]={...gates[0],evidence:"http://example.test/evidence"};expect(assessRelease(gates).ready).toBe(false);gates[0]={...gates[0],...evidence,evidenceCommit:"short"};expect(assessRelease(gates).ready).toBe(false);});
 it("rejects duplicate gate identifiers",()=>expect(assessRelease([{id:"x",label:"one",required:true,status:"pass",...evidence},{id:"x",label:"two",required:true,status:"pass",...evidence}]).ready).toBe(false));
 it("rejects malformed required gate definitions",()=>{const gates=passing();gates[0]={...gates[0],id:"INVALID ID"};const r=assessRelease(gates);expect(r.ready).toBe(false);expect(r.invalid).toBeGreaterThan(0);});
});
