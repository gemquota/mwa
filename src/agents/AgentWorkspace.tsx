import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Bot, CheckCircle2, CircleAlert, Clock3, LoaderCircle, Play, Square, Wrench } from "lucide-react";
import { parseSseFrame, type AgentEvent } from "./protocol";
import "./agents.css";

type Invocation = { invocationId: string; chatId: string; status: string };
type ToolRecord = { id: string; name: string; status: "running" | "completed" | "failed"; summary?: string };
const API_BASE = (import.meta.env.VITE_MWA_API_BASE_URL ?? "").replace(/\/$/, "");

export function AgentWorkspace() {
  const [prompt, setPrompt] = useState("");
  const [contextChatId, setContextChatId] = useState("");
  const [invocation, setInvocation] = useState<Invocation | null>(null);
  const [status, setStatus] = useState("idle");
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [tools, setTools] = useState<ToolRecord[]>([]);
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  function applyEvent(event: AgentEvent) {
    setEvents(current => [...current, event].slice(-100));
    if (event.type === "status") setStatus(event.status || event.label || "working");
    if (event.type === "tool.started") {
      setTools(current => [...current, { id: event.id || crypto.randomUUID(), name: event.tool || event.label || "Host tool", status: "running" }]);
    }
    if (event.type === "tool.completed") {
      setTools(current => current.map(tool => tool.id === event.id || tool.name === (event.tool || event.label) ? { ...tool, status: "completed", summary: event.summary } : tool));
    }
    if (event.type === "output" && event.text) setOutput(current => current + event.text);
    if (event.type === "completed") { if (event.text) setOutput(current => current + event.text); setStatus("completed"); setBusy(false); controllerRef.current = null; }
    if (event.type === "failed") { setStatus("failed"); setError(event.summary || event.text || "The Muse host reported an execution failure."); setBusy(false); controllerRef.current = null; }
  }

  async function consumeEvents(url: string, controller: AbortController) {
    const response = await fetch(url, { credentials: "include", headers: { Accept: "text/event-stream" }, signal: controller.signal });
    if (!response.ok) throw new Error("Agent event stream unavailable (" + response.status + ").");
    if (!response.body) throw new Error("The browser did not receive a readable event stream.");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let terminalEvent: "completed" | "failed" | null = null;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() || "";
      for (const frame of frames) {
        const event = parseSseFrame(frame);
        if (event) {
          if (event.type === "completed" || event.type === "failed") terminalEvent = event.type;
          applyEvent(event);
        }
      }
    }
    if (buffer.trim()) {
      const event = parseSseFrame(buffer);
      if (event) {
        if (event.type === "completed" || event.type === "failed") terminalEvent = event.type;
        applyEvent(event);
      }
    }
    if (!controller.signal.aborted && controllerRef.current === controller) {
      setBusy(false);
      setStatus(terminalEvent || "stream-ended");
      if (!terminalEvent) setError("The event stream ended before a terminal result. The invocation may still be running; refresh its host status before retrying.");
      controllerRef.current = null;
    }
  }

  async function start(event: FormEvent) {
    event.preventDefault();
    const text = prompt.trim();
    if (!text || busy || !API_BASE) return;
    setBusy(true); setError(""); setOutput(""); setEvents([]); setTools([]); setStatus("submitting"); setInvocation(null);
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const response = await fetch(API_BASE + "/api/v1/agents/muse/invocations", {
        method: "POST", credentials: "include", signal: controller.signal,
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ prompt: text, context: contextChatId.trim() ? { chatId: contextChatId.trim() } : {}, executionMode: "full-agent" }),
      });
      if (!response.ok) throw new Error((await response.text().catch(() => "")) || "Muse agent invocation rejected (" + response.status + ").");
      const created = await response.json() as Invocation;
      if (!created.invocationId) throw new Error("The host did not return an invocation ID.");
      setInvocation(created); setStatus(created.status || "queued");
      await consumeEvents(API_BASE + "/api/v1/agents/muse/invocations/" + encodeURIComponent(created.invocationId) + "/events", controller);
    } catch (e) {
      if (!controller.signal.aborted) { setError(e instanceof Error ? e.message : "Could not invoke Muse agent."); setStatus("failed"); setBusy(false); controllerRef.current = null; }
    }
  }

  async function cancel() {
    const current = invocation;
    controllerRef.current?.abort();
    controllerRef.current = null;
    setBusy(false); setStatus("cancellation-requested");
    if (!current || !API_BASE) return;
    try {
      await fetch(API_BASE + "/api/v1/agents/muse/invocations/" + encodeURIComponent(current.invocationId) + "/cancel", { method: "POST", credentials: "include" });
      setStatus("cancelled");
    } catch { setError("The browser stream stopped, but the host did not confirm cancellation. Check host status before retrying."); }
  }

  return <div className="agent-workspace">
    <section className="agent-launch-panel">
      <div className="agent-heading"><div className="agent-icon"><Bot size={22}/></div><div><span className="agent-eyebrow">MUSE HOST · FULL AGENT</span><h2>Invoke Muse agent</h2><p>Send work to the authorized Muse runtime. Tools execute on their owning host, not inside this browser.</p></div></div>
      <form onSubmit={start} className="agent-form">
        <label>Instruction<textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={5} maxLength={12000} placeholder="Describe the task, desired outcome and constraints…" disabled={busy}/></label>
        <label>Conversation context ID <span className="agent-optional">optional</span><input value={contextChatId} onChange={e => setContextChatId(e.target.value)} placeholder="Attach an existing MWA chat ID" disabled={busy}/></label>
        <div className="agent-form-footer"><span>{prompt.length.toLocaleString()} / 12,000</span><button type="submit" disabled={!API_BASE || !prompt.trim() || busy}><Play size={16}/>{busy ? "Running…" : "Invoke full agent"}</button></div>
      </form>
      {!API_BASE && <p className="agent-unavailable">MWA API is not configured. No local model or fake agent is substituted.</p>}
      <p className="agent-security-note">Invocation requires a valid MWA session and a separate Muse-host agent-authority check. MWA login alone does not grant host execution rights.</p>
    </section>
    <section className="agent-run-panel">
      <header className="agent-run-header"><div><span className="agent-eyebrow">EXECUTION TRACE</span><h2>Run observation</h2></div><span className={"agent-status status-" + status}>{status.replaceAll("-", " ")}</span></header>
      {!invocation && status === "idle" ? <div className="agent-empty"><Clock3 size={25}/><strong>No invocation yet</strong><span>Submit an instruction to create a host-tracked run.</span></div> : <>
        {invocation && <div className="agent-run-meta"><span>Run <code>{invocation.invocationId}</code></span><span>Chat <code>{invocation.chatId || "not supplied"}</code></span></div>}
        <div className="agent-tool-list">
          {tools.length === 0 ? <p className="agent-muted">Waiting for host execution events…</p> : tools.map(tool => <div className="agent-tool" key={tool.id}><Wrench size={15}/><div><strong>{tool.name}</strong>{tool.summary && <small>{tool.summary}</small>}</div><span>{tool.status}</span></div>)}
        </div>
        {output && <div className="agent-output"><h3>Agent output</h3><pre>{output}</pre></div>}
        {events.length > 0 && <details className="agent-events"><summary>Execution events ({events.length})</summary>{events.map((item,index) => <div key={item.id || item.timestamp || index}><span>{item.type}</span><small>{item.label || item.summary || item.tool || item.status || ""}</small></div>)}</details>}
        {busy && <button className="agent-cancel" onClick={() => void cancel()}><Square size={14}/> Stop observation and request host cancellation</button>}
      </>}
      {busy && <div className="agent-live"><LoaderCircle size={15}/> Observing host execution. A lost stream is not proof that the task failed.</div>}
      {status === "completed" && <div className="agent-terminal"><CheckCircle2 size={16}/> Host reported completion.</div>}
      {status === "failed" && <div className="agent-terminal failed"><CircleAlert size={16}/> Host reported failure.</div>}
      {error && <div className="agent-error" role="alert">{error}</div>}
    </section>
  </div>;
}
