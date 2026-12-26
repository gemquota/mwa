import { describe, expect, test } from "bun:test";
import { MWA_INTEGRATION_PROTOCOL, validateDelegationReceipt, validateDelegationRequest, validateHostDescriptor } from "./protocol";
const now="2026-12-27T00:00:00.000Z";
describe("MWA host protocol v1",()=>{
 test("accepts a well-formed host descriptor",()=>expect(validateHostDescriptor({protocol:MWA_INTEGRATION_PROTOCOL,hostId:"muse-primary",kind:"muse-space",displayName:"Muse Space",baseUrl:"https://muse.example",version:"1.0",observedAt:now,capabilities:[{id:"chat.read",version:"1",description:"Read chats",risk:"read",scopes:["chat.read"]}]})).toBe(true));
 test("allows loopback HTTP but rejects insecure remote hosts",()=>{const base={protocol:MWA_INTEGRATION_PROTOCOL,hostId:"host",kind:"ww",displayName:"WW",baseUrl:"http://127.0.0.1:8081",version:"1",observedAt:now,capabilities:[]};expect(validateHostDescriptor(base)).toBe(true);expect(validateHostDescriptor({...base,baseUrl:"http://example.com"})).toBe(false);});
 test("accepts scoped delegation with idempotency and expiry",()=>expect(validateDelegationRequest({protocol:MWA_INTEGRATION_PROTOCOL,requestId:"req-1",correlationId:"corr-1",idempotencyKey:"1234567890123456",actor:{mwaUserId:"user-1",workspaceId:"ws-1"},target:{hostId:"muse-1",capabilityId:"chat.read",capabilityVersion:"1"},scope:["chat.read"],input:{chatId:"chat-1"},expiresAt:now})).toBe(true));
 test("rejects short idempotency keys",()=>expect(validateDelegationRequest({protocol:MWA_INTEGRATION_PROTOCOL,requestId:"req-1",correlationId:"corr-1",idempotencyKey:"short",actor:{mwaUserId:"u",workspaceId:"w"},target:{hostId:"h",capabilityId:"c",capabilityVersion:"1"},scope:[],input:{},expiresAt:now})).toBe(false));
 test("keeps unknown distinct from failed and verified",()=>expect(validateDelegationReceipt({protocol:MWA_INTEGRATION_PROTOCOL,requestId:"req-1",hostId:"ww-1",operationId:"op-1",state:"unknown",acceptedAt:now})).toBe(true));
});
