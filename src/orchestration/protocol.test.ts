import { describe, expect, test } from "bun:test";
import { canTransitionWorkflow, isTerminalDelegation, validateAgentMessage, validateAgentRegistration } from "./protocol";
const now="2026-12-27T00:00:00.000Z";
describe("agent registry and collaboration contracts",()=>{
 test("accepts a host-observed registration with bounded expiry",()=>expect(validateAgentRegistration({agentId:"muse-agent",hostId:"muse-host",displayName:"Muse",kind:"muse",state:"available",manifestVersion:"1",capabilities:[{id:"chat.read",version:"1",risk:"read",scopes:["chat.read"]}],observedAt:now,expiresAt:"2026-12-27T01:00:00.000Z"})).toBe(true));
 test("rejects stale or malformed registrations",()=>expect(validateAgentRegistration({agentId:"muse-agent",hostId:"h",displayName:"Muse",kind:"muse",state:"available",manifestVersion:"1",capabilities:[],observedAt:now,expiresAt:now})).toBe(false));
 test("requires stable thread, sender and recipient IDs for messages",()=>expect(validateAgentMessage({messageId:"m1",threadId:"t1",senderId:"a",recipientIds:["b"],content:"hello",sourceRefs:[],correlationId:"c1",delivery:"queued",createdAt:now})).toBe(true));
 test("keeps workflow transitions explicit and terminal states closed",()=>{expect(canTransitionWorkflow("blocked","queued")).toBe(true);expect(canTransitionWorkflow("completed","running")).toBe(false);expect(canTransitionWorkflow("unknown","completed")).toBe(true);});
 test("separates successful execution from verification",()=>{expect(isTerminalDelegation("succeeded")).toBe(true);expect(isTerminalDelegation("verified")).toBe(true);expect(isTerminalDelegation("unknown")).toBe(false);});
});
