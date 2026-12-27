import {describe,expect,test} from "bun:test";
import {deliveryKey,isLoop,nextContiguousCursor,shouldDeadLetter,shouldRetry,validateSyncEvent} from "./syncProtocol";
const event={eventId:"e1",sourceId:"ww",sequence:1,schemaVersion:1,occurredAt:"2026-12-27T00:00:00Z",correlationId:"c1",payload:{state:"done"},originChain:["mwa"]};
describe("bidirectional event sync contract",()=>{
 test("validates event envelope and rejects origin loops",()=>{expect(validateSyncEvent(event)).toBe(true);expect(validateSyncEvent({...event,originChain:["mwa","ww"]})).toBe(false);expect(isLoop({...event,originChain:["mwa","central"]},"central")).toBe(true);});
 test("uses stable consumer-scoped delivery identity",()=>expect(deliveryKey(event,"central")).toBe("ww:e1:central"));
 test("cursor advances only through contiguous durable receipts",()=>expect(nextContiguousCursor(4,[{eventId:"e6",consumerId:"m",status:"accepted",receivedAt:event.occurredAt,cursor:6},{eventId:"e5",consumerId:"m",status:"duplicate",receivedAt:event.occurredAt,cursor:5}])).toBe(6));
 test("unknown receipts retry and exhausted retries dead-letter",()=>{expect(shouldRetry({eventId:"e",consumerId:"m",status:"unknown",receivedAt:event.occurredAt,cursor:0})).toBe(true);expect(shouldDeadLetter(8)).toBe(true);expect(shouldDeadLetter(7)).toBe(false);});
});
