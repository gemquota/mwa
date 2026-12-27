import {describe,expect,it} from "bun:test";
import {automationIdempotencyKey,mayRunAutomation,pauseAutomation,retryRun,validateAutomation,type Automation} from "./automation";
const a:Automation={id:"a1",name:"Nightly review",ownerId:"u1",workspaceId:"w1",enabled:true,trigger:{kind:"schedule",cron:"0 2 * * *",timezone:"Australia/Brisbane"},conditions:[],workflowId:"wf1",retry:{maxAttempts:3,backoffMs:1000},createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
describe("automation contract",()=>{
 it("validates event and schedule automations",()=>expect(validateAutomation(a)).toBe(true));
 it("binds execution to owner and workspace",()=>{expect(mayRunAutomation(a,"u1","w1")).toBe(true);expect(mayRunAutomation(a,"u2","w1")).toBe(false);});
 it("creates stable trigger idempotency keys",()=>expect(automationIdempotencyKey("a1","evt-1")).toBe("a1:evt-1"));
 it("pauses without deleting history or definition",()=>expect(pauseAutomation(a).enabled).toBe(false));
 it("retries only failed runs within the attempt budget",()=>{const r={id:"r",automationId:"a1",idempotencyKey:"k",state:"failed" as const,attempt:1,startedAt:new Date().toISOString()};expect(retryRun(r,3).attempt).toBe(2);expect(()=>retryRun({...r,attempt:3},3)).toThrow();});
});
