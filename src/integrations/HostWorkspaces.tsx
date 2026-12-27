import { useState } from "react";
import { Activity, Cable, CheckCircle2, Link2, RefreshCw, Send, Server, ShieldCheck, Wifi } from "lucide-react";
import "./hosts.css";

const MWA_API=(import.meta.env.VITE_MWA_API_BASE_URL??"").replace(/\/$/,"");
type Host={hostId:string;kind:"muse-space"|"ww"|"central";displayName:string;baseUrl:string;version:string;status:"connected"|"degraded"|"disconnected";lastSeenAt:string|null;capabilities:string[]};
async function mwa<T>(path:string,init?:RequestInit):Promise<T>{const r=await fetch(MWA_API+path,{...init,credentials:"include",headers:{"Accept":"application/json",...(init?.body?{"Content-Type":"application/json"}:{}),...init?.headers}});if(!r.ok)throw new Error((await r.text().catch(()=>""))||`MWA API failed (${r.status})`);return r.status===204?undefined as T:r.json() as Promise<T>;}
function Panel({title,detail,children}:{title:string;detail:string;children:React.ReactNode}){return <section className="host-panel"><header><span>INTEGRATION CONTROL PLANE</span><h2>{title}</h2><p>{detail}</p></header>{children}</section>;}
export function HostsWorkspace(){const [hosts,setHosts]=useState<Host[]>([]);const [kind,setKind]=useState<Host["kind"]>("muse-space");const [name,setName]=useState("");const [url,setUrl]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");
 async function refresh(){if(!MWA_API)return;setBusy(true);setError("");try{const r=await mwa<{hosts:Host[]}>("/api/v1/hosts");setHosts(r.hosts??[]);}catch(e){setError(e instanceof Error?e.message:"Host registry unavailable");}finally{setBusy(false);}}
 async function register(){if(!MWA_API||!name.trim()||!url.trim())return;setBusy(true);setError("");setNotice("");try{const r=await mwa<{host:Host}>("/api/v1/hosts",{method:"POST",body:JSON.stringify({kind,displayName:name.trim(),baseUrl:url.trim(),protocol:"mwa-host/1"})});if(!r.host?.hostId)throw new Error("The server did not confirm host registration.");setHosts(old=>[r.host,...old.filter(x=>x.hostId!==r.host.hostId)]);setNotice("Host registered. Remote authority remains independently enforced by that host.");setName("");setUrl("");}catch(e){setError(e instanceof Error?e.message:"Host registration failed");}finally{setBusy(false);}}
 return <Panel title="Connected hosts" detail="Register Muse Space, WW and Central as independent authorities. MWA membership never grants remote host privileges.">
 {!MWA_API?<p className="host-muted">Configure the authenticated MWA API before managing host registrations.</p>:<><div className="host-toolbar"><button onClick={()=>void refresh()} disabled={busy}><RefreshCw size={15}/>Refresh hosts</button></div><div className="host-register"><h3><Link2 size={16}/>Register a host</h3><label>Host type<select value={kind} onChange={e=>setKind(e.target.value as Host["kind"])}><option value="muse-space">MWA Space / Muse</option><option value="ww">WW</option><option value="central">Central</option></select></label><label>Display name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Muse Space primary"/></label><label>Base URL<input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://host.example"/></label><button disabled={busy||!name.trim()||!url.trim()} onClick={()=>void register()}><Cable size={15}/>Register through MWA</button><small>Server must enforce HTTPS, egress allowlists, DNS/IP rebinding protection, workspace authorization and host-side handshake verification.</small></div>{error&&<p className="host-error" role="alert">{error}</p>}{notice&&<p className="host-notice" role="status">{notice}</p>}<div className="host-list">{hosts.map(host=><article key={host.hostId}><div className="host-icon"><Server size={18}/></div><section><strong>{host.displayName}</strong><p>{host.kind} · {host.version} · {host.baseUrl}</p><small>{host.capabilities.join(" · ")||"No capabilities advertised"}{host.lastSeenAt?" · seen "+new Date(host.lastSeenAt).toLocaleString():""}</small></section><span className={"host-state "+host.status}>{host.status}</span></article>)}{!hosts.length&&<p className="host-muted">No hosts returned. Registration is not proof of a successful handshake.</p>}</div></>}
 </Panel>;
}

