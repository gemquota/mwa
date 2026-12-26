import { useEffect, useState } from "react";
import "./parity.css";
import { Archive, Download, FilePlus2, KeyRound, Link2, RefreshCw, Search, ShieldCheck, Wrench } from "lucide-react";

const API_BASE = (import.meta.env.VITE_MWA_API_BASE_URL ?? "").replace(/\/$/, "");
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(API_BASE + path, {
    ...init, credentials: "include",
    headers: { ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...init?.headers },
  });
  if (!response.ok) throw new Error((await response.text().catch(() => "")) || `Request failed (${response.status})`);
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}
function ServiceState({ error }: { error: string }) {
  return <div className="parity-state"><strong>{error ? "Service unavailable" : "Service not configured"}</strong><p>{error || "Configure VITE_MWA_API_BASE_URL and deploy the authenticated MWA API. This surface does not invent records or simulate successful operations."}</p></div>;
}
function Panel({ title, detail, children }: { title: string; detail: string; children: React.ReactNode }) {
  return <section className="parity-panel"><header><div><span className="parity-eyebrow">MWA WORKSPACE</span><h2>{title}</h2><p>{detail}</p></div></header>{children}</section>;
}

type KnowledgeHit = { id: string; title: string; excerpt: string; source: string; sourceUri?: string; observedAt: string };
export function KnowledgeWorkspace() {
  const [query, setQuery] = useState(""); const [hits, setHits] = useState<KnowledgeHit[]>([]);
  const [memory, setMemory] = useState<{ retention: string; updatedAt: string } | null>(null);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { if (!API_BASE) return; api<{ retention: string; updatedAt: string }>("/api/v1/knowledge/memory-policy").then(setMemory).catch(e => setError(e.message)); }, []);
  async function search() { if (!API_BASE || !query.trim()) return; setBusy(true); setError(""); try { const r = await api<{ results: KnowledgeHit[] }>("/api/v1/knowledge/search", { method: "POST", body: JSON.stringify({ query: query.trim(), limit: 30 }) }); setHits(r.results ?? []); } catch(e) { setError(e instanceof Error ? e.message : "Search failed"); } finally { setBusy(false); } }
  return <Panel title="Knowledge and memory" detail="Search authorized sources with provenance, and inspect the server-defined memory retention policy.">
    {!API_BASE ? <ServiceState error="" /> : <><div className="parity-toolbar"><input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter") void search();}} placeholder="Search connected knowledge" aria-label="Search knowledge"/><button onClick={()=>void search()} disabled={busy || !query.trim()}><Search size={16}/>Search</button></div>
    <div className="parity-policy"><ShieldCheck size={18}/><div><strong>Memory retention</strong><p>{memory ? `${memory.retention} · policy updated ${new Date(memory.updatedAt).toLocaleString()}` : "Loading server policy or awaiting API."}</p></div></div>
    {error && <p className="parity-error" role="alert">{error}</p>}
    <div className="parity-results">{hits.map(hit=><article key={hit.id}><strong>{hit.title}</strong><p>{hit.excerpt}</p><small>Source: {hit.source} · observed {new Date(hit.observedAt).toLocaleString()}</small>{hit.sourceUri && <a href={hit.sourceUri} target="_blank" rel="noreferrer">Open source</a>}</article>)}{!hits.length && <p className="parity-muted">No results loaded. Search returns only sources the authenticated user is allowed to read.</p>}</div></>}
  </Panel>;
}

