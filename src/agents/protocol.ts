export type AgentEventType = "status" | "tool.started" | "tool.completed" | "output" | "completed" | "failed";
export type AgentEvent = {
  type: AgentEventType;
  id?: string;
  label?: string;
  tool?: string;
  summary?: string;
  text?: string;
  status?: string;
  timestamp?: string;
};

export function parseSseFrame(frame: string): AgentEvent | null {
  const data = frame.split(/\r?\n/)
    .filter(line => line.startsWith("data:"))
    .map(line => line.slice(5).trimStart())
    .join("\n");
  if (!data) return null;
  const parsed: unknown = JSON.parse(data);
  if (!parsed || typeof parsed !== "object" || !("type" in parsed)) return null;
  const event = parsed as AgentEvent;
  const allowed: AgentEventType[] = ["status", "tool.started", "tool.completed", "output", "completed", "failed"];
  return allowed.includes(event.type) ? event : null;
}
