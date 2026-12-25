import { useEffect, useState, type FormEvent } from "react";
import { Bell, Check, Monitor, Moon, Save, Sun, ShieldAlert, SlidersHorizontal, Sparkles } from "lucide-react";

type Theme = "dark" | "light" | "system";
type Density = "comfortable" | "compact";
interface DevicePreferences {
  theme: Theme;
  density: Density;
  reducedMotion: boolean;
}
interface AccountPreferences {
  emailNotifications: boolean;
  inAppNotifications: boolean;
  agentApprovalRequired: boolean;
  defaultAgentId: string | null;
}
const DEVICE_KEY = "mwa.device-preferences.v1";
const defaults: DevicePreferences = { theme: "dark", density: "comfortable", reducedMotion: false };
const accountDefaults: AccountPreferences = {
  emailNotifications: true,
  inAppNotifications: true,
  agentApprovalRequired: true,
  defaultAgentId: null,
};
const API_BASE = import.meta.env.VITE_MWA_API_BASE_URL ?? "";

async function accountRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { message?: string; error?: string };
    throw new Error(body.message ?? body.error ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

function readDevicePreferences(): DevicePreferences {
  try {
    const raw = localStorage.getItem(DEVICE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<DevicePreferences>;
    return {
      theme: parsed.theme === "light" || parsed.theme === "system" ? parsed.theme : "dark",
      density: parsed.density === "compact" ? "compact" : "comfortable",
      reducedMotion: parsed.reducedMotion === true,
    };
  } catch {
    return defaults;
  }
}

export function SettingsManagement() {
  const [device, setDevice] = useState<DevicePreferences>(readDevicePreferences);
  const [account, setAccount] = useState<AccountPreferences>(accountDefaults);
  const [loading, setLoading] = useState(true);
  const [accountLoaded, setAccountLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    accountRequest<{ preferences: AccountPreferences }>("/api/v1/users/me/preferences", { signal: controller.signal })
      .then(result => { setAccount({ ...accountDefaults, ...result.preferences }); setAccountLoaded(true); })
      .catch(reason => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Account preferences unavailable.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    try { localStorage.setItem(DEVICE_KEY, JSON.stringify(device)); } catch { /* Browser storage may be unavailable. */ }
    const root = document.documentElement;
    const resolvedTheme = device.theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
      : device.theme;
    root.dataset.theme = resolvedTheme;
    root.dataset.density = device.density;
    root.dataset.reducedMotion = String(device.reducedMotion);
  }, [device]);

  function updateDevice<K extends keyof DevicePreferences>(key: K, value: DevicePreferences[K]) {
    setDevice(current => ({ ...current, [key]: value }));
    setNotice("Device preference applied and saved in this browser.");
  }

  async function saveAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(null); setNotice(null);
    try {
      const result = await accountRequest<{ preferences: AccountPreferences }>("/api/v1/users/me/preferences", {
        method: "PATCH",
        body: JSON.stringify(account),
      });
      setAccount({ ...accountDefaults, ...result.preferences });
      setNotice("Account preferences saved by the MWA service.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Account preferences could not be saved.");
    } finally { setSaving(false); }
  }

  return <div className="settings-manager">
    <div className="settings-intro"><SlidersHorizontal size={18} /><div><strong>Preferences are scoped deliberately</strong><span>Appearance and accessibility stay on this device. Notifications and agent safeguards belong to your account and require the MWA service.</span></div></div>
    {error && <div className="settings-alert"><ShieldAlert size={16} /><div><strong>Account settings unavailable</strong><span>{error}</span><small>Device preferences remain usable. No account settings were changed locally.</small></div></div>}
    {notice && <div className="settings-feedback"><Check size={14} />{notice}</div>}

    <section className="settings-panel">
      <div className="settings-panel-heading"><div className="settings-panel-icon"><Monitor size={17} /></div><div><h2>Appearance and accessibility</h2><p>Stored in this browser only. Other devices keep their own display preferences.</p></div></div>
      <div className="settings-row"><div><strong>Theme</strong><span>Choose a fixed theme or follow your operating system.</span></div><div className="settings-choice">
        {(["dark", "light", "system"] as Theme[]).map(theme => <button type="button" key={theme} className={device.theme === theme ? "selected" : ""} onClick={() => updateDevice("theme", theme)}>{theme === "dark" ? <Moon size={14} /> : theme === "light" ? <Sun size={14} /> : <Monitor size={14} />}{theme}</button>)}
      </div></div>
      <div className="settings-row"><div><strong>Interface density</strong><span>Adjust spacing for larger screens or compact mobile layouts.</span></div><div className="settings-choice">
        {(["comfortable", "compact"] as Density[]).map(density => <button type="button" key={density} className={device.density === density ? "selected" : ""} onClick={() => updateDevice("density", density)}>{density}</button>)}
      </div></div>
      <label className="settings-toggle"><span><strong>Reduce motion</strong><small>Suppress non-essential interface transitions and animations.</small></span><input type="checkbox" checked={device.reducedMotion} onChange={event => updateDevice("reducedMotion", event.target.checked)} /></label>
    </section>

    <form className="settings-panel" onSubmit={saveAccount}>
      <div className="settings-panel-heading"><div className="settings-panel-icon"><Bell size={17} /></div><div><h2>Notifications</h2><p>Account-wide delivery preferences, shared across your signed-in clients.</p></div></div>
      {loading ? <div className="settings-loading">Loading account preferences…</div> : <>
        <label className="settings-toggle"><span><strong>Email notifications</strong><small>Receive account and work updates by email.</small></span><input type="checkbox" checked={account.emailNotifications} onChange={event => setAccount(current => ({ ...current, emailNotifications: event.target.checked }))} /></label>
        <label className="settings-toggle"><span><strong>In-app notifications</strong><small>Show notifications in the MWA interface.</small></span><input type="checkbox" checked={account.inAppNotifications} onChange={event => setAccount(current => ({ ...current, inAppNotifications: event.target.checked }))} /></label>
      </>}
      <div className="settings-panel-heading settings-agent-heading"><div className="settings-panel-icon"><Sparkles size={17} /></div><div><h2>Agent safeguards</h2><p>Account-level defaults. These do not override a target system's own authorization policy.</p></div></div>
      <label className="settings-toggle"><span><strong>Require approval before agent actions</strong><small>Default new agent workflows to approval-required. High-risk actions must still be authorized by the target system.</small></span><input type="checkbox" checked={account.agentApprovalRequired} onChange={event => setAccount(current => ({ ...current, agentApprovalRequired: event.target.checked }))} /></label>
      <div className="settings-actions"><span>Changes are not applied until saved.</span><button className="primary-button" type="submit" disabled={loading || saving || !accountLoaded}><Save size={14} />{saving ? "Saving…" : "Save account settings"}</button></div>
    </form>
  </div>;
}
