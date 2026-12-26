import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Archive, GitBranch, MessageCircle, Pin, Plus, RefreshCw, Search, Send, X } from "lucide-react";
import "./chat.css";

type ChatKind = "main" | "side" | "peer" | "channel";
type ChatRecord = { id: string; title: string; kind: ChatKind; updatedAt: string; unreadCount?: number; host?: string; pinned?: boolean; archived?: boolean };
type ChatMessage = { id: string; role: "user" | "assistant" | "agent" | "system"; content: string; createdAt: string; status?: "queued" | "sent" | "delivered" | "failed" };
const API_BASE = (import.meta.env.VITE_MWA_API_BASE_URL ?? "").replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(API_BASE + path, {
    ...init, credentials: "include",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(detail || "Request failed (" + response.status + ")");
  }
  return response.status === 204 ? (undefined as T) : response.json() as Promise<T>;
}
function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Time unavailable" : date.toLocaleString();
}

export function ChatWorkspace({ mode }: { mode: "main" | "all" | "side" }) {
  const [chats, setChats] = useState<ChatRecord[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [loadingChats, setLoadingChats] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const refreshChats = useCallback(async () => {
    if (!API_BASE) return;
    setLoadingChats(true); setError("");
    try {
      const result = await request<{ chats: ChatRecord[] }>("/api/v1/chats");
      setChats(Array.isArray(result.chats) ? result.chats : []);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load conversations."); }
    finally { setLoadingChats(false); }
  }, []);
  useEffect(() => { void refreshChats(); }, [refreshChats]);

  const visibleChats = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return chats.filter(chat => {
      const inMode = mode === "all" || (mode === "main" ? chat.kind === "main" : chat.kind === "side" || chat.kind === "peer");
      return inMode && (showArchived || !chat.archived) && (!needle || chat.title.toLowerCase().includes(needle));
    }).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt.localeCompare(a.updatedAt));
  }, [chats, mode, search, showArchived]);

  useEffect(() => {
    if (!selectedId || !API_BASE) { setMessages([]); return; }
    const controller = new AbortController();
    setLoadingMessages(true); setError("");
    request<{ messages: ChatMessage[] }>("/api/v1/chats/" + encodeURIComponent(selectedId) + "/messages", { signal: controller.signal })
      .then(result => setMessages(Array.isArray(result.messages) ? result.messages : []))
      .catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Could not load messages."); })
      .finally(() => { if (!controller.signal.aborted) setLoadingMessages(false); });
    return () => controller.abort();
  }, [selectedId]);

  const selected = chats.find(chat => chat.id === selectedId) ?? null;

  async function createChat(kind: "main" | "side") {
    if (!API_BASE) return;
    setError(""); setNotice("");
    try {
      const result = await request<{ chat: ChatRecord }>("/api/v1/chats", {
        method: "POST", body: JSON.stringify({ kind, title: kind === "main" ? "Main chat" : "New side chat" }),
      });
      if (!result.chat?.id) throw new Error("The server did not return a conversation ID.");
      setChats(current => [result.chat, ...current.filter(chat => chat.id !== result.chat.id)]);
      setSelectedId(result.chat.id); setNotice("Conversation created.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create conversation."); }
  }

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    if (!selectedId || !content || sending || !API_BASE) return;
    setSending(true); setError(""); setNotice("");
    try {
      const result = await request<{ message: ChatMessage }>("/api/v1/chats/" + encodeURIComponent(selectedId) + "/messages", {
        method: "POST", body: JSON.stringify({ content, clientMessageId: crypto.randomUUID() }),
      });
      if (!result.message?.id) throw new Error("The server did not confirm the message.");
      setMessages(current => [...current, result.message]); setDraft(""); await refreshChats();
    } catch (e) { setError(e instanceof Error ? e.message : "Message was not confirmed."); }
    finally { setSending(false); }
  }

  async function branchChat() {
    if (!selectedId || !API_BASE) return;
    setError(""); setNotice("");
    try {
      const result = await request<{ chat: ChatRecord }>("/api/v1/chats/" + encodeURIComponent(selectedId) + "/branches", {
        method: "POST", body: JSON.stringify({ title: "Branch of " + (selected?.title ?? "conversation") }),
      });
      if (!result.chat?.id) throw new Error("The server did not confirm the branch.");
      setChats(current => [result.chat, ...current]); setSelectedId(result.chat.id);
      setNotice("Branch created from the selected conversation.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not branch conversation."); }
  }

  async function updateChat(chat: ChatRecord, patch: { pinned?: boolean; archived?: boolean }) {
    if (!API_BASE) return;
    setError(""); setNotice("");
    try {
      const result = await request<{ chat: ChatRecord }>("/api/v1/chats/" + encodeURIComponent(chat.id), { method: "PATCH", body: JSON.stringify(patch) });
      if (!result.chat?.id) throw new Error("The server did not confirm the conversation update.");
      setChats(current => current.map(item => item.id === chat.id ? result.chat : item)); setNotice("Conversation updated.");
    } catch (e) { setError(e instanceof Error ? e.message : "Conversation update failed."); }
  }

  async function deleteChat(chat: ChatRecord) {
    if (!API_BASE || !window.confirm("Permanently delete this conversation and its messages?")) return;
    setError(""); setNotice("");
    try { await request<void>("/api/v1/chats/" + encodeURIComponent(chat.id), { method: "DELETE" }); setChats(current => current.filter(item => item.id !== chat.id)); if (selectedId === chat.id) { setSelectedId(null); setMessages([]); } setNotice("Conversation deleted."); }
    catch (e) { setError(e instanceof Error ? e.message : "Conversation deletion failed."); }
  }

  async function branchMessage(message: ChatMessage) {
    if (!selectedId || !API_BASE) return;
    setError(""); setNotice("");
    try {
      const result = await request<{ chat: ChatRecord }>("/api/v1/chats/" + encodeURIComponent(selectedId) + "/messages/" + encodeURIComponent(message.id) + "/branches", { method: "POST", body: JSON.stringify({ title: "Branch from " + (selected?.title ?? "conversation") }) });
      if (!result.chat?.id) throw new Error("The server did not confirm the message branch.");
      setChats(current => [result.chat, ...current]); setSelectedId(result.chat.id); setNotice("Message-level branch created.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not branch from message."); }
  }
  const heading = mode === "main" ? "Main conversation" : mode === "side" ? "Side conversations" : "All conversations";
  return <div className="chat-workspace">
    <aside className="chat-list-panel">
      <div className="chat-panel-heading"><div><span className="chat-eyebrow">MUSE SPACE PARITY</span><h2>{heading}</h2></div>
        <button className="chat-icon-button" onClick={() => void refreshChats()} disabled={!API_BASE || loadingChats} aria-label="Refresh conversations"><RefreshCw size={17}/></button>
      </div>
      <label className="chat-search"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search conversations" aria-label="Search conversations"/></label>
      {mode !== "side" && <button className="chat-new-button" onClick={() => void createChat(mode === "main" ? "main" : "side")} disabled={!API_BASE}><Plus size={16}/>{mode === "main" ? "Create main conversation" : "New conversation"}</button>}
      <label className="chat-archived-toggle"><input type="checkbox" checked={showArchived} onChange={e => setShowArchived(e.target.checked)}/>Show archived</label>
      <div className="chat-list" aria-label="Conversation list">
        {!API_BASE ? <div className="chat-empty"><strong>Chat service not configured</strong><p>Set VITE_MWA_API_BASE_URL and deploy the authenticated MWA chat API to load real conversations.</p></div>
        : loadingChats ? <div className="chat-empty">Loading conversations…</div>
        : visibleChats.length === 0 ? <div className="chat-empty"><strong>No conversations found</strong><p>No demo conversations are being invented to fill this panel.</p></div>
        : visibleChats.map(chat => <button key={chat.id} className={"chat-list-item " + (selectedId === chat.id ? "selected" : "")} onClick={() => setSelectedId(chat.id)}>
          <span className="chat-list-icon"><MessageCircle size={17}/></span>
          <span className="chat-list-copy"><strong>{chat.title}</strong><small>{chat.kind} · {chat.archived ? "archived · " : ""}{formatTime(chat.updatedAt)}</small></span>
          {!!chat.unreadCount && <span className="chat-unread">{chat.unreadCount}</span>}
        </button>)}
      </div>
      {selected && <div className="chat-management"><button onClick={() => void updateChat(selected,{pinned:!selected.pinned})}><Pin size={14}/>{selected.pinned ? "Unpin" : "Pin"}</button><button onClick={() => void updateChat(selected,{archived:!selected.archived})}><Archive size={14}/>{selected.archived ? "Unarchive" : "Archive"}</button><button onClick={() => void deleteChat(selected)} className="is-danger">Delete</button></div>}
    </aside>
    <section className="chat-conversation" aria-label="Conversation">
      {selected ? <>
        <header className="chat-conversation-header"><div><span className="chat-eyebrow">{selected.kind.toUpperCase()} CONVERSATION</span><h2>{selected.title}</h2><small>{selected.host ? "Hosted by " + selected.host : "MWA conversation record"}</small></div>
          <button className="chat-branch-button" onClick={() => void branchChat()} disabled={!API_BASE}><GitBranch size={15}/>Branch</button>
        </header>
        <div className="chat-message-list" aria-live="polite">
          {loadingMessages ? <div className="chat-empty">Loading message history…</div>
          : messages.length === 0 ? <div className="chat-empty"><strong>No messages yet</strong><p>Send the first message when the authenticated chat service is ready.</p></div>
          : messages.map(message => <article key={message.id} className={"chat-message chat-message-" + message.role}>
            <div className="chat-message-meta"><strong>{message.role}</strong><time>{formatTime(message.createdAt)}</time>{message.status && <span>{message.status}</span>}</div>
            <p>{message.content}</p><button className="chat-message-branch" onClick={() => void branchMessage(message)} aria-label={"Branch from message " + message.id}><GitBranch size={13}/>Branch here</button>
          </article>)}
        </div>
        <form className="chat-composer" onSubmit={sendMessage}>
          <textarea value={draft} onChange={e => setDraft(e.target.value)} placeholder="Write a message…" rows={2} disabled={!API_BASE || sending} aria-label="Message"/>
          <button type="submit" disabled={!API_BASE || !draft.trim() || sending} aria-label="Send message"><Send size={17}/>{sending ? "Sending…" : "Send"}</button>
        </form>
      </> : <div className="chat-unselected"><MessageCircle size={28}/><h2>Select a conversation</h2><p>Choose a thread from the list or create one. Host delivery and peer sync remain separate capabilities.</p></div>}
      {(error || notice) && <div className={"chat-feedback " + (error ? "is-error" : "")} role="status"><span>{error || notice}</span><button onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss message"><X size={15}/></button></div>}
    </section>
  </div>;
}