type FileEntry = { id: string; name: string; path: string; size: number; mediaType: string; updatedAt: string; downloadUrl?: string; preview?: string };
export function FilesWorkspace() {
  const [files,setFiles]=useState<FileEntry[]>([]); const [error,setError]=useState(""); const [busy,setBusy]=useState(false); const [preview,setPreview]=useState<FileEntry|null>(null);
  const refresh=async()=>{if(!API_BASE)return;setBusy(true);setError("");try{const r=await api<{files:FileEntry[]}>("/api/v1/files");setFiles(r.files??[]);}catch(e){setError(e instanceof Error?e.message:"Could not load files");}finally{setBusy(false);}};
  useEffect(()=>{void refresh();},[]);
  async function upload(file?:File){if(!file||!API_BASE)return;setError("");const body=new FormData();body.set("file",file);try{await api("/api/v1/files",{method:"POST",body});await refresh();}catch(e){setError(e instanceof Error?e.message:"Upload failed");}}
  async function openPreview(file:FileEntry){setPreview(file);if(file.preview!==undefined)return;try{const r=await api<{content:string}>(`/api/v1/files/${encodeURIComponent(file.id)}/preview`);setPreview({...file,preview:r.content});}catch(e){setError(e instanceof Error?e.message:"Preview unavailable");}}
  return <Panel title="Files and resources" detail="Browse, upload and preview resources exposed by authorized storage providers. Access checks happen on every server request.">
    {!API_BASE ? <ServiceState error="" /> : <><div className="parity-toolbar"><label className="parity-upload"><FilePlus2 size={16}/>Upload file<input type="file" onChange={e=>void upload(e.target.files?.[0])}/></label><button onClick={()=>void refresh()} disabled={busy}><RefreshCw size={16}/>Refresh</button></div>
    {error&&<p className="parity-error" role="alert">{error}</p>}<div className="parity-results">{files.map(file=><article key={file.id}><strong>{file.name}</strong><p>{file.path} · {(file.size/1024).toFixed(1)} KB · {file.mediaType}</p><small>Updated {new Date(file.updatedAt).toLocaleString()}</small><div className="parity-actions"><button onClick={()=>void openPreview(file)}>Preview</button>{file.downloadUrl&&<a href={file.downloadUrl}><Download size={14}/>Download</a>}</div></article>)}{!files.length&&<p className="parity-muted">No files returned by the connected storage service.</p>}</div>
    {preview&&<div className="parity-preview"><header><strong>{preview.name}</strong><button onClick={()=>setPreview(null)}>Close</button></header><pre>{preview.preview??"Loading preview…"}</pre></div>}</>}
  </Panel>;
}

type ToolRecord = { id:string; name:string; description:string; connected:boolean; scopes:string[]; risk:"low"|"medium"|"high"|"critical" };
export function ToolsWorkspace() {
  const [tools,setTools]=useState<ToolRecord[]>([]);const [error,setError]=useState("");const [selected,setSelected]=useState<ToolRecord|null>(null);const [payload,setPayload]=useState("{}");const [approval,setApproval]=useState(false);const [result,setResult]=useState("");
  const refresh=async()=>{if(!API_BASE)return;try{const r=await api<{tools:ToolRecord[]}>("/api/v1/tools");setTools(r.tools??[]);}catch(e){setError(e instanceof Error?e.message:"Tool catalogue unavailable");}};
  useEffect(()=>{void refresh();},[]);
  async function invoke(){if(!selected||!approval)return;setResult("");setError("");try{const parsed=JSON.parse(payload);const r=await api<{operationId:string;status:string}>("/api/v1/tools/"+encodeURIComponent(selected.id)+"/operations",{method:"POST",headers:{"Idempotency-Key":crypto.randomUUID()},body:JSON.stringify({payload:parsed,confirmed:true})});setResult(`Operation ${r.operationId}: ${r.status}. Execution and verification are separate.`);}catch(e){setError(e instanceof Error?e.message:"Tool operation failed");}}
  return <Panel title="Tools and extensions" detail="Discover declared capabilities, inspect permission scopes and submit explicitly confirmed operations.">
    {!API_BASE ? <ServiceState error="" /> : <><div className="parity-toolbar"><button onClick={()=>void refresh()}><RefreshCw size={16}/>Refresh catalogue</button></div>{error&&<p className="parity-error" role="alert">{error}</p>}
    <div className="parity-tool-grid">{tools.map(tool=><button key={tool.id} className={selected?.id===tool.id?"is-selected":""} onClick={()=>{setSelected(tool);setApproval(false);setResult("");}}><Wrench size={17}/><strong>{tool.name}</strong><span>{tool.description}</span><small>{tool.connected?"Connected":"Not connected"} · {tool.risk} risk</small></button>)}</div>
    {selected&&<div className="parity-tool-detail"><h3>{selected.name}</h3><p>Requested scopes: {selected.scopes.join(", ")||"None declared"}</p><label>Operation payload (JSON)<textarea value={payload} onChange={e=>setPayload(e.target.value)} rows={4}/></label><label className="parity-confirm"><input type="checkbox" checked={approval} onChange={e=>setApproval(e.target.checked)}/>I reviewed the target, payload and requested scopes and authorize submitting this operation for server-side policy checks.</label><button disabled={!approval||!selected.connected} onClick={()=>void invoke()}><KeyRound size={15}/>Submit operation</button></div>}
    {result&&<p className="parity-result" role="status">{result}</p>}</>}
  </Panel>;
}
