import { useMemo, useState } from "react";
import { buildParallelWaves, validateCoordinationGraph, aggregateWorkState, type WorkNode } from "./coordination";

export function CoordinationPlanner() {
 const [nodes,setNodes]=useState<WorkNode[]>([]);
 const [id,setId]=useState("");const [agentId,setAgentId]=useState("");const [dependsOn,setDependsOn]=useState("");
 const [error,setError]=useState("");const [planned,setPlanned]=useState(false);
 const validation=useMemo(()=>validateCoordinationGraph(nodes),[nodes]);
 const waves=useMemo(()=>{if(!validation.valid||!nodes.length)return [];try{return buildParallelWaves(nodes);}catch{return []; }},[nodes,validation.valid]);
 function add(){const next:WorkNode={id:id.trim(),agentId:agentId.trim(),dependsOn:dependsOn.split(",").map(x=>x.trim()).filter(Boolean),state:"ready"};const check=validateCoordinationGraph([...nodes,next]);if(!next.id||!next.agentId){setError("Work ID and agent ID are required.");return;}if(!check.valid){setError(check.errors.join(" "));return;}setNodes(old=>[...old,next]);setId("");setAgentId("");setDependsOn("");setError("");setPlanned(false);}
 return <section className="orch-form"><h3>Multi-agent work planner</h3><p>Build a dependency graph, calculate parallel execution waves and identify barriers. Planning only: no agent is dispatched from this client-side planner.</p>
 <label>Work item ID<input value={id} onChange={e=>setId(e.target.value)} placeholder="research-a"/></label>
 <label>Assigned agent ID<input value={agentId} onChange={e=>setAgentId(e.target.value)} placeholder="ww-agent"/></label>
 <label>Depends on IDs, comma-separated<input value={dependsOn} onChange={e=>setDependsOn(e.target.value)} placeholder="research-b, inspect-c"/></label>
 <button onClick={add}>Add work item</button>
 {error&&<p className="orch-error" role="alert">{error}</p>}
 <div className="orch-list">{nodes.map(n=><article key={n.id}><div><strong>{n.id}</strong><small>Owner {n.agentId} · depends on {n.dependsOn.join(", ")||"nothing"}</small></div><button onClick={()=>{setNodes(old=>old.filter(x=>x.id!==n.id).map(x=>({...x,dependsOn:x.dependsOn.filter(d=>d!==n.id)})));setPlanned(false);}}>Remove</button></article>)}</div>
 {nodes.length>0&&<><p className="orch-muted">Graph status: {validation.valid?"valid":"invalid"} · aggregate state: {aggregateWorkState(nodes)}</p>{!validation.valid&&validation.errors.map(e=><p className="orch-error" key={e}>{e}</p>)}<button disabled={!validation.valid} onClick={()=>setPlanned(true)}>Calculate parallel waves</button>{planned&&waves.map((wave,i)=><article className="orch-list" key={i}><strong>Wave {i+1}</strong><p>{wave.join(" · ")}</p></article>)}</>}
 </section>;
}