type WWState={health:string;version?:string;database?:string;runtime?:Record<string,unknown>};
type WWTrace={id:string;at:string;operation:string;state:"dispatch"|"succeeded"|"failed"|"unknown";detail:string;evidence?:string};
export function WWWorkspace(){
 const [url,setUrl]=useState("http://127.0.0.1:8081");const [key,setKey]=useState("");const [state,setState]=useState<WWState|null>(null);
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [prompt,setPrompt]=useState("");const [review,setReview]=useState("");
 const [tool,setTool]=useState<"read_file"|"list_dir">("read_file");const [toolPath,setToolPath]=useState(".");const [toolOutput,setToolOutput]=useState("");
 const [trace,setTrace]=useState<WWTrace[]>([]);const [metering,setMetering]=useState<Record<string,unknown>|null>(null);
 const remoteToolsEnabled=state?.runtime?.remote_tool_execution_enabled===true;
 function record(operation:string,state:"dispatch"|"succeeded"|"failed"|"unknown",detail:string,evidence?:string){
  setTrace(old=>[{id:crypto.randomUUID(),at:new Date().toISOString(),operation,state,detail,evidence},...old].slice(0,40));
 }
 async function call<T>(path:string,init?:RequestInit):Promise<T>{
  const base=url.trim().replace(/\/$/,"");const r=await fetch(base+path,{...init,headers:{"X-API-Key":key,"Accept":"application/json",...(init?.body?{"Content-Type":"application/json"}:{}),...init?.headers}});
  if(!r.ok)throw new Error((await r.text().catch(()=>""))||`WW request failed (${r.status})`);
  return r.json() as Promise<T>;
 }
 async function connect(){
  setBusy(true);setError("");setState(null);record("WW health/runtime discovery","dispatch","Authenticated X-API-Key request.");
  try{const health=await call<{status:string;version:string;database:string}>("/api/v1/health");const runtime=await call<Record<string,unknown>>("/api/v1/runtime");
   setState({health:health.status,version:health.version,database:health.database,runtime});record("WW health/runtime discovery","succeeded",`WW ${health.version}; ${health.database}`,JSON.stringify(runtime));
  }catch(e){const m=e instanceof Error?e.message:"WW connection failed";setError(m);record("WW health/runtime discovery","failed",m);}
  finally{setBusy(false);}
 }
 async function geminiReview(){
  if(!prompt.trim())return;setBusy(true);setError("");setReview("");record("Gemini Web review","dispatch","Request routed through WW authenticated browser session.");
  try{const t0=performance.now();const r=await call<{status:string;provider:string;response:string;session_name:string;conversation_id?:string}>("/api/v1/providers/gemini/review",{method:"POST",body:JSON.stringify({prompt:prompt.trim(),session_name:"mwa-review"})});
   const elapsed=Math.round(performance.now()-t0);setReview(r.response);record("Gemini Web review","succeeded",`${r.provider}; ${elapsed} ms; session ${r.session_name}; conversation ${r.conversation_id??"not supplied"}`,r.response);
  }catch(e){const m=e instanceof Error?e.message:"Gemini review failed";setError(m);record("Gemini Web review","failed",m);}
  finally{setBusy(false);}
 }
 async function runReadOnlyTool(){
  if(!state)return;setBusy(true);setError("");setToolOutput("");const args=tool==="read_file"?{file_path:toolPath}:{dir_path:toolPath};
  record(`WW tool: ${tool}`,"dispatch",`Remote read-only request; path=${toolPath}`);
  try{const result=await call<Record<string,unknown>>("/tools/execute",{method:"POST",body:JSON.stringify({tool,args,session_name:"mwa-readonly"})});
   const output=typeof result.output==="string"?result.output:JSON.stringify(result,null,2);setToolOutput(output);
   const failed=result.status==="error"||output.startsWith("ERROR:")||output.startsWith("DENIED:")||output.startsWith("TOOL ERROR");
   record(`WW tool: ${tool}`,failed?"failed":"succeeded",`Remote tool response; status ${String(result.status??"unspecified")}`,output);
  }catch(e){const m=e instanceof Error?e.message:"Remote tool request failed";setError(m);record(`WW tool: ${tool}`,"unknown",m);}
  finally{setBusy(false);}
 }
 async function loadMetering(){
  setBusy(true);setError("");try{const result=await call<Record<string,unknown>>("/api/v1/stats/metering");setMetering(result);record("WW usage metering","succeeded","Read WW-local telemetry; not a Google quota API.",JSON.stringify(result));}
  catch(e){const m=e instanceof Error?e.message:"Metering unavailable";setError(m);record("WW usage metering","unknown",m);}finally{setBusy(false);}
 }
 return <Panel title="WW local runtime" detail="Discover WW, use its authenticated Gemini Web session and run explicitly exposed read-only tools. Privileged operations stay on WW's local approval path.">
 <div className="host-register"><h3><Wifi size={16}/>Connection</h3><label>WW API URL<input value={url} onChange={e=>setUrl(e.target.value)} autoComplete="url"/></label><label>WW API key<input type="password" value={key} onChange={e=>setKey(e.target.value)} autoComplete="off" placeholder="Held in memory for this page only"/></label><button disabled={busy||!key.trim()||!url.trim()} onClick={()=>void connect()}><Activity size={15}/>{busy?"Checking…":"Check WW health and runtime"}</button><small>WW uses X-API-Key and an explicit CORS allowlist. Keep port 8081 private. The key is held in component memory only.</small></div>
 {error&&<p className="host-error" role="alert">{error}</p>}{state&&<div className="host-connected"><CheckCircle2 size={17}/><div><strong>WW API reachable</strong><p>Health: {state.health} · version {state.version} · database {state.database}</p><small>Runtime: {JSON.stringify(state.runtime)}</small></div></div>}
 <div className="host-review"><h3><ShieldCheck size={16}/>Gemini Web session</h3><textarea rows={4} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Ask Gemini to review a plan or inspect a design…"/><button disabled={busy||!state||!prompt.trim()} onClick={()=>void geminiReview()}><Send size={15}/>Send through WW Gemini session</button>{review&&<pre>{review}</pre>}<small>Uses WW's existing authenticated browser session. No paid Gemini API key or exported cookie is sent to MWA.</small></div>
 <div className="host-review"><h3><Server size={16}/>Remote read-only tools</h3><label>Tool<select value={tool} onChange={e=>setTool(e.target.value as "read_file"|"list_dir")}><option value="read_file">Read workspace file</option><option value="list_dir">List workspace directory</option></select></label><label>Workspace-relative path<input value={toolPath} onChange={e=>setToolPath(e.target.value)} placeholder="README.md"/></label><button disabled={busy||!state||!remoteToolsEnabled||!toolPath.trim()} onClick={()=>void runReadOnlyTool()}><Activity size={15}/>Execute read-only tool</button>{toolOutput&&<pre>{toolOutput}</pre>}<small>WW's server currently exposes only read_file and list_dir remotely. Current runtime setting: {remoteToolsEnabled?"enabled":"disabled"}; set WW_REMOTE_TOOLS_ENABLED=1 on WW to enable this endpoint. Shell, Git mutation, writes, network and RAB actions are not exposed here.</small></div>
 <div className="host-review"><h3><Activity size={16}/>Execution observability</h3><p>{trace.length} local trace observations · execution success is not independent verification.</p><div className="host-list">{trace.map(t=><article key={t.id}><section><strong>{t.operation}</strong><p>{new Date(t.at).toLocaleString()} · {t.detail}</p>{t.evidence&&<details><summary>Captured evidence</summary><pre>{t.evidence}</pre></details>}</section><span className={"host-state "+(t.state==="succeeded"?"connected":t.state==="failed"?"disconnected":"degraded")}>{t.state}</span></article>)}{!trace.length&&<p className="host-muted">No WW operations recorded in this page session.</p>}</div><button disabled={busy||!state} onClick={()=>void loadMetering()}>Load WW usage metering</button>{metering&&<pre>{JSON.stringify(metering,null,2)}</pre>}<small>These are browser-side observations. They are not signed WW events, durable host audit records or verification evidence.</small></div>
 </Panel>;
}
