import type { DataEnvelope } from "../data/types";
import { canonicalRecordKey } from "../data/migrations";
export type SpaceContentKind="idea"|"goal"|"connector"|"library-item"|"feed-topic"|"feed-item";
export type SpaceContentData={title:string;description:string;tags:string[];folderId:string|null;pinned:boolean;archivedAt:string|null;url?:string;status?:string;dueDate?:string;direction?:"inbound"|"outbound"|"bidirectional";sourceId?:string};
export type SpaceFolderData={name:string;parentId:string|null;sort:number};
export type SpaceContentRecord=DataEnvelope<SpaceContentData>;
export type SpaceFolderRecord=DataEnvelope<SpaceFolderData>;
export function normalizeTitle(value:string):string{return value.trim().replace(/\s+/g," ").slice(0,160);}
export function validateSpaceContent(input:{kind:SpaceContentKind;title:string;description:string;url?:string;dueDate?:string}):string[]{
 const errors:string[]=[];if(!normalizeTitle(input.title))errors.push("A title is required.");
 if((input.description??"").length>12000)errors.push("Description exceeds 12,000 characters.");
 if(input.url){try{const u=new URL(input.url);if(!["https:","http:"].includes(u.protocol))errors.push("Only HTTP(S) links are supported.");}catch{errors.push("Enter a valid absolute URL.");}}
 if(input.dueDate&&!/^\d{4}-\d{2}-\d{2}$/.test(input.dueDate))errors.push("Due date must use YYYY-MM-DD.");
 return errors;
}
export function folderTree(folders:SpaceFolderRecord[]):{valid:boolean;errors:string[];roots:string[]}{
 const byId=new Map(folders.map(f=>[f.id,f]));const errors:string[]=[];const ids=new Set<string>();
 for(const f of folders){if(ids.has(f.id))errors.push("Duplicate folder ID: "+f.id);ids.add(f.id);if(f.data.parentId===f.id)errors.push("Folder cannot parent itself: "+f.id);if(f.data.parentId&&!byId.has(f.data.parentId))errors.push("Missing parent folder: "+f.data.parentId);}
 for(const f of folders){const seen=new Set<string>([f.id]);let parent=f.data.parentId;while(parent){if(seen.has(parent)){errors.push("Folder cycle detected at "+f.id);break;}seen.add(parent);parent=byId.get(parent)?.data.parentId??null;}}
 return {valid:errors.length===0,errors,roots:folders.filter(f=>!f.data.parentId).map(f=>f.id)};
}
export function visibleContent(records:SpaceContentRecord[],options:{kind?:SpaceContentKind;query?:string;showArchived?:boolean;folderId?:string|null}={}):SpaceContentRecord[]{
 const q=(options.query??"").trim().toLocaleLowerCase();
 return records.filter(r=>(!options.kind||r.kind===options.kind)&&(options.showArchived||!r.data.archivedAt)&&
 (options.folderId===undefined||r.data.folderId===options.folderId)&&(!q||[r.data.title,r.data.description,...r.data.tags].join(" ").toLocaleLowerCase().includes(q)))
 .sort((a,b)=>Number(b.data.pinned)-Number(a.data.pinned)||b.updatedAt.localeCompare(a.updatedAt));
}
export function makeLocalRecord(kind:SpaceContentKind,workspaceId:string,input:{title:string;description?:string;tags?:string[];url?:string;dueDate?:string;status?:string;direction?:SpaceContentData["direction"]},now=new Date().toISOString(),id=crypto.randomUUID()):SpaceContentRecord{
 const title=normalizeTitle(input.title);const data:SpaceContentData={title,description:(input.description??"").trim(),tags:[...new Set((input.tags??[]).map(t=>t.trim().toLowerCase()).filter(Boolean))].slice(0,20),folderId:null,pinned:false,archivedAt:null,...(input.url?{url:input.url}:{}),...(input.dueDate?{dueDate:input.dueDate}:{}),...(input.status?{status:input.status}:{}),...(input.direction?{direction:input.direction}:{})};
 const record:SpaceContentRecord={id,recordKey:"",kind,workspaceId,ownership:"mwa",hostId:null,schemaVersion:2,revision:null,createdAt:now,updatedAt:now,updatedBy:null,provenance:{sourceSystem:"user",sourceId:id,sourceRevision:null,observedAt:now},syncState:"local-only",archivedAt:null,deletedAt:null,origin:"mwa-space-parity",data};record.recordKey=canonicalRecordKey(record);return record;
}
