export const MWA_INTEGRATION_PROTOCOL = "mwa-host/1" as const;
export type HostKind = "muse-space" | "ww" | "central";
export type CapabilityRisk = "read" | "write" | "privileged";
export interface HostDescriptor {
  protocol: typeof MWA_INTEGRATION_PROTOCOL;
  hostId: string;
  kind: HostKind;
  displayName: string;
  baseUrl: string;
  version: string;
  capabilities: CapabilityDescriptor[];
  observedAt: string;
}
export interface CapabilityDescriptor {
  id: string;
  version: string;
  description: string;
  risk: CapabilityRisk;
  scopes: string[];
  inputSchemaUri?: string;
}
export interface DelegationRequest {
  protocol: typeof MWA_INTEGRATION_PROTOCOL;
  requestId: string;
  correlationId: string;
  idempotencyKey: string;
  actor: { mwaUserId: string; workspaceId: string };
  target: { hostId: string; capabilityId: string; capabilityVersion: string };
  scope: string[];
  input: Record<string, unknown>;
  expiresAt: string;
}
export type OperationState = "accepted" | "running" | "succeeded" | "failed" | "unknown" | "verified";
export interface DelegationReceipt {
  protocol: typeof MWA_INTEGRATION_PROTOCOL;
  requestId: string;
  hostId: string;
  operationId: string;
  state: OperationState;
  acceptedAt: string;
  evidenceUri?: string;
}
export interface HostEvent {
  protocol: typeof MWA_INTEGRATION_PROTOCOL;
  eventId: string;
  hostId: string;
  operationId: string;
  sequence: number;
  type: "state" | "evidence" | "verification";
  state: OperationState;
  occurredAt: string;
  payload: Record<string, unknown>;
}
const id=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const iso=(value:unknown)=>typeof value==="string"&&!Number.isNaN(Date.parse(value));
const safeBaseUrl=(value:unknown)=>{if(typeof value!=="string")return false;try{const u=new URL(value);return u.protocol==="https:"||(u.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(u.hostname));}catch{return false;}};
export function validateHostDescriptor(value:unknown):value is HostDescriptor {
 if(!value||typeof value!=="object")return false;const x=value as Record<string,unknown>;
 return x.protocol===MWA_INTEGRATION_PROTOCOL&&typeof x.hostId==="string"&&id.test(x.hostId)&&["muse-space","ww","central"].includes(String(x.kind))&&typeof x.displayName==="string"&&safeBaseUrl(x.baseUrl)&&typeof x.version==="string"&&iso(x.observedAt)&&Array.isArray(x.capabilities)&&x.capabilities.every(c=>{if(!c||typeof c!=="object")return false;const y=c as Record<string,unknown>;return typeof y.id==="string"&&id.test(y.id)&&typeof y.version==="string"&&typeof y.description==="string"&&["read","write","privileged"].includes(String(y.risk))&&Array.isArray(y.scopes)&&y.scopes.every(s=>typeof s==="string");});
}
export function validateDelegationRequest(value:unknown):value is DelegationRequest {
 if(!value||typeof value!=="object")return false;const x=value as Record<string,unknown>;const actor=x.actor as Record<string,unknown>|undefined;const target=x.target as Record<string,unknown>|undefined;
 return x.protocol===MWA_INTEGRATION_PROTOCOL&&typeof x.requestId==="string"&&id.test(x.requestId)&&typeof x.correlationId==="string"&&id.test(x.correlationId)&&typeof x.idempotencyKey==="string"&&x.idempotencyKey.length>=16&&!!actor&&typeof actor.mwaUserId==="string"&&typeof actor.workspaceId==="string"&&!!target&&typeof target.hostId==="string"&&typeof target.capabilityId==="string"&&typeof target.capabilityVersion==="string"&&Array.isArray(x.scope)&&x.scope.every(s=>typeof s==="string")&&!!x.input&&typeof x.input==="object"&&!Array.isArray(x.input)&&iso(x.expiresAt);
}
export function validateDelegationReceipt(value:unknown):value is DelegationReceipt {
 if(!value||typeof value!=="object")return false;const x=value as Record<string,unknown>;
 return x.protocol===MWA_INTEGRATION_PROTOCOL&&typeof x.requestId==="string"&&id.test(x.requestId)&&typeof x.hostId==="string"&&id.test(x.hostId)&&typeof x.operationId==="string"&&id.test(x.operationId)&&["accepted","running","succeeded","failed","unknown","verified"].includes(String(x.state))&&iso(x.acceptedAt);
}
