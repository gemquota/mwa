import { describe, expect, test } from "bun:test";
import { applyExecutionEvents, canVerifyExecution, validateExecutionEvent } from "./traceProtocol";
import { aggregateWorkState, buildParallelWaves, validateCoordinationGraph, type WorkNode } from "./coordination";
const base={operationId:"op1",source:"ww" as const,occurredAt:"2026-12-27T00:00:00Z",actorId:"user1",workspaceId:"ws1",correlationId:"corr1",summary:"event",evidenceRefs:[] as string[]};
describe("execution trace evidence",()=>{
 test("validates provenance-bearing sequenced events",()=>expect(validateExecutionEvent({...base,eventId:"e1",sequence:1,phase:"running"})).toBe(true));
 test("deduplicates and reports missing sequence numbers",()=>{const r=applyExecutionEvents([],[{...base,eventId:"e1",sequence:1,phase:"running"},{...base,eventId:"e1",sequence:1,phase:"running"},{...base,eventId:"e3",sequence:3,phase:"succeeded",evidenceRefs:["artifact://result"]}]);expect(r.events).toHaveLength(2);expect(r.duplicates).toEqual(["e1"]);expect(r.gaps).toEqual([2]);expect(r.cursor).toBe(1);const recovered=applyExecutionEvents(r.events,[{...base,eventId:"e2",sequence:2,phase:"observation"}],r.cursor);expect(recovered.gaps).toEqual([]);expect(recovered.cursor).toBe(3);});
 test("success is not verified without independent evidence reference",()=>{const e={...base,eventId:"e1",sequence:1,phase:"succeeded" as const,evidenceRefs:["artifact://result"]};expect(canVerifyExecution(e)).toBe(false);expect(canVerifyExecution({...e,phase:"verified",verificationRef:"review://1"})).toBe(true);});
});
describe("multi-agent dependency planning",()=>{
 const nodes:WorkNode[]=[{id:"a",agentId:"ww",dependsOn:[],state:"ready"},{id:"b",agentId:"muse",dependsOn:[],state:"ready"},{id:"c",agentId:"central",dependsOn:["a","b"],state:"ready"}];
 test("builds parallel waves and barriers",()=>expect(buildParallelWaves(nodes)).toEqual([["a","b"],["c"]]));
 test("rejects dependency cycles",()=>expect(validateCoordinationGraph([{...nodes[0],dependsOn:["c"]},...nodes.slice(1)]).valid).toBe(false));
 test("aggregate state does not hide unknown or failure",()=>{expect(aggregateWorkState(nodes)).toBe("ready");expect(aggregateWorkState([{...nodes[0],state:"unknown"}])).toBe("unknown");expect(aggregateWorkState([{...nodes[0],state:"succeeded"}])).toBe("succeeded");});
});
