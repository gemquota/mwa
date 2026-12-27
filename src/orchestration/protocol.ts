export type AgentState = "available" | "busy" | "degraded" | "offline" | "expired";
export type AgentCapability = { id: string; version: string; risk: "read" | "write" | "privileged"; scopes: string[] };
export type AgentRegistration = { agentId: string; hostId: string; displayName: string; kind: "muse" | "ww" | "central" | "external"; state: AgentState; manifestVersion: string; capabilities: AgentCapability[]; observedAt: string; expiresAt: string };
export type AgentMessage = { messageId: string; threadId: string; senderId: string; recipientIds: string[]; content: string; sourceRefs: string[]; correlationId: string; delivery: "queued" | "accepted" | "delivered" | "read" | "failed" | "unknown"; createdAt: string };
export type DelegationState = "proposed" | "accepted" | "running" | "succeeded" | "failed" | "unknown" | "verified" | "cancelled" | "escalated";
export type DelegationRecord = { delegationId: string; parentId: string | null; correlationId: string; idempotencyKey: string; agentId: string; capabilityId: string; state: DelegationState; createdAt: string; expiresAt: string };
export type WorkflowState = "draft" | "queued" | "running" | "blocked" | "completed" | "failed" | "cancelled" | "unknown";
export type WorkflowRecord = { workflowId: string; title: string; priority: "low" | "normal" | "high" | "urgent"; state: WorkflowState; dependsOn: string[]; scheduleAt: string | null; revision: number; updatedAt: string };
const id = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const date = (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v));
export function validateAgentRegistration(v: unknown): v is AgentRegistration {
 if (!v || typeof v !== "object") return false;
 const x = v as Record<string, unknown>;
 return typeof x.agentId === "string" && id.test(x.agentId) && typeof x.hostId === "string" && id.test(x.hostId) &&
  typeof x.displayName === "string" && ["muse","ww","central","external"].includes(String(x.kind)) &&
  ["available","busy","degraded","offline","expired"].includes(String(x.state)) &&
  typeof x.manifestVersion === "string" && Array.isArray(x.capabilities) && x.capabilities.every(c => {
   if (!c || typeof c !== "object") return false; const y = c as Record<string, unknown>;
   return typeof y.id === "string" && id.test(y.id) && typeof y.version === "string" &&
    ["read","write","privileged"].includes(String(y.risk)) && Array.isArray(y.scopes) && y.scopes.every(s => typeof s === "string");
  }) && typeof x.observedAt === "string" && typeof x.expiresAt === "string" && date(x.observedAt) && date(x.expiresAt) && Date.parse(x.expiresAt) > Date.parse(x.observedAt);
}
export function validateAgentMessage(v: unknown): v is AgentMessage {
 if (!v || typeof v !== "object") return false; const x = v as Record<string, unknown>;
 return typeof x.messageId === "string" && id.test(x.messageId) && typeof x.threadId === "string" && id.test(x.threadId) &&
  typeof x.senderId === "string" && Array.isArray(x.recipientIds) && x.recipientIds.length > 0 &&
  x.recipientIds.every(r => typeof r === "string" && id.test(r)) && typeof x.content === "string" &&
  Array.isArray(x.sourceRefs) && x.sourceRefs.every(r => typeof r === "string") &&
  typeof x.correlationId === "string" && id.test(x.correlationId) &&
  ["queued","accepted","delivered","read","failed","unknown"].includes(String(x.delivery)) && date(x.createdAt);
}
export function canTransitionWorkflow(from: WorkflowState, to: WorkflowState): boolean {
 const allowed: Record<WorkflowState, WorkflowState[]> = {
  draft:["queued","cancelled"], queued:["running","blocked","cancelled","unknown"],
  running:["blocked","completed","failed","cancelled","unknown"],
  blocked:["queued","running","cancelled","unknown"], unknown:["queued","running","completed","failed","cancelled"],
  completed:[], failed:["queued"], cancelled:[]
 };
 return allowed[from].includes(to);
}
export function isTerminalDelegation(state: DelegationState): boolean {
 return ["succeeded","failed","verified","cancelled","escalated"].includes(state);
}
