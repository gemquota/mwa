export type WorkNode={id:string;agentId:string;dependsOn:string[];state:"ready"|"running"|"blocked"|"succeeded"|"failed"|"unknown"|"verified"};
export function validateCoordinationGraph(nodes:WorkNode[]):{valid:boolean;errors:string[]} {
 const errors:string[]=[];const ids=new Set(nodes.map(n=>n.id));
 if(ids.size!==nodes.length)errors.push("Duplicate work node IDs.");
 for(const n of nodes){for(const dep of n.dependsOn){if(!ids.has(dep))errors.push(`Missing dependency ${dep} referenced by ${n.id}.`);if(dep===n.id)errors.push(`Work node ${n.id} depends on itself.`);}}
 const visiting=new Set<string>(),visited=new Set<string>();
 const byId=new Map(nodes.map(n=>[n.id,n]));
 function visit(id:string){if(visiting.has(id)){errors.push(`Dependency cycle includes ${id}.`);return;}if(visited.has(id))return;visiting.add(id);for(const dep of byId.get(id)?.dependsOn??[])if(byId.has(dep))visit(dep);visiting.delete(id);visited.add(id);}
 for(const n of nodes)visit(n.id);
 return {valid:errors.length===0,errors:[...new Set(errors)]};
}
export function planParallelWaves(nodes:WorkNode[]):string[][] {
 const check=validateCoordinationGraph(nodes);if(!check.valid)throw new Error(check.errors.join(" "));
 const pending=new Set(nodes.map(n=>n.id));const done=new Set<string>();const waves:string[][]=[];
 while(pending.size){const ready=[...pending].filter(id=>(byNode.get(id)?.dependsOn??[]).every(dep=>done.has(dep)));if(!ready.length)throw new Error("No runnable work remains; unresolved dependency barrier.");waves.push(ready.sort());for(const id of ready){pending.delete(id);done.add(id);}}
 return waves;
}
const byNode = new Map<string,WorkNode>();
export function buildParallelWaves(nodes:WorkNode[]):string[][] {
 const check=validateCoordinationGraph(nodes);if(!check.valid)throw new Error(check.errors.join(" "));
 const byId=new Map(nodes.map(n=>[n.id,n]));const pending=new Set(nodes.map(n=>n.id));const done=new Set<string>();const waves:string[][]=[];
 while(pending.size){const ready=[...pending].filter(id=>(byId.get(id)?.dependsOn??[]).every(dep=>done.has(dep)));if(!ready.length)throw new Error("Dependency barrier cannot be satisfied.");waves.push(ready.sort());for(const id of ready){pending.delete(id);done.add(id);}}
 return waves;
}
export function aggregateWorkState(nodes:WorkNode[]):WorkNode["state"] {
 if(!nodes.length)return "ready";
 if(nodes.some(n=>n.state==="failed"))return "failed";
 if(nodes.some(n=>n.state==="unknown"))return "unknown";
 if(nodes.every(n=>n.state==="verified"))return "verified";
 if(nodes.every(n=>n.state==="succeeded"||n.state==="verified"))return "succeeded";
 if(nodes.some(n=>n.state==="blocked"))return "blocked";
 if(nodes.some(n=>n.state==="running"))return "running";
 return "ready";
}
