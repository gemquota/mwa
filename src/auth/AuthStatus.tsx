import { useEffect, useState } from "react";
import { CircleUserRound, LogIn, ShieldCheck } from "lucide-react";
import { getAuthSession } from "./client";
import type { AuthSessionResponse } from "./types";

type State =
  | { status: "loading" }
  | { status: "unavailable"; message: string }
  | { status: "ready"; data: AuthSessionResponse };

export function AuthStatus() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    getAuthSession(controller.signal)
      .then((data) => setState({ status: "ready", data }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "unavailable",
          message: error instanceof Error ? error.message : "Authentication service unavailable",
        });
      });
    return () => controller.abort();
  }, []);

  if (state.status === "loading") {
    return <span className="auth-indicator"><i className="status-dot" />Checking session</span>;
  }

  if (state.status === "unavailable") {
    return <span className="auth-indicator auth-unavailable" title={state.message}><i className="status-dot" />Auth API unavailable</span>;
  }

  if (!state.data.configured) {
    return <span className="auth-indicator auth-unavailable"><i className="status-dot" />Identity not configured</span>;
  }

  if (!state.data.authenticated || !state.data.session) {
    return <a className="auth-link" href="/api/v1/auth/login"><LogIn size={14} />Sign in</a>;
  }

  return (
    <span className="auth-indicator auth-authenticated" title={state.data.session.user.email}>
      <ShieldCheck size={14} />
      {state.data.session.user.name || state.data.session.user.email}
    </span>
  );
}

export function AuthUnavailableNotice() {
  return (
    <div className="auth-notice">
      <CircleUserRound size={19} />
      <div>
        <strong>Authentication or administration API unavailable</strong>
        <span>The server did not return an authorized membership response. No local or demo account can grant access.</span>
      </div>
    </div>
  );
}
