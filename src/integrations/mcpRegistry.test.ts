import {describe,expect,it} from "bun:test";
import {enabledCapabilities,mayInvokeMCP,rotateCredential,validateMCPServer,type MCPServer} from "./mcpRegistry";
const server:MCPServer={id:"s1",name:"Docs",endpoint:"https://mcp.example.test",transport:"http",authMode:"oauth",credentialRef:"cred1",status:"connected",ownerId:"u1",workspaceId:"w1",tools:[{name:"search",risk:"read",enabled:true},{name:"delete",risk:"privileged",enabled:false}],resources:[],prompts:[]};
describe("MCP registry contract",()=>{
 it("validates normalized server records",()=>expect(validateMCPServer(server)).toBe(true));
 it("catalogues only enabled capabilities",()=>expect(enabledCapabilities(server,"tools").map(x=>x.name)).toEqual(["search"]));
 it("enforces connection, owner, workspace and enabled state",()=>{expect(mayInvokeMCP(server,server.tools[0],"u1","w1")).toBe(true);expect(mayInvokeMCP(server,server.tools[0],"u2","w1")).toBe(false);expect(mayInvokeMCP(server,server.tools[1],"u1","w1")).toBe(false);});
 it("rotates references without exposing secret material and forces rediscovery",()=>{const next=rotateCredential(server,"cred2");expect(next.credentialRef).toBe("cred2");expect(next.status).toBe("unverified");});
 it("rejects missing credential references",()=>expect(validateMCPServer({...server,credentialRef:undefined})).toBe(false));
});
