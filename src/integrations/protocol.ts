export const MWA_INTEGRATION_PROTOCOL = "mwa-host/1" as const;
export type HostKind = "muse-space" | "ww" | "central";
export type CapabilityRisk = "read" | "write" | "privileged";
export interface HostDescriptor { protocol:typeof MWA_INTEGRATION_PROTOCOL; hostId:string; kind:HostKind; displayName:string; baseUrl:string; version:string; capabilities:CapabilityDescriptor[]; observedAt:string; }
export interface CapabilityDescriptor { id:string; version:string; description:string; risk:CapabilityRisk; scopes:string[]; inputSchemaUri?:string; }
export interface DelegationRequest { protocol:typeof MWA_INTEGRATION_PROTOCOL; requestId:string; correlationId:string; idempotencyKey:string; actor:{mwaUserId:string;workspaceId:string}; target:{hostId:string;capabilityId:string;capabilityVersion:string}; scope:string[]; input:Record<string,unknown>; expiresAt:string; }
export type OperationState = "accepted"|"running"|"succeeded"|"failed"|"unknown"|"verified";
export interface DelegationReceipt { protocol:typeof MWA_INTEGRATION_PROTOCOL; requestId:string; hostId:string; operationId:string; state:OperationState; acceptedAt:string; evidenceUri?:string; }
export interface HostEvent { protocol:typeof MWA_INTEGRATION_PROTOCOL; eventId:string; hostId:string; operationId:string; sequence:number; type:"state"|"evidence"|"verification"; state:OperationState; occurredAt:string; payload:Record<string,unknown>; }
const id=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const iso=(v:unknown)=>typeof v==="string"&&!Number.isNaN(Date.parse(v));
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const safeBaseUrl=(v:unknown)=>{if(typeof v!=="string")return false;try{const u=new URL(v);return (u.protocol==="https:"&&!u.username&&!u.password)||(u.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(u.hostname)&&!u.username&&!u.password);}catch{return false;}};
export function validateHostDescriptor(value:unknown):value is HostDescriptor {
 if(!object(value))return false;const x=value;
 return x.protocol===MWA_INTEGRATION_PROTOCOL&&typeof x.hostId==="string"&&id.test(x.hostId)&&["muse-space","ww","central"].includes(String(x.kind))&&typeof x.displayName==="string"&&!!x.displayName.trim()&&safeBaseUrl(x.baseUrl)&&typeof x.version==="string"&&!!x.version&&iso(x.observedAt)&&Array.isArray(x.capabilities)&&x.capabilities.every(c=>{if(!object(c))return false;return typeof c.id==="string"&&id.test(c.id)&&typeof c.version==="string"&&!!c.version&&typeof c.description==="string"&&["read","write","privileged"].includes(String(c.risk))&&Array.isArray(c.scopes)&&c.scopes.every(s=>typeof s==="string"&&!!s.trim());});
}
export function validateDelegationRequest(value:unknown):value is DelegationRequest {
 if(!object(value))return false;const x=value;const actor=x.actor;const target=x.target;
 return x.protocol===MWA_INTEGRATION_PROTOCOL&&typeof x.requestId==="string"&&id.test(x.requestId)&&typeof x.correlationId==="string"&&id.test(x.correlationId)&&typeof x.idempotencyKey==="string"&&x.idempotencyKey.length>=16&&object(actor)&&typeof actor.mwaUserId==="string"&&id.test(actor.mwaUserId)&&typeof actor.workspaceId==="string"&&id.test(actor.workspaceId)&&object(target)&&typeof target.hostId==="string"&&id.test(target.hostId)&&typeof target.capabilityId==="string"&&id.test(target.capabilityId)&&typeof target.capabilityVersion==="string"&&!!target.capabilityVersion&&Array.isArray(x.scope)&&x.scope.length>0&&x.scope.every(s=>typeof s==="string"&&!!s.trim())&&object(x.input)&&iso(x.expiresAt);
}
export function validateDelegationReceipt(value:unknown):value is DelegationReceipt {
 if(!object(value))return false;const x=value;
 if(x.protocol!==MWA_INTEGRATION_PROTOCOL||typeof x.requestId!=="string"||!id.test(x.requestId)||typeof x.hostId!=="string"||!id.test(x.hostId)||typeof x.operationId!=="string"||!id.test(x.operationId)||!["accepted","running","succeeded","failed","unknown","verified"].includes(String(x.state))||!iso(x.acceptedAt))return false;
 return x.state!=="verified";
}
export function validateHostEvent(value:unknown):value is HostEvent {
 if(!object(value))return false;const x=value;
 if(x.protocol!==MWA_INTEGRATION_PROTOCOL||typeof x.eventId!=="string"||!id.test(x.eventId)||typeof x.hostId!=="string"||!id.test(x.hostId)||typeof x.operationId!=="string"||!id.test(x.operationId)||!Number.isSafeInteger(x.sequence)||(x.sequence as number)<1||!["state","evidence","verification"].includes(String(x.type))||!["accepted","running","succeeded","failed","unknown","verified"].includes(String(x.state))||!iso(x.occurredAt)||!object(x.payload))return false;
 if(x.type==="verification")return x.state==="verified"&&typeof x.payload.evidenceUri==="string"&&!!x.payload.evidenceUri.trim()&&typeof x.payload.executorId==="string"&&id.test(x.payload.executorId)&&typeof x.payload.verifierId==="string"&&id.test(x.payload.verifierId)&&x.payload.verifierId!==x.payload.executorId;
 return x.state!=="verified";
}
