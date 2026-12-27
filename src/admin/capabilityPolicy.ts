export type CapabilityRisk="read"|"write"|"privileged";
export type CapabilityGrant={id:string;workspaceId:string;principalId:string;hostId:string;capability:string;risk:CapabilityRisk;grantedBy:string;grantedAt:string;expiresAt?:string;revokedAt?:string;approvalMode:"host-local"|"per-operation"|"none"};
export type CapabilityRequest={workspaceId:string;principalId:string;hostId:string;capability:string;risk:CapabilityRisk;now?:number;hostAuthorized:boolean;operationApproved:boolean};
export type CapabilityDecision={allowed:boolean;reason:string;grantId?:string};
export function evaluateCapability(grants:CapabilityGrant[],request:CapabilityRequest):CapabilityDecision {
 const now=request.now??Date.now();
 if(!request.workspaceId||!request.principalId||!request.hostId||!request.capability)return {allowed:false,reason:"Request identity is incomplete."};
 if(!request.hostAuthorized)return {allowed:false,reason:"The target host has not independently authorized this request."};
 const grant=grants.find(g=>g.workspaceId===request.workspaceId&&g.principalId===request.principalId&&g.hostId===request.hostId&&g.capability===request.capability&&g.risk===request.risk);
 if(!grant)return {allowed:false,reason:"No matching scoped capability grant exists."};
 if(grant.revokedAt)return {allowed:false,reason:"Capability grant has been revoked."};
 if(!Number.isFinite(Date.parse(grant.grantedAt))||Date.parse(grant.grantedAt)>now)return {allowed:false,reason:"Grant timestamp is invalid or in the future."};
 if(grant.expiresAt&&(!Number.isFinite(Date.parse(grant.expiresAt))||Date.parse(grant.expiresAt)<=now))return {allowed:false,reason:"Capability grant has expired."};
 if(request.risk==="privileged"&&grant.approvalMode!=="host-local"&&grant.approvalMode!=="per-operation")return {allowed:false,reason:"Privileged capability lacks host-side approval policy."};
 if(grant.approvalMode==="per-operation"&&!request.operationApproved)return {allowed:false,reason:"Per-operation approval is required."};
 if(request.risk==="privileged"&&grant.approvalMode==="host-local"&&!request.operationApproved)return {allowed:false,reason:"Host-local approval has not been evidenced."};
 return {allowed:true,reason:"Scoped grant and host authorization accepted.",grantId:grant.id};
}
export function auditEntry(input:{actorId:string;action:string;targetId:string;timestamp:string;before?:unknown;after?:unknown;correlationId:string}):{valid:boolean;errors:string[]} {
 const errors:string[]=[];
 for(const key of ["actorId","action","targetId","correlationId"] as const)if(!input[key]?.trim())errors.push(key+" is required.");
 if(!Number.isFinite(Date.parse(input.timestamp)))errors.push("timestamp must be valid.");
 if(input.before===undefined&&input.after===undefined)errors.push("At least one state snapshot is required.");
 return {valid:errors.length===0,errors};
}
