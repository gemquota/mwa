export type ReleaseGate={id:string;label:string;required:boolean;status:"pass"|"blocked"|"fail"|"not-run";evidence?:string;owner?:string};
export type ReleaseAssessment={ready:boolean;blocking:ReleaseGate[];passed:number;total:number};
export function assessRelease(gates:ReleaseGate[]):ReleaseAssessment {
 const ids=new Set<string>();const duplicate=gates.some(g=>ids.has(g.id)||!ids.add(g.id));
 const blocking=gates.filter(g=>g.required&&g.status!=="pass");
 if(duplicate)blocking.push({id:"duplicate-gate-id",label:"Gate identifiers must be unique",required:true,status:"fail"});
 return {ready:gates.length>0&&!duplicate&&blocking.length===0,blocking,passed:gates.filter(g=>g.status==="pass").length,total:gates.length};
}
export const productionReleaseGates:ReleaseGate[]=[
 {id:"ci",label:"Unit tests, typecheck and production build",required:true,status:"not-run"},
 {id:"auth",label:"Server authentication and authorization acceptance",required:true,status:"blocked"},
 {id:"persistence",label:"Durable persistence, backup and restore drill",required:true,status:"blocked"},
 {id:"hosts",label:"Muse, WW and Central host round-trip acceptance",required:true,status:"blocked"},
 {id:"security",label:"Security and privacy review",required:true,status:"not-run"},
 {id:"device",label:"Android browser and desktop browser acceptance",required:true,status:"not-run"},
 {id:"monitoring",label:"Monitoring, alerting and rollback rehearsal",required:true,status:"not-run"}
];
