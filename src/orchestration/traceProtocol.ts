export type ExecutionPhase = "dispatch" | "accepted" | "running" | "observation" | "succeeded" | "failed" | "unknown" | "verification_pending" | "verified";
export type ExecutionTraceEvent = {
 eventId: string; operationId: string; sequence: number; phase: ExecutionPhase;
 source: "mwa" | "ww" | "muse" | "central" | "rab"; occurredAt: string;
 actorId: string; workspaceId: string; correlationId: string;
 summary: string; evidenceRefs: string[]; verificationRef?: string;
};
export type TraceApplyResult = { events: ExecutionTraceEvent[]; duplicates: string[]; gaps: number[]; cursor: number };
const safeId=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
export function validateExecutionEvent(v:unknown):v is ExecutionTraceEvent {
 if(!v||typeof v!=="object")return false;const x=v as Record<string,unknown>;
 return typeof x.eventId==="string"&&safeId.test(x.eventId)&&typeof x.operationId==="string"&&safeId.test(x.operationId)&&Number.isSafeInteger(x.sequence)&&(x.sequence as number)>0&&["dispatch","accepted","running","observation","succeeded","failed","unknown","verification_pending","verified"].includes(String(x.phase))&&["mwa","ww","muse","central","rab"].includes(String(x.source))&&typeof x.occurredAt==="string"&&!Number.isNaN(Date.parse(x.occurredAt))&&typeof x.actorId==="string"&&typeof x.workspaceId==="string"&&typeof x.correlationId==="string"&&safeId.test(x.correlationId)&&typeof x.summary==="string"&&Array.isArray(x.evidenceRefs)&&x.evidenceRefs.every(e=>typeof e==="string")&&(x.verificationRef===undefined||typeof x.verificationRef==="string");
}
export function applyExecutionEvents(current:ExecutionTraceEvent[],incoming:unknown[],cursor=0):TraceApplyResult {
 const seen=new Set(current.map(e=>e.eventId));const accepted:ExecutionTraceEvent[]=[];const duplicates:string[]=[];
 for(const value of incoming){if(!validateExecutionEvent(value))continue;if(seen.has(value.eventId)){duplicates.push(value.eventId);continue;}seen.add(value.eventId);accepted.push(value);}
 accepted.sort((a,b)=>a.sequence-b.sequence||a.occurredAt.localeCompare(b.occurredAt));
 const all=[...current,...accepted].sort((a,b)=>a.sequence-b.sequence||a.occurredAt.localeCompare(b.occurredAt));
 const seqs=new Set(all.map(e=>e.sequence));const max=all.reduce((m,e)=>Math.max(m,e.sequence),cursor);const gaps:number[]=[];
 for(let n=cursor+1;n<=max;n++)if(!seqs.has(n))gaps.push(n);
 let contiguous=cursor;while(seqs.has(contiguous+1))contiguous++;
 return {events:all,duplicates,gaps,cursor:contiguous};
}
export function canVerifyExecution(event:ExecutionTraceEvent):boolean {
 return event.phase==="verified"&&event.evidenceRefs.length>0&&typeof event.verificationRef==="string"&&event.verificationRef.trim().length>0;
}
