export type KnowledgeSourceKind = "muse" | "mwa" | "ww" | "central";
export type KnowledgeSource = { id:string; kind:KnowledgeSourceKind; label:string; endpoint:string; enabled:boolean; lastSuccessfulSync?:string; maxAgeSeconds:number; workspaceId:string };
export type KnowledgeQuery = { query:string; workspaceId:string; actorId:string; limit:number };
export type KnowledgeHit = { id:string; sourceId:string; sourceKind:KnowledgeSourceKind; title:string; excerpt:string; uri?:string; observedAt:string; indexedAt:string; workspaceId:string; allowedActorIds:string[]; citation:{ sourceId:string; recordId:string; uri?:string; observedAt:string } };
export type FederatedResult = KnowledgeHit & { stale:boolean; ageSeconds:number; citationLabel:string };
const validDate=(v:string)=>Number.isFinite(Date.parse(v));
export function validateKnowledgeSource(s:KnowledgeSource):string[] {
 const e:string[]=[];
 if(!s.id.trim()||!s.label.trim()||!s.workspaceId.trim())e.push("Source identity, label and workspace are required.");
 try { const u=new URL(s.endpoint); if(u.protocol!=="https:" && u.hostname!=="localhost")e.push("Knowledge source endpoints must use HTTPS."); } catch { e.push("Source endpoint must be an absolute URL."); }
 if(!Number.isFinite(s.maxAgeSeconds)||s.maxAgeSeconds<0)e.push("Maximum age must be a non-negative number.");
 if(s.lastSuccessfulSync&&!validDate(s.lastSuccessfulSync))e.push("Last successful sync must be an ISO-compatible timestamp.");
 return e;
}
export function federateKnowledge(query:KnowledgeQuery,sources:KnowledgeSource[],hits:KnowledgeHit[],now=Date.now()):FederatedResult[] {
 const q=query.query.trim().toLocaleLowerCase();
 if(!q||!query.actorId.trim()||!query.workspaceId.trim())return [];
 const allowed=new Map(sources.filter(s=>s.enabled&&s.workspaceId===query.workspaceId&&validateKnowledgeSource(s).length===0).map(s=>[s.id,s]));
 const results=hits.filter(h=>{
  const s=allowed.get(h.sourceId);
  return !!s&&h.workspaceId===query.workspaceId&&h.allowedActorIds.includes(query.actorId)&&
   h.id.trim().length>0&&h.title.toLocaleLowerCase().includes(q)||!!s&&h.workspaceId===query.workspaceId&&h.allowedActorIds.includes(query.actorId)&&h.excerpt.toLocaleLowerCase().includes(q);
 }).map(h=>{
  const s=allowed.get(h.sourceId)!;const observed=Date.parse(h.observedAt);const ageSeconds=validDate(h.observedAt)?Math.max(0,Math.floor((now-observed)/1000)):Number.MAX_SAFE_INTEGER;
  return {...h,stale:ageSeconds>s.maxAgeSeconds,ageSeconds,citationLabel:`${s.label} · ${h.id}`};
 }).sort((a,b)=>Number(a.stale)-Number(b.stale)||Date.parse(b.observedAt)-Date.parse(a.observedAt)).slice(0,Math.max(1,Math.min(100,query.limit)));
 return results;
}
export function citationIsGrounded(hit:KnowledgeHit):boolean {
 return !!hit.citation.sourceId&&hit.citation.sourceId===hit.sourceId&&!!hit.citation.recordId&&hit.citation.recordId===hit.id&&validDate(hit.citation.observedAt)&&hit.citation.observedAt===hit.observedAt;
}
