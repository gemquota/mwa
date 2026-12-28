import { useEffect,useMemo,useState,type FormEvent } from "react";
import { Archive,BookOpen,Check,FolderPlus,Pin,Plus,Search,Trash2 } from "lucide-react";
import { canonicalRecordKey,migrateRecordV1ToV2 } from "../data/migrations";
import { readCachedRecords,removeLocalRecord,saveLocalRecord } from "../data/indexedDb";
import type { DataEnvelope } from "../data/types";
import { makeLocalRecord,validateSpaceContent,visibleContent,type SpaceContentKind,type SpaceContentRecord,type SpaceFolderRecord } from "./spaceContent";
import "./space-content.css";

const PROFILE_KEY="mwa.local-profile.v1";
function localProfileId(){try{let id=localStorage.getItem(PROFILE_KEY);if(!id){id=crypto.randomUUID();localStorage.setItem(PROFILE_KEY,id);}return id;}catch{return "ephemeral-"+crypto.randomUUID();}}
const WORKSPACE="mwa-local-space:"+localProfileId();
type Props={section:"ideas"|"goals"|"library"|"feed"|"organise"};
const configs:Record<Props["section"],{title:string;kinds:SpaceContentKind[];description:string}>={
 ideas:{title:"Ideas",kinds:["idea"],description:"Capture and develop ideas using the Muse Space content model."},
 goals:{title:"Goals",kinds:["goal"],description:"Track goals, due dates and lightweight progress states."},
 library:{title:"Library",kinds:["library-item"],description:"Keep references and notes with their original source links."},
 feed:{title:"Feed",kinds:["feed-topic","feed-item"],description:"Manage local research topics and saved feed references. Live feed refresh requires a connected provider."},
 organise:{title:"Organise",kinds:["idea","goal","connector","library-item","feed-topic","feed-item"],description:"Browse the unified content catalogue and its nested folders."}
};
function now(){return new Date().toISOString();}
function asRecord(value:DataEnvelope):value is SpaceContentRecord{return ["idea","goal","connector","library-item","feed-topic","feed-item"].includes(value.kind)&&value.origin==="mwa-space-parity";}
function asFolder(value:DataEnvelope):value is SpaceFolderRecord{return value.kind==="folder"&&value.origin==="mwa-space-parity";}
export function SpaceContentWorkspace({section}:Props){
 const config=configs[section];const [records,setRecords]=useState<SpaceContentRecord[]>([]);const [folders,setFolders]=useState<SpaceFolderRecord[]>([]);
 const [query,setQuery]=useState("");const [showArchived,setShowArchived]=useState(false);const [folderId,setFolderId]=useState<string|null|undefined>(undefined);
 const [title,setTitle]=useState("");const [description,setDescription]=useState("");const [url,setUrl]=useState("");const [dueDate,setDueDate]=useState("");const [kind,setKind]=useState<SpaceContentKind>(config.kinds[0]);const [newFolder,setNewFolder]=useState("");const [folderParent,setFolderParent]=useState("");
 const [error,setError]=useState("");const [notice,setNotice]=useState("");const [loading,setLoading]=useState(true);
 async function reload(){setLoading(true);setError("");try{const all=await readCachedRecords(WORKSPACE);setRecords(all.filter(asRecord));setFolders(all.filter(asFolder));}catch(e){setError(e instanceof Error?e.message:"Local browser storage is unavailable.");}finally{setLoading(false);}}
 useEffect(()=>{void reload();},[]);
 const visible=useMemo(()=>visibleContent(records,{kind:config.kinds.length===1?config.kinds[0]:undefined,query,showArchived,folderId}),[records,config,query,showArchived,folderId]);
 const folderNames=new Map(folders.map(f=>[f.id,f.data.name]));
 const folderOptions=useMemo(()=>{const out:Array<{id:string;name:string;depth:number}>=[];const walk=(parent:string|null,depth:number,seen:Set<string>)=>{for(const f of folders.filter(x=>x.data.parentId===parent).sort((a,b)=>a.data.sort-b.data.sort||a.data.name.localeCompare(b.data.name))){if(seen.has(f.id))continue;out.push({id:f.id,name:f.data.name,depth});walk(f.id,depth+1,new Set([...seen,f.id]));}};walk(null,0,new Set());return out;},[folders]);
 async function create(event:FormEvent){event.preventDefault();const validation=validateSpaceContent({kind,title,description,url,dueDate});if(validation.length){setError(validation.join(" "));return;}const record=makeLocalRecord(kind,WORKSPACE,{title,description,url:url||undefined,dueDate:dueDate||undefined},now());record.recordKey=canonicalRecordKey(record);await saveLocalRecord(record);setTitle("");setDescription("");setUrl("");setDueDate("");setNotice("Saved in this browser. It has not been synced to Muse or another device.");await reload();}
 async function createFolder(event:FormEvent){event.preventDefault();if(!newFolder.trim()){setError("Folder name is required.");return;}const id=crypto.randomUUID();const record=migrateRecordV1ToV2({id,kind:"folder",workspaceId:WORKSPACE,ownership:"mwa",hostId:null,revision:null,createdAt:now(),updatedAt:now(),updatedBy:null,provenance:{sourceSystem:"user",sourceId:id,sourceRevision:null,observedAt:now()},syncState:"local-only",archivedAt:null,data:{name:newFolder.trim().slice(0,80),parentId:folderParent||null,sort:folders.length}});record.origin="mwa-space-parity";await saveLocalRecord(record);setNewFolder("");setFolderParent("");setNotice("Folder created locally.");await reload();}
 async function update(record:SpaceContentRecord,patch:Partial<SpaceContentRecord["data"]>){const next={...record,data:{...record.data,...patch},updatedAt:now()};await saveLocalRecord(next);await reload();}
 async function remove(record:SpaceContentRecord){await removeLocalRecord(WORKSPACE,record.recordKey);setNotice("Local draft deleted.");await reload();}
 return <div className="space-content">
  <div className="space-content-banner"><div><strong>Browser-local Space content</strong><span>These records are stored in this browser's IndexedDB. They are not shared with Muse, WW, Central or other devices until an authenticated sync service exists.</span></div><span>LOCAL ONLY</span></div>
  <div className="space-content-toolbar"><label className="space-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={"Search "+config.title.toLowerCase()} aria-label="Search content"/></label><label className="space-archived"><input type="checkbox" checked={showArchived} onChange={e=>setShowArchived(e.target.checked)}/>Show archived</label><select aria-label="Filter folder" value={folderId===undefined?"all":folderId??"unfiled"} onChange={e=>setFolderId(e.target.value==="all"?undefined:e.target.value==="unfiled"?null:e.target.value)}><option value="all">All folders</option><option value="unfiled">Unfiled</option>{folderOptions.map(f=><option key={f.id} value={f.id}>{"· ".repeat(f.depth)}{f.name}</option>)}</select></div>
  <div className="space-content-columns">
   <section className="space-content-panel"><header><div><span>CREATE</span><h2>New {section==="organise"?"content":config.title.toLowerCase().replace(/s$/,"")}</h2></div><Plus size={17}/></header>
    <form onSubmit={create}><label>Type<select value={kind} onChange={e=>setKind(e.target.value as SpaceContentKind)}>{config.kinds.map(k=><option key={k} value={k}>{k.replace("-"," ")}</option>)}</select></label><label>Title<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={160} required placeholder="Give it a useful name"/></label><label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={3} maxLength={12000} placeholder="Notes, context or next steps"/></label><label>Source URL<input value={url} onChange={e=>setUrl(e.target.value)} type="url" placeholder="https://…"/></label>{kind==="goal"&&<label>Target date<input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></label>}<button type="submit"><Plus size={15}/>Save local draft</button></form>
    <div className="space-folder-create"><strong><FolderPlus size={15}/> New folder</strong><form onSubmit={createFolder}><input value={newFolder} onChange={e=>setNewFolder(e.target.value)} placeholder="Folder name" aria-label="New folder name"/><select value={folderParent} onChange={e=>setFolderParent(e.target.value)} aria-label="Parent folder"><option value="">Top level</option>{folderOptions.map(f=><option key={f.id} value={f.id}>{"· ".repeat(f.depth)}{f.name}</option>)}</select><button type="submit">Create</button></form></div>
   </section>
   <section className="space-content-panel"><header><div><span>CATALOGUE · {visible.length}</span><h2>{config.title}</h2></div><button className="space-refresh" onClick={()=>void reload()}>Refresh</button></header>
    {error&&<p className="space-error" role="alert">{error}</p>}{notice&&<p className="space-notice" role="status"><Check size={14}/>{notice}</p>}
    {loading?<p className="space-empty">Loading browser-local records…</p>:visible.length===0?<p className="space-empty">No matching local records. Nothing has been fabricated from a remote source.</p>:<div className="space-record-list">{visible.map(record=><article key={record.recordKey}><div className="space-record-head"><span>{record.kind.replace("-"," ")}</span><strong>{record.data.title}</strong><small>{record.data.folderId?folderNames.get(record.data.folderId)??"Unknown folder":"Unfiled"}</small></div><p>{record.data.description||"No description."}</p>{record.data.url&&<a href={record.data.url} target="_blank" rel="noreferrer">Open source ↗</a>}{record.data.dueDate&&<small>Due {record.data.dueDate}</small>}<div className="space-record-actions"><button onClick={()=>void update(record,{pinned:!record.data.pinned})}><Pin size={14}/>{record.data.pinned?"Unpin":"Pin"}</button><select aria-label={"Move "+record.data.title+" to folder"} value={record.data.folderId??""} onChange={e=>void update(record,{folderId:e.target.value||null})}><option value="">Unfiled</option>{folderOptions.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select><button onClick={()=>void update(record,{archivedAt:record.data.archivedAt?null:now()})}><Archive size={14}/>{record.data.archivedAt?"Restore":"Archive"}</button><button onClick={()=>void remove(record)}><Trash2 size={14}/>Delete</button></div></article>)}</div>}
   </section>
  </div>
  <p className="space-content-footnote"><BookOpen size={14}/> Muse Space's full agent, live feed refresh, connector operations, peer sync, launch and provider-side actions remain host-delegated. This workspace does not pretend to perform them.</p>
 </div>;
}
