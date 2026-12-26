import { useEffect, useState } from "react";
import { Bell, BookOpen, CheckCircle2, Circle, ExternalLink, HelpCircle, Sparkles } from "lucide-react";
import "./auxiliary.css";

const API_BASE=(import.meta.env.VITE_MWA_API_BASE_URL??"").replace(/\/$/,"");
async function request<T>(path:string,init?:RequestInit):Promise<T>{const r=await fetch(API_BASE+path,{...init,credentials:"include",headers:{"Accept":"application/json",...(init?.body?{"Content-Type":"application/json"}:{}),...init?.headers}});if(!r.ok)throw new Error((await r.text().catch(()=>""))||`Request failed (${r.status})`);return r.status===204?undefined as T:r.json() as Promise<T>;}
function Panel({title,detail,children}:{title:string;detail:string;children:React.ReactNode}){return <section className="aux-panel"><header><span>MWA HELP & AUXILIARY</span><h2>{title}</h2><p>{detail}</p></header>{children}</section>;}

type Notice={id:string;title:string;body:string;createdAt:string;readAt:string|null;source:string};
export function NotificationsWorkspace(){const [items,setItems]=useState<Notice[]>([]);const [error,setError]=useState("");const [loading,setLoading]=useState(true);
 const refresh=()=>{if(!API_BASE){setLoading(false);return;}setLoading(true);request<{notifications:Notice[]}>("/api/v1/notifications").then(r=>setItems(r.notifications??[])).catch(e=>setError(e instanceof Error?e.message:"Notifications unavailable")).finally(()=>setLoading(false));};
 useEffect(()=>{refresh();},[]);
 async function mark(item:Notice){try{await request("/api/v1/notifications/"+encodeURIComponent(item.id)+"/read",{method:"POST"});setItems(old=>old.map(n=>n.id===item.id?{...n,readAt:new Date().toISOString()}:n));}catch(e){setError(e instanceof Error?e.message:"Could not update notification");}}
 return <Panel title="Notifications" detail="A server-owned inbox. Read state is changed only after the MWA service confirms the operation.">
 {!API_BASE?<p className="aux-muted">Configure the authenticated MWA API to load notifications. No local fake inbox is shown.</p>:<><div className="aux-toolbar"><span>{items.filter(x=>!x.readAt).length} unread</span><button onClick={refresh}>Refresh</button></div>{error&&<p className="aux-error" role="alert">{error}</p>}{loading?<p className="aux-muted">Loading notifications…</p>:items.map(item=><article className="aux-notice" key={item.id}><div>{item.readAt?<Circle size={15}/>:<Bell size={15}/>}</div><section><strong>{item.title}</strong><p>{item.body}</p><small>{item.source} · {new Date(item.createdAt).toLocaleString()}</small></section>{!item.readAt&&<button onClick={()=>void mark(item)}>Mark read</button>}</article>)}{!items.length&&!loading&&<p className="aux-muted">No notifications returned.</p>}</>}
 </Panel>;
}

const steps=[["identity","Establish your MWA identity and workspace membership."],["space","Connect the shared MWA Space implementation."],["runtime","Configure an independently authorized runtime such as WW."],["policy","Review workspace roles, approval defaults and remote scopes."],["verify","Run a harmless read-only health check for each connected host."]];
export function HelpWorkspace(){const [done,setDone]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem("mwa.onboarding.v1")??"[]").filter((x:string)=>steps.some(s=>s[0]===x));}catch{return [];}});
 function toggle(id:string){setDone(old=>{const next=old.includes(id)?old.filter(x=>x!==id):[...old,id];try{localStorage.setItem("mwa.onboarding.v1",JSON.stringify(next));}catch{}return next;});}
 return <div className="aux-stack"><Panel title="Help and documentation" detail="Product guides and operational boundaries. Documentation links open the maintained repository sources.">
 <div className="aux-links"><a href="https://github.com/gemquota/mwa" target="_blank" rel="noreferrer"><BookOpen size={17}/><span><strong>MWA repository</strong><small>Primary web application and integration contracts</small></span><ExternalLink size={14}/></a><a href="https://github.com/gemquota/muse/tree/main/docs/mwa-development-roadmap" target="_blank" rel="noreferrer"><HelpCircle size={17}/><span><strong>Development roadmap</strong><small>Pass specifications, evidence and known blockers</small></span><ExternalLink size={14}/></a><a href="https://github.com/gemquota/ww" target="_blank" rel="noreferrer"><Sparkles size={17}/><span><strong>WW documentation</strong><small>Local runtime, Gemini Web and tool approval model</small></span><ExternalLink size={14}/></a></div>
 </Panel><Panel title="Getting started" detail="A local checklist saved in this browser. It records progress only, not security or deployment acceptance.">
 <div className="aux-checklist">{steps.map(([id,label])=><label key={id}><input type="checkbox" checked={done.includes(id)} onChange={()=>toggle(id)}/>{done.includes(id)?<CheckCircle2 size={17}/>:<Circle size={17}/>}<span>{label}</span></label>)}</div><p className="aux-muted">{done.length} of {steps.length} steps checked on this device.</p>
 </Panel></div>;
}
