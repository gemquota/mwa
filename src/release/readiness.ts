export type ReleaseGate={id:string;label:string;required:boolean;status:"pass"|"blocked"|"fail"|"not-run";evidence?:string;evidenceCapturedAt?:string;evidenceOwner?:string;evidenceEnvironment?:string;evidenceCommit?:string};
export type ReleaseAssessment={ready:boolean;blocking:ReleaseGate[];passed:number;total:number;invalid:number};
const gateId=/^[a-z][a-z0-9-]{1,63}$/;
function validEvidence(g:ReleaseGate):boolean {
 if(typeof g.evidence!=="string"||!g.evidence.trim()||!Number.isFinite(Date.parse(g.evidenceCapturedAt??""))||typeof g.evidenceOwner!=="string"||!g.evidenceOwner.trim()||typeof g.evidenceEnvironment!=="string"||!g.evidenceEnvironment.trim()||typeof g.evidenceCommit!=="string"||!/^[a-f0-9]{40,64}$/i.test(g.evidenceCommit))return false;
 try{const u=new URL(g.evidence);return u.protocol==="https:"&&!u.username&&!u.password&&!u.hash;}catch{return false;}
}
function validGate(g:ReleaseGate):boolean {
 return !!g&&typeof g==="object"&&typeof g.id==="string"&&gateId.test(g.id)&&typeof g.label==="string"&&!!g.label.trim()&&typeof g.required==="boolean"&&["pass","blocked","fail","not-run"].includes(g.status);
}
export function assessRelease(gates:ReleaseGate[]):ReleaseAssessment {
 const ids=new Set<string>();let invalid=0;
 const duplicate=gates.some(g=>{if(!validGate(g)){invalid++;return false;}if(ids.has(g.id))return true;ids.add(g.id);return false;});
 const blocking=gates.filter(g=>g.required&&(!validGate(g)||g.status!=="pass"||!validEvidence(g))).map(g=>!validGate(g)?{id:"invalid-gate",label:"Malformed release gate definition",required:true,status:"fail" as const}:g.status==="pass"&&!validEvidence(g)?{...g,status:"fail" as const,label:g.label+" (missing or invalid evidence)"}:g);
 if(duplicate)blocking.push({id:"duplicate-gate-id",label:"Gate identifiers must be unique",required:true,status:"fail"});
 return {ready:gates.length>0&&!duplicate&&invalid===0&&blocking.length===0,blocking,passed:gates.filter(g=>validGate(g)&&g.status==="pass"&&validEvidence(g)).length,total:gates.length,invalid};
}
export const productionReleaseGates:ReleaseGate[]=[
 {id:"ci",label:"Unit tests, typecheck and production build",required:true,status:"not-run"},
 {id:"auth",label:"Server authentication and authorization acceptance",required:true,status:"blocked"},
 {id:"persistence",label:"Durable persistence, backup and restore drill",required:true,status:"blocked"},
 {id:"hosts",label:"Muse, WW and Central host round-trip acceptance",required:true,status:"blocked"},
 {id:"security",label:"Security and privacy review",required:true,status:"not-run"},
 {id:"performance",label:"Mobile performance and load-budget acceptance",required:true,status:"not-run"},
 {id:"reliability",label:"Retry, recovery, replay and failure-injection acceptance",required:true,status:"not-run"},
 {id:"device",label:"Android browser and desktop browser acceptance",required:true,status:"not-run"},
 {id:"accessibility",label:"Keyboard, screen-reader and reduced-motion acceptance",required:true,status:"not-run"},
 {id:"monitoring",label:"Monitoring, alerting and rollback rehearsal",required:true,status:"not-run"}
];
