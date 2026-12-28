import {describe,it,expect} from "bun:test";
import {citationIsGrounded,federateKnowledge,validateKnowledgeSource,type KnowledgeHit,type KnowledgeSource} from "./federatedSearch";
const source:KnowledgeSource={id:"ww-main",kind:"ww",label:"WW",endpoint:"https://ww.example",enabled:true,maxAgeSeconds:60,workspaceId:"w",lastSuccessfulSync:"2026-12-28T00:00:00Z"};
const hit=(id:string,actor="u"):KnowledgeHit=>({id,sourceId:source.id,sourceKind:"ww",title:"Gemini notes",excerpt:"Gemini session evidence",observedAt:"2026-12-28T00:00:00Z",indexedAt:"2026-12-28T00:01:00Z",workspaceId:"w",allowedActorIds:[actor],citation:{sourceId:source.id,recordId:id,observedAt:"2026-12-28T00:00:00Z"}});
describe("federated knowledge",()=>{
 it("rejects insecure remote endpoints",()=>expect(validateKnowledgeSource({...source,endpoint:"http://ww.example"}).length).toBeGreaterThan(0));
 it("filters by workspace, actor and enabled source",()=>expect(federateKnowledge({query:"Gemini",workspaceId:"w",actorId:"u",limit:10},[source],[hit("1"),{...hit("2"),workspaceId:"other"}],Date.parse("2026-12-28T00:00:10Z")).map(x=>x.id)).toEqual(["1"]));
 it("marks stale results instead of silently hiding them",()=>expect(federateKnowledge({query:"Gemini",workspaceId:"w",actorId:"u",limit:10},[source],[hit("1")],Date.parse("2026-12-28T01:00:00Z"))[0]?.stale).toBe(true));
 it("requires source and record identity to match citation",()=>expect(citationIsGrounded({...hit("1"),citation:{...hit("1").citation,recordId:"forged"}})).toBe(false));
 it("excludes results with forged citation identity",()=>expect(federateKnowledge({query:"Gemini",workspaceId:"w",actorId:"u",limit:10},[source],[{...hit("1"),citation:{...hit("1").citation,recordId:"other"}}])).toEqual([]));
 it("returns no results for empty queries",()=>expect(federateKnowledge({query:" ",workspaceId:"w",actorId:"u",limit:10},[source],[hit("1")])).toEqual([]));
});
