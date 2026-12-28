export type CircuitState="closed"|"open"|"half_open";
export type CircuitSnapshot={state:CircuitState;failures:number;openedAt?:number;nextProbeAt?:number;probeInFlight?:boolean};
export type RetryPolicy={baseDelayMs:number;maxDelayMs:number;maxAttempts:number};
function validatePolicy(p:RetryPolicy):void {if(!Number.isFinite(p.baseDelayMs)||p.baseDelayMs<0||!Number.isFinite(p.maxDelayMs)||p.maxDelayMs<0||p.maxDelayMs<p.baseDelayMs||!Number.isSafeInteger(p.maxAttempts)||p.maxAttempts<1)throw new Error("Invalid retry policy.");}
export function retryDelay(attempt:number,policy:RetryPolicy,jitter=0):number {
 validatePolicy(policy);if(!Number.isSafeInteger(attempt)||attempt<1||!Number.isFinite(jitter)||jitter<0||jitter>1)throw new Error("Invalid retry inputs.");
 const raw=Math.min(policy.maxDelayMs,policy.baseDelayMs*2**Math.min(attempt-1,30));return Math.round(raw*(1+jitter));
}
export function shouldRetryFailure(kind:"transient"|"rate_limit"|"auth"|"permission"|"validation",attempt:number,policy:RetryPolicy):boolean {
 validatePolicy(policy);if(!Number.isSafeInteger(attempt)||attempt<1)throw new Error("Invalid retry attempt.");
 return (kind==="transient"||kind==="rate_limit")&&attempt<policy.maxAttempts;
}
export function advanceCircuit(snapshot:CircuitSnapshot,now:number,threshold:number,cooldownMs:number,success:boolean):CircuitSnapshot {
 if(!Number.isFinite(now)||!Number.isSafeInteger(threshold)||threshold<1||!Number.isFinite(cooldownMs)||cooldownMs<0||!Number.isSafeInteger(snapshot.failures)||snapshot.failures<0)throw new Error("Invalid circuit parameters.");
 if(success)return {state:"closed",failures:0,probeInFlight:false};
 const failures=snapshot.failures+1;
 if(snapshot.state==="half_open"||failures>=threshold)return {state:"open",failures,openedAt:now,nextProbeAt:now+cooldownMs,probeInFlight:false};
 return {...snapshot,failures,probeInFlight:false};
}
export function circuitAllowsRequest(snapshot:CircuitSnapshot,now:number):{allowed:boolean;next:CircuitSnapshot} {
 if(!Number.isFinite(now))throw new Error("Invalid circuit clock.");
 if(snapshot.state==="closed")return {allowed:true,next:snapshot};
 if(snapshot.state==="half_open")return snapshot.probeInFlight?{allowed:false,next:snapshot}:{allowed:true,next:{...snapshot,probeInFlight:true}};
 if((snapshot.nextProbeAt??Infinity)<=now)return {allowed:true,next:{...snapshot,state:"half_open",probeInFlight:true}};
 return {allowed:false,next:snapshot};
}
export type DeadLetter<T>={id:string;payload:T;attempts:number;reason:string;createdAt:string;replayKey:string};
export function makeDeadLetter<T>(id:string,payload:T,attempts:number,reason:string,createdAt:string,replayKey:string):DeadLetter<T>{
 if(!id||!replayKey||!Number.isSafeInteger(attempts)||attempts<1||!reason.trim()||!Number.isFinite(Date.parse(createdAt)))throw new Error("Invalid dead-letter record.");
 return {id,payload,attempts,reason,createdAt,replayKey};
}
export function credentialMayBeUsed(record:{version:number;revokedAt?:string},requiredVersion:number):boolean {
 return Number.isSafeInteger(record.version)&&record.version===requiredVersion&&!record.revokedAt;
}
export function replayAllowed(seenKeys:readonly string[],key:string):boolean{return !!key&&!seenKeys.includes(key);}
