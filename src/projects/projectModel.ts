export type ProjectState="planned"|"active"|"blocked"|"completed"|"archived";
export type ProjectTaskState="todo"|"in_progress"|"blocked"|"succeeded"|"verified";
export type ProjectMilestone={id:string;title:string;dueAt?:string;taskIds:string[]};
export type ProjectDeliverable={id:string;title:string;taskId:string;artifactRefs:string[];requiredVerification:boolean};
export type ProjectTask={id:string;title:string;assigneeIds:string[];dependsOn:string[];state:ProjectTaskState;evidenceRefs:string[];verificationRef?:string};
export type Project={id:string;name:string;ownerId:string;workspaceId:string;state:ProjectState;milestones:ProjectMilestone[];deliverables:ProjectDeliverable[];tasks:ProjectTask[];updatedAt:string};
export function validateProject(project:Project):string[] {
 const errors:string[]=[];const ids=new Set(project.tasks.map(t=>t.id));
 if(ids.size!==project.tasks.length)errors.push("Duplicate task IDs.");
 for(const task of project.tasks)for(const dep of task.dependsOn)if(!ids.has(dep)||dep===task.id)errors.push("Invalid dependency "+dep+" for "+task.id+".");
 for(const milestone of project.milestones)for(const taskId of milestone.taskIds)if(!ids.has(taskId))errors.push("Unknown task "+taskId+" in milestone "+milestone.id+".");
 for(const d of project.deliverables)if(!ids.has(d.taskId))errors.push("Unknown task "+d.taskId+" for deliverable "+d.id+".");
 const visiting=new Set<string>(),visited=new Set<string>(),byId=new Map(project.tasks.map(t=>[t.id,t]));
 const visit=(id:string)=>{if(visiting.has(id)){errors.push("Project task dependencies contain a cycle.");return;}if(visited.has(id))return;visiting.add(id);for(const dep of byId.get(id)?.dependsOn??[])if(byId.has(dep))visit(dep);visiting.delete(id);visited.add(id);};
 for(const t of project.tasks)visit(t.id);
 return [...new Set(errors)];
}
export function projectProgress(project:Project):{total:number;verified:number;percent:number;blocked:number} {
 const total=project.tasks.length,verified=project.tasks.filter(t=>t.state==="verified"&&t.evidenceRefs.length>0&&!!t.verificationRef?.trim()).length,blocked=project.tasks.filter(t=>t.state==="blocked").length;
 return {total,verified,percent:total?Math.round(verified/total*100):0,blocked};
}
export function mayEditProject(project:Project,actorId:string,workspaceId:string):boolean{return project.ownerId===actorId&&project.workspaceId===workspaceId&&project.state!=="archived";}
export function readyProjectTasks(project:Project):string[]{const completed=new Set(project.tasks.filter(t=>t.state==="verified").map(t=>t.id));return project.tasks.filter(t=>t.state==="todo"&&t.dependsOn.every(d=>completed.has(d))).map(t=>t.id).sort();}
