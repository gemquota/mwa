import { useEffect, useState } from "react";
import { getAdminUsers, inviteWorkspaceUser } from "../auth/client";
import type { AdminUserRecord, MwaRole } from "../auth/types";
import { AuthUnavailableNotice } from "../auth/AuthStatus";

type LoadState = "loading" | "loaded" | "unauthorized" | "unavailable";

export function UserManagement() {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "member" | "viewer">("member");
  const [sending, setSending] = useState(false);

  const refresh = (signal?: AbortSignal) => {
    setState("loading");
    getAdminUsers(signal)
      .then((result) => {
        setUsers(result.users);
        setState("loaded");
      })
      .catch((error: unknown) => {
        if (signal?.aborted) return;
        const text = error instanceof Error ? error.message : "Unable to load users";
        setMessage(text);
        setState(/401|403|unauthori[sz]ed|forbidden/i.test(text) ? "unauthorized" : "unavailable");
      });
  };

  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal);
    return () => controller.abort();
  }, []);

  const invite = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSending(true);
    setMessage("");
    try {
      await inviteWorkspaceUser({ email: email.trim(), role });
      setMessage("Invitation accepted by the server. The user will appear after the invitation is recorded.");
      setEmail("");
      refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Invitation failed");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="admin-users">
      <div className="admin-summary">
        <div><span>Workspace members</span><strong>{state === "loaded" ? users.length : "—"}</strong></div>
        <div><span>Identity source</span><strong>Server managed</strong></div>
        <div><span>Authorization</span><strong>Workspace scoped</strong></div>
      </div>

      {state === "unavailable" && <AuthUnavailableNotice />}
      {state === "unauthorized" && <div className="admin-alert">Your current session does not have permission to list workspace users. {message}</div>}

      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Members</h2><p>Membership and role data must come from the authenticated MWA API.</p></div><span className="admin-count">{state === "loaded" ? users.length : "Not loaded"}</span></div>
        {state === "loading" && <p className="admin-empty">Loading membership from the server…</p>}
        {state === "loaded" && users.length === 0 && <p className="admin-empty">No workspace members were returned.</p>}
        {state === "loaded" && users.length > 0 && (
          <div className="member-list">
            {users.map((user) => <div className="member-row" key={user.id}>
              <div className="member-avatar">{(user.name || user.email).slice(0, 1).toUpperCase()}</div>
              <div className="member-details"><strong>{user.name || "Unnamed user"}</strong><span>{user.email}</span></div>
              <span className={`member-role role-${user.workspaceRole}`}>{user.workspaceRole}</span>
              <span className="member-status">{user.status}</span>
            </div>)}
          </div>
        )}
      </section>

      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Invite a member</h2><p>The server must verify your invite permission and enforce workspace policy.</p></div></div>
        <form className="invite-form" onSubmit={invite}>
          <label>Email address<input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="person@example.com" /></label>
          <label>Workspace role<select value={role} onChange={(event) => setRole(event.target.value as MwaRole & ("admin" | "member" | "viewer"))}><option value="member">Member</option><option value="admin">Admin</option><option value="viewer">Viewer</option></select></label>
          <button type="submit" disabled={sending || state !== "loaded"}>{sending ? "Sending…" : "Send invitation"}</button>
        </form>
        {message && <p className="admin-feedback" role="status">{message}</p>}
      </section>
    </div>
  );
}
