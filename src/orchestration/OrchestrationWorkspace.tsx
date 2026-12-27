import { useCallback, useEffect, useState } from "react";
import { Activity, Bot, GitBranch, MessageSquare, Network, Plus, RefreshCw, Send, Workflow } from "lucide-react";
import { canTransitionWorkflow, validateAgentRegistration, validateAgentMessage, type AgentRegistration, type AgentMessage, type DelegationRecord, type WorkflowRecord } from "./protocol";
import "./orchestration.css";
import { CoordinationPlanner } from "./CoordinationPlanner";

const API = (import.meta.env.VITE_MWA_API_BASE_URL ?? "").replace(/\/$/, "");
type Tab = "central" | "agents" | "messages" | "delegations" | "workflows" | "planning";
async function request<T>(path: string, init?: RequestInit): Promise<T> {
 const r = await fetch(API + path, { ...init, credentials: "include", headers: { Accept: "application/json", ...(init?.body ? { "Content-Type": "application/json" } : {}), ...init?.headers } });
 if (!r.ok) throw new Error((await r.text().catch(() => "")) || `MWA API request failed (${r.status})`);
 return r.status === 204 ? undefined as T : r.json() as Promise<T>;
}
export function OrchestrationWorkspace({ initialTab = "agents" }: { initialTab?: Tab }) {
 const [tab,setTab] = useState<Tab>(initialTab);
 const [agents,setAgents] = useState<AgentRegistration[]>([]);
 const [messages,setMessages] = useState<AgentMessage[]>([]);
 const [delegations,setDelegations] = useState<DelegationRecord[]>([]);
 const [workflows,setWorkflows] = useState<WorkflowRecord[]>([]);
 const [recipient,setRecipient] = useState("");
 const [content,setContent] = useState("");
 const [task,setTask] = useState("");
 const [agentId,setAgentId] = useState("");
 const [workflowTitle,setWorkflowTitle] = useState("");
 const [error,setError] = useState("");
 const [notice,setNotice] = useState("");
 const [busy,setBusy] = useState(false);
 const refresh = useCallback(async () => {
  if (!API) return; setBusy(true); setError("");
  try {
   const [a,m,d,w] = await Promise.all([
    request<{agents:unknown[]}>("/api/v1/agents"),
    request<{messages:unknown[]}>("/api/v1/agent-messages"),
    request<{delegations:DelegationRecord[]}>("/api/v1/delegations"),
    request<{workflows:WorkflowRecord[]}>("/api/v1/workflows")
   ]);
   setAgents((a.agents ?? []).filter(validateAgentRegistration));
   setMessages((m.messages ?? []).filter(validateAgentMessage));
   setDelegations(d.delegations ?? []); setWorkflows(w.workflows ?? []);
  } catch(e) { setError(e instanceof Error ? e.message : "Coordination data unavailable"); }
  finally { setBusy(false); }
 },[]);
 useEffect(()=>{ void refresh(); },[refresh]);
 async function act(path:string, body:unknown, success:string) {
  setBusy(true);setError("");setNotice("");
  try { await request(path,{method:"POST",headers:{"Idempotency-Key":crypto.randomUUID()},body:JSON.stringify(body)});setNotice(success);await refresh(); }
  catch(e){setError(e instanceof Error?e.message:"Operation rejected");}
  finally{setBusy(false);}
 }
 return <section className="orch-shell">
  <header className="orch-header"><div><span>ORCHESTRATION CONTROL PLANE</span><h2>Agents & coordination</h2><p>Registry, authenticated messages, delegation and resumable workflow records.</p></div><button onClick={()=>void refresh()} disabled={busy}><RefreshCw size={15}/> Refresh</button></header>
  {!API && <p className="orch-warning">MWA API is not configured. These panels remain disconnected; no local fake registry is substituted.</p>}
  <nav className="orch-tabs" aria-label="Orchestration sections">{(["central","agents","messages","delegations","workflows","planning"] as Tab[]).map(t=><button key={t} className={tab===t?"selected":""} onClick={()=>setTab(t)}>{t==="central"?<Network size={15}/>:t==="agents"?<Bot size={15}/>:t==="messages"?<MessageSquare size={15}/>:t==="delegations"?<GitBranch size={15}/>:<Workflow size={15}/>} {t==="planning"?"planning":t}</button>)}</nav>
  {error&&<p className="orch-error" role="alert">{error}</p>}{notice&&<p className="orch-notice" role="status">{notice}</p>}
  {tab==="central"&&<div className="orch-grid"><article><h3><Network size={16}/> Central bridge</h3><p>Central's repository ledger is a coordination record, not an authenticated transport. This adapter routes through the MWA API, which must authenticate the caller, bind the actor and authorize the workspace.</p><dl><dt>Discovery</dt><dd>GET /api/v1/hosts/central/capabilities</dd><dt>Message ingestion</dt><dd>POST /api/v1/central/messages</dd><dt>Execution correlation</dt><dd>POST /api/v1/central/events</dd><dt>Trust status</dt><dd>Independent host handshake required</dd></dl><button disabled={!API||busy} onClick={()=>void act("/api/v1/central/handshake",{protocol:"mwa-host/1",requestedCapabilities:["agents.discover","messages.send","events.append"]},"Handshake request submitted. Await a host-signed result before marking Central connected.")}>Request Central handshake</button></article><article><h3><Activity size={16}/> Coordination boundary</h3><p>Central messages retain message/thread IDs and provenance. A sender field alone never authenticates an agent. Repository inbox routing remains a file operation, not a live bridge.</p><p className="orch-muted">No Central API receiver or cryptographic host identity was verified in this pass.</p></article></div>}
  {tab==="agents"&&<><div className="orch-toolbar"><strong>{agents.length} registered agent records</strong><span>Expired records are excluded by server policy, not silently trusted by the browser.</span></div><div className="orch-list">{agents.map(a=><article key={a.agentId}><div><strong>{a.displayName}</strong><small>{a.agentId} · {a.kind} · host {a.hostId}</small><small>{a.capabilities.map(c=>c.id+" ["+c.risk+"]").join(" · ")||"No capabilities"}</small></div><span className={"orch-state "+a.state}>{a.state}</span></article>)}{!agents.length&&<p className="orch-muted">No verified agent registrations returned.</p>}</div><div className="orch-form"><h3>Register / refresh agent manifest</h3><p>Registration must be host-authenticated. A browser-supplied manifest is a proposal, not proof of agent identity.</p><label>Host ID<input value={agentId} onChange={e=>setAgentId(e.target.value)} placeholder="muse-primary"/></label><button disabled={!API||busy||!agentId.trim()} onClick={()=>void act("/api/v1/agents/registrations",{hostId:agentId.trim(),protocol:"mwa-host/1",refresh:true},"Registration refresh requested; only the host's validated manifest may become active.")}><Plus size={15}/> Request host registration</button></div></>}
  {tab==="messages"&&<><div className="orch-form"><h3>Send agent message</h3><label>Recipient agent ID<input value={recipient} onChange={e=>setRecipient(e.target.value)}/></label><label>Message<textarea value={content} onChange={e=>setContent(e.target.value)} rows={3} maxLength={8000}/></label><button disabled={!API||busy||!recipient.trim()||!content.trim()} onClick={()=>void act("/api/v1/agent-messages",{recipientIds:[recipient.trim()],content:content.trim(),sourceRefs:[],correlationId:crypto.randomUUID()},"Message accepted by MWA API. Delivery remains a separate state.")}><Send size={15}/> Send message</button></div><div className="orch-list">{messages.map(m=><article key={m.messageId}><div><strong>{m.senderId} → {m.recipientIds.join(", ")}</strong><small>{m.content}</small><small>Thread {m.threadId} · {m.correlationId}</small></div><span className={"orch-state "+m.delivery}>{m.delivery}</span></article>)}{!messages.length&&<p className="orch-muted">No message records returned.</p>}</div></>}
  {tab==="delegations"&&<><div className="orch-form"><h3>Create delegated operation</h3><label>Target agent ID<input value={agentId} onChange={e=>setAgentId(e.target.value)} placeholder="agent-id"/></label><label>Task instruction<textarea value={task} onChange={e=>setTask(e.target.value)} rows={3}/></label><button disabled={!API||busy||!agentId.trim()||!task.trim()} onClick={()=>void act("/api/v1/delegations",{agentId:agentId.trim(),instruction:task.trim(),correlationId:crypto.randomUUID(),parentId:null},"Delegation request recorded. Acceptance and execution are distinct states.")}><GitBranch size={15}/> Delegate task</button></div><div className="orch-list">{delegations.map(d=><article key={d.delegationId}><div><strong>{d.agentId} · {d.delegationId}</strong><small>Correlation {d.correlationId} · parent {d.parentId??"root"}</small><small>Capability {d.capabilityId} · expires {new Date(d.expiresAt).toLocaleString()}</small></div><span className={"orch-state "+d.state}>{d.state}</span></article>)}{!delegations.length&&<p className="orch-muted">No delegation records returned.</p>}</div></>}
  {tab==="planning"&&<CoordinationPlanner />}
  {tab==="workflows"&&<><div className="orch-form"><h3>Create workflow</h3><label>Workflow title<input value={workflowTitle} onChange={e=>setWorkflowTitle(e.target.value)} placeholder="Research, implement, verify…"/></label><button disabled={!API||busy||!workflowTitle.trim()} onClick={()=>void act("/api/v1/workflows",{title:workflowTitle.trim(),priority:"normal",dependsOn:[],steps:[],resumePolicy:"reconcile-before-retry"},"Workflow draft created. It is not running until the scheduler accepts it.")}><Plus size={15}/> Create draft</button></div><div className="orch-list">{workflows.map(w=><article key={w.workflowId}><div><strong>{w.title}</strong><small>{w.workflowId} · {w.priority} · revision {w.revision}</small><small>Dependencies: {w.dependsOn.join(", ")||"none"} · schedule {w.scheduleAt??"unscheduled"}</small><small>Legal next transitions are enforced by the server; client rule: {canTransitionWorkflow(w.state,"running")?"can resume/start":"cannot start directly"}.</small></div><span className={"orch-state "+w.state}>{w.state}</span></article>)}{!workflows.length&&<p className="orch-muted">No workflow records returned.</p>}</div></>}
  <footer className="orch-footnote">All writes require server-side session identity, workspace scope, host authorization, idempotency, audit and provenance. Client controls do not confer authority. Unknown outcomes must be reconciled before retrying.</footer>
 </section>;
}
