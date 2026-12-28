export type MCPAuthMode="none"|"oauth"|"api_key"|"host_managed";
export type MCPCapability={name:string;description?:string;inputSchema?:Record<string,unknown>;risk:"read"|"write"|"privileged";enabled:boolean};
export type MCPServer={id:string;name:string;endpoint:string;transport:"stdio"|"http"|"sse";authMode:MCPAuthMode;credentialRef?:string;status:"unverified"|"connected"|"degraded"|"disconnected"|"error";tools:MCPCapability[];resources:MCPCapability[];prompts:MCPCapability[];lastHealthAt?:string;ownerId:string;workspaceId:string};
export type MCPInvocationGrant={scopes:readonly string[];privilegedApproved?:boolean};
const id=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
function validEndpoint(endpoint:string,transport:MCPServer["transport"]):boolean {
 if(!endpoint.trim()||endpoint.length>2048)return false;
 if(transport==="stdio")return !/[\r\n\0]/.test(endpoint);
 try {const u=new URL(endpoint);const secure=u.protocol==="https:"&&!u.username&&!u.password&&!u.hash;const local=u.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(u.hostname)&&!u.username&&!u.password&&!u.hash;return secure||local;}catch{return false;}
}
export function validateMCPServer(v:unknown):v is MCPServer {
 if(!v||typeof v!=="object")return false;const x=v as Record<string,unknown>;
 if(typeof x.id!=="string"||!id.test(x.id)||typeof x.name!=="string"||!x.name.trim()||typeof x.endpoint!=="string"||![ "stdio","http","sse" ].includes(String(x.transport))||!validEndpoint(x.endpoint,x.transport as MCPServer["transport"])||![ "none","oauth","api_key","host_managed" ].includes(String(x.authMode))||![ "unverified","connected","degraded","disconnected","error" ].includes(String(x.status))||typeof x.ownerId!=="string"||!id.test(x.ownerId)||typeof x.workspaceId!=="string"||!id.test(x.workspaceId))return false;
 if(x.authMode!=="none"&&x.authMode!=="host_managed"&&(typeof x.credentialRef!=="string"||!id.test(x.credentialRef)))return false;
 return ["tools","resources","prompts"].every(k=>Array.isArray(x[k])&&(x[k] as unknown[]).every(c=>!!c&&typeof c==="object"&&typeof (c as Record<string,unknown>).name==="string"&&!!(c as Record<string,unknown>).name&&["read","write","privileged"].includes(String((c as Record<string,unknown>).risk))&&typeof (c as Record<string,unknown>).enabled==="boolean"));
}
export function enabledCapabilities(server:MCPServer,kind:"tools"|"resources"|"prompts"):MCPCapability[]{return server[kind].filter(x=>x.enabled);}
export function mayInvokeMCP(server:MCPServer,capability:MCPCapability,actorId:string,workspaceId:string,grant:MCPInvocationGrant={scopes:[]}):boolean {
 if(server.status!=="connected"||server.ownerId!==actorId||server.workspaceId!==workspaceId||!capability.enabled||!server.tools.some(t=>t.name===capability.name&&t.risk===capability.risk))return false;
 if(capability.risk==="read")return true;
 if(!grant.scopes.includes("mcp:write"))return false;
 return capability.risk!=="privileged"||grant.privilegedApproved===true;
}
export function rotateCredential(server:MCPServer,nextRef:string):MCPServer {
 if(server.authMode==="none"||server.authMode==="host_managed"||!id.test(nextRef))throw new Error("Credential rotation is not applicable or reference is invalid.");
 return {...server,credentialRef:nextRef,status:"unverified"};
}
