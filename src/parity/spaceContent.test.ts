import {describe,it,expect} from "bun:test";
import {folderTree,makeLocalRecord,validateSpaceContent,visibleContent,type SpaceFolderRecord} from "./spaceContent";
import {migrateRecordV1ToV3} from "../data/migrations";
const folder=(id:string,parentId:string|null):SpaceFolderRecord=>migrateRecordV1ToV3({id,kind:"folder",workspaceId:"w",ownership:"mwa",hostId:null,revision:null,createdAt:"2026-12-01T00:00:00Z",updatedAt:"2026-12-01T00:00:00Z",updatedBy:null,provenance:{sourceSystem:"user",sourceId:id,observedAt:"2026-12-01T00:00:00Z"},syncState:"local-only",archivedAt:null,data:{name:id,parentId,sort:0}});
describe("Muse Space content parity model",()=>{
 it("validates required title, URL and date",()=>{expect(validateSpaceContent({kind:"idea",title:" "})).toContain("A title is required.");expect(validateSpaceContent({kind:"library-item",title:"x",url:"javascript:alert(1)"}).length).toBeGreaterThan(0);expect(validateSpaceContent({kind:"goal",title:"x",dueDate:"tomorrow"}).length).toBeGreaterThan(0);});
 it("detects nested folder cycles and missing parents",()=>{expect(folderTree([folder("a","b"),folder("b","a")]).valid).toBe(false);expect(folderTree([folder("a","missing")]).valid).toBe(false);});
 it("sorts pinned first and filters archived and text",()=>{const a=makeLocalRecord("idea","w",{title:"Alpha"},"2026-12-01T00:00:00Z","a");const b=makeLocalRecord("idea","w",{title:"Beta",tags:["urgent"]},"2026-12-02T00:00:00Z","b");b.data.pinned=true;const c=makeLocalRecord("idea","w",{title:"Archived"});c.data.archivedAt="2026-12-03T00:00:00Z";expect(visibleContent([a,b,c],{query:"urgent"}).map(x=>x.id)).toEqual(["b"]);expect(visibleContent([a,b,c]).map(x=>x.id)).toEqual(["b","a"]);});
});
