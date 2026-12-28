import {describe,expect,it} from "bun:test";
import {enabledCapabilities,mayInvokeMCP,rotateCredential,validateMCPServer,type MCPServer} from "./mcpRegistry";
const server:MCPServer={id:"s1",name:"Docs",endpoint:"https://mcp.example.test",transport:"http",authMode:"oauth",credentialRef:"cred1",status:"connected",ownerId:"u1",workspaceId:"w1",tools:[{name:"search",risk:"read",enabled:true},{name:"update",risk:"write",enabled:true},{name:"delete",risk:"privileged",enabled:true}],resources:[],prompts:[]};
describe("MCP registry contract",()=>{
 it("validates normalized server records",()=>expect(validateMCPServer(server)).toBe(true));
 it("rejects insecure remote endpoints and credential-bearing URLs",()=>{expect(validateMCPServer({...server,endpoint:"http://mcp.example.test"})).toBe(false);expect(validateMCPServer({...server,endpoint:"https://user:pass@mcp.example.test"})).toBe(false);});
 it("catalogues only enabled capabilities",()=>expect(enabledCapabilities({...server,tools:[...server.tools,{name:"disabled",risk:"read",enabled:false}]},"tools").map(x=>x.name)).toEqual(["search","update","delete"]));
 it("enforces connection, owner, workspace and risk grants",()=>{expect(mayInvokeMCP(server,server.tools[0],"u1","w1")).toBe(true);expect(mayInvokeMCP(server,server.tools[0],"u2","w1")).toBe(false);expect(mayInvokeMCP(server,server.tools[1],"u1","w1")).toBe(false);expect(mayInvokeMCP(server,server.tools[1],"u1","w1",{scopes:["mcp:write"]})).toBe(true);expect(mayInvokeMCP(server,server.tools[2],"u1","w1",{scopes:["mcp:write"]})).toBe(false);expect(mayInvokeMCP(server,server.tools[2],"u1","w1",{scopes:["mcp:write"],privilegedApproved:true})).toBe(true);});
 it("rotates references without exposing secret material and forces rediscovery",()=>{const next=rotateCredential(server,"cred2");expect(next.credentialRef).toBe("cred2");expect(next.status).toBe("unverified");});
 it("rejects missing credential references",()=>expect(validateMCPServer({...server,credentialRef:undefined})).toBe(false));
});
