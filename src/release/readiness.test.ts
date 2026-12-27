import {describe,it,expect} from "bun:test";
import {assessRelease,productionReleaseGates} from "./readiness";
describe("release readiness",()=>{
 it("blocks release while any required gate is blocked or unrun",()=>expect(assessRelease(productionReleaseGates).ready).toBe(false));
 it("permits release only when all required gates pass",()=>expect(assessRelease(productionReleaseGates.map(g=>({...g,status:"pass" as const,evidence:"run-123"}))).ready).toBe(true));
 it("rejects duplicate gate identifiers",()=>expect(assessRelease([{id:"x",label:"one",required:true,status:"pass"},{id:"x",label:"two",required:true,status:"pass"}]).ready).toBe(false));
});
