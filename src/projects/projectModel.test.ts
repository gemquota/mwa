import {describe,expect,it} from "bun:test";
import {mayEditProject,projectProgress,readyProjectTasks,validateProject,type Project} from "./projectModel";
const p:Project={id:"p1",name:"MWA",ownerId:"u1",workspaceId:"w1",state:"active",updatedAt:new Date().toISOString(),milestones:[{id:"m1",title:"Foundation",taskIds:["t1","t2"]}],deliverables:[{id:"d1",title:"Spec",taskId:"t1",artifactRefs:["file:1"],requiredVerification:true}],tasks:[{id:"t1",title:"Design",assigneeIds:["a1"],dependsOn:[],state:"verified",evidenceRefs:["trace:1"],verificationRef:"verify:1"},{id:"t2",title:"Build",assigneeIds:["a1"],dependsOn:["t1"],state:"todo",evidenceRefs:[]}]};
describe("project management model",()=>{
 it("validates milestones, deliverables and dependency graph",()=>expect(validateProject(p)).toEqual([]));
 it("derives progress only from evidenced independent verification",()=>expect(projectProgress(p)).toEqual({total:2,verified:1,percent:50,blocked:0}));
 it("surfaces tasks only after verified dependencies",()=>expect(readyProjectTasks(p)).toEqual(["t2"]));
 it("enforces project ownership and archive lock",()=>{expect(mayEditProject(p,"u1","w1")).toBe(true);expect(mayEditProject({...p,state:"archived"},"u1","w1")).toBe(false);});
 it("rejects dependency cycles and dangling deliverables",()=>expect(validateProject({...p,deliverables:[{id:"d",title:"Bad",taskId:"missing",artifactRefs:[],requiredVerification:true}],tasks:[{...p.tasks[0],dependsOn:["t2"]},{...p.tasks[1],dependsOn:["t1"]}]}).length).toBeGreaterThan(0));
});
