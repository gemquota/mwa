export type SyncEvent={eventId:string;sourceId:string;sequence:number;schemaVersion:number;occurredAt:string;correlationId:string;payload:Record<string,unknown>;originChain:string[]};
export type SyncReceipt={eventId:string;consumerId:string;status:"accepted"|"duplicate"|"rejected"|"unknown";receivedAt:string;cursor:number;reason?:string};
export type SubscriptionCursor={subscriptionId:string;sourceId:string;consumerId:string;cursor:number;updatedAt:string;schemaVersion:number};
const id=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
export function validateSyncEvent(v:unknown):v is SyncEvent{
 if(!v||typeof v!=="object")return false;const x=v as Record<string,unknown>;
 return typeof x.eventId==="string"&&id.test(x.eventId)&&typeof x.sourceId==="string"&&id.test(x.sourceId)&&Number.isSafeInteger(x.sequence)&&(x.sequence as number)>0&&Number.isSafeInteger(x.schemaVersion)&&(x.schemaVersion as number)>0&&typeof x.occurredAt==="string"&&!Number.isNaN(Date.parse(x.occurredAt))&&typeof x.correlationId==="string"&&id.test(x.correlationId)&&!!x.payload&&typeof x.payload==="object"&&!Array.isArray(x.payload)&&Array.isArray(x.originChain)&&x.originChain.every(o=>typeof o==="string"&&id.test(o))&&!x.originChain.includes(String(x.sourceId));
}
export function deliveryKey(event:Pick<SyncEvent,"sourceId"|"eventId">,consumerId:string):string{
 if(!id.test(event.sourceId)||!id.test(event.eventId)||!id.test(consumerId))throw new Error("Invalid event or consumer identity.");
 return `${event.sourceId}:${event.eventId}:${consumerId}`;
}
export function nextContiguousCursor(current:number,receipts:SyncReceipt[]):number{
 const accepted=new Set(receipts.filter(r=>r.status==="accepted"||r.status==="duplicate").map(r=>r.cursor));
 let next=current;while(accepted.has(next+1))next++;return next;
}
export function shouldRetry(receipt:SyncReceipt):boolean{return receipt.status==="unknown";}
export function shouldDeadLetter(attempts:number,maxAttempts=8):boolean{return attempts>=maxAttempts;}
export function isLoop(event:SyncEvent,consumerId:string):boolean{return event.originChain.includes(consumerId);}
