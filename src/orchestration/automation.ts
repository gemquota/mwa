export type AutomationTrigger={kind:"event";eventType:string;source?:string}|{kind:"schedule";cron:string;timezone:string};
export type AutomationCondition={path:string;operator:"eq"|"neq"|"gt"|"gte"|"lt"|"contains"|"exists";value?:unknown};
export type Automation={id:string;name:string;ownerId:string;workspaceId:string;enabled:boolean;trigger:AutomationTrigger;conditions:AutomationCondition[];workflowId:string;retry:{maxAttempts:number;backoffMs:number};createdAt:string;updatedAt:string};
export type AutomationRun={id:string;automationId:string;idempotencyKey:string;state:"queued"|"running"|"succeeded"|"failed"|"unknown"|"cancelled";attempt:number;startedAt:string;finishedAt?:string;eventRef?:string;error?:string};
const id=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
export function validateAutomation(v:unknown):v is Automation {
 if(!v||typeof v!=="object")return false;const a=v as Record<string,any>;
 return typeof a.id==="string"&&id.test(a.id)&&typeof a.name==="string"&&!!a.name.trim()&&typeof a.ownerId==="string"&&id.test(a.ownerId)&&typeof a.workspaceId==="string"&&id.test(a.workspaceId)&&typeof a.enabled==="boolean"&&!!a.trigger&&((a.trigger.kind==="event"&&typeof a.trigger.eventType==="string"&&!!a.trigger.eventType)||(a.trigger.kind==="schedule"&&typeof a.trigger.cron==="string"&&!!a.trigger.cron&&typeof a.trigger.timezone==="string"&&!!a.trigger.timezone))&&Array.isArray(a.conditions)&&a.conditions.every((c:unknown)=>!!c&&typeof c==="object"&&typeof (c as any).path==="string"&&["eq","neq","gt","gte","lt","contains","exists"].includes((c as any).operator))&&typeof a.workflowId==="string"&&id.test(a.workflowId)&&Number.isSafeInteger(a.retry?.maxAttempts)&&a.retry.maxAttempts>=1&&Number.isFinite(a.retry?.backoffMs)&&a.retry.backoffMs>=0&&Number.isFinite(Date.parse(a.createdAt))&&Number.isFinite(Date.parse(a.updatedAt));
}
export function automationIdempotencyKey(automationId:string,triggerIdentity:string):string {
 if(!id.test(automationId)||!triggerIdentity.trim())throw new Error("Stable automation and trigger identities are required.");
 return automationId+":"+triggerIdentity;
}
export function mayRunAutomation(automation:Automation,actorId:string,workspaceId:string):boolean{return automation.enabled&&automation.ownerId===actorId&&automation.workspaceId===workspaceId;}
export function retryRun(run:AutomationRun,maxAttempts:number):AutomationRun {
 if(run.state!=="failed"||run.attempt>=maxAttempts)throw new Error("Run is not eligible for retry.");
 return {...run,state:"queued",attempt:run.attempt+1,finishedAt:undefined,error:undefined};
}
export function pauseAutomation(automation:Automation):Automation{return {...automation,enabled:false,updatedAt:new Date().toISOString()};}
