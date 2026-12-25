import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Archive, Check, ChevronDown, ExternalLink, FolderPlus, Grid2X2, List,
  Pin, Plus, RefreshCw, Search, Server, ShieldAlert, X
} from "lucide-react";
import {
  createSpace, createSpaceFolder, createWorkspace, getWorkspaceSpaces,
  getWorkspaces, setActiveWorkspace, updateSpace,
  type SpaceFolder, type SpaceRecord, type WorkspaceRecord
} from "./client";

type Layout = "grid" | "list";

function folderPath(folderId: string | null | undefined, folders: SpaceFolder[]) {
  const parts: string[] = [];
  const seen = new Set<string>();
  let current = folders.find(folder => folder.id === folderId);
  while (current && !seen.has(current.id) && parts.length < 12) {
    seen.add(current.id);
    parts.unshift(current.name);
    current = folders.find(folder => folder.id === current?.parentId);
  }
  return parts.join(" / ");
}

function safeHttpsUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function WorkspaceManagement() {
  const [workspaces, setWorkspaces] = useState<WorkspaceRecord[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [spaces, setSpaces] = useState<SpaceRecord[]>([]);
  const [folders, setFolders] = useState<SpaceFolder[]>([]);
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [folderFilter, setFolderFilter] = useState<string>("all");
  const [showArchived, setShowArchived] = useState(false);
  const [layout, setLayout] = useState<Layout>("grid");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState<"workspace" | "space" | "folder" | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [kind, setKind] = useState<SpaceRecord["kind"]>("space");
  const [folderParentId, setFolderParentId] = useState<string>("");

  const activeWorkspace = workspaces.find(item => item.id === activeWorkspaceId) ?? null;
  const selectedSpace = spaces.find(item => item.id === selectedSpaceId) ?? null;

  async function loadSpaces(workspaceId: string, signal?: AbortSignal) {
    const result = await getWorkspaceSpaces(workspaceId, signal);
    setSpaces(result.spaces);
    setFolders(result.folders);
  }

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    getWorkspaces(controller.signal)
      .then(result => {
        setWorkspaces(result.workspaces);
        const activeId = result.activeWorkspaceId ?? result.workspaces[0]?.id ?? null;
        setActiveWorkspaceId(activeId);
        if (activeId) return getWorkspaceSpaces(activeId, controller.signal);
        return null;
      })
      .then(result => {
        if (result) {
          setSpaces(result.spaces);
          setFolders(result.folders);
        }
        setError(null);
      })
      .catch(reason => {
        if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Workspace service unavailable.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const visibleSpaces = useMemo(() => spaces
    .filter(space => showArchived || !space.archived)
    .filter(space => folderFilter === "all" || (folderFilter === "unfiled" ? !space.folderId : space.folderId === folderFilter))
    .filter(space => `${space.name} ${space.description ?? ""} ${space.hostName ?? ""}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt)),
  [spaces, showArchived, folderFilter, query]);

  async function switchWorkspace(id: string) {
    if (id === activeWorkspaceId || saving) return;
    setSaving(true); setError(null); setNotice(null);
    try {
      const result = await setActiveWorkspace(id);
      setActiveWorkspaceId(result.activeWorkspaceId);
      await loadSpaces(result.activeWorkspaceId);
      setSelectedSpaceId(null);
      setFolderFilter("all");
      setNotice("Active workspace changed on the server.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Workspace switch failed.");
    } finally { setSaving(false); }
  }

  async function mutateSpace(space: SpaceRecord, patch: { pinned?: boolean; archived?: boolean; folderId?: string | null }) {
    setSaving(true); setError(null); setNotice(null);
    try {
      const result = await updateSpace(space.id, patch);
      setSpaces(current => current.map(item => item.id === space.id ? result.space : item));
      setNotice("Space updated.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Space update failed.");
    } finally { setSaving(false); }
  }

  async function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true); setError(null); setNotice(null);
    try {
      if (showCreate === "workspace") {
        const result = await createWorkspace({ name: name.trim(), description: description.trim() || undefined });
        setWorkspaces(current => [...current, result.workspace]);
        const active = await setActiveWorkspace(result.workspace.id);
        setActiveWorkspaceId(active.activeWorkspaceId);
        await loadSpaces(active.activeWorkspaceId);
        setSelectedSpaceId(null);
        setNotice("Workspace created and activated on the server.");
      } else if (activeWorkspaceId && showCreate === "space") {
        const result = await createSpace(activeWorkspaceId, { name: name.trim(), description: description.trim() || undefined, kind });
        setSpaces(current => [result.space, ...current]);
        setSelectedSpaceId(result.space.id);
        setNotice("Space created in the active workspace.");
      } else if (activeWorkspaceId && showCreate === "folder") {
        const result = await createSpaceFolder(activeWorkspaceId, { name: name.trim(), parentId: folderParentId || null });
        setFolders(current => [...current, result.folder]);
        setNotice("Folder created.");
      }
      setShowCreate(null); setName(""); setDescription(""); setFolderParentId("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Creation failed.");
    } finally { setSaving(false); }
  }

  async function refresh() {
    if (!activeWorkspaceId) return;
    setLoading(true); setError(null);
    try { await loadSpaces(activeWorkspaceId); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Refresh failed."); }
    finally { setLoading(false); }
  }

  return <div className="workspace-manager">
    <div className="workspace-toolbar">
      <div className="workspace-picker-wrap">
        <label htmlFor="workspace-picker">ACTIVE WORKSPACE</label>
        <div className="workspace-picker">
          <select id="workspace-picker" value={activeWorkspaceId ?? ""} onChange={event => void switchWorkspace(event.target.value)} disabled={saving || workspaces.length === 0}>
            {workspaces.length === 0 && <option value="">No workspaces</option>}
            {workspaces.map(workspace => <option key={workspace.id} value={workspace.id}>{workspace.name} · {workspace.role}</option>)}
          </select>
          <ChevronDown size={15} />
        </div>
        {activeWorkspace && <span className="workspace-role">{activeWorkspace.role} access</span>}
      </div>
      <div className="workspace-actions">
        <button className="subtle-button" onClick={() => void refresh()} disabled={!activeWorkspaceId || loading}><RefreshCw size={14} />Refresh</button>
        <button className="primary-button" onClick={() => setShowCreate("workspace")}><Plus size={15} />New workspace</button>
      </div>
    </div>

    {error && <div className="workspace-alert"><ShieldAlert size={16} /><div><strong>Workspace API unavailable or request rejected</strong><span>{error}</span><small>No local fallback data has been fabricated. Check the MWA API session and permissions.</small></div></div>}
    {notice && <div className="workspace-feedback"><Check size={14} />{notice}</div>}

    <div className="catalogue-heading">
      <div><h2>Spaces</h2><p>{activeWorkspace ? `Catalogue for ${activeWorkspace.name}` : "Select or create a workspace to begin."}</p></div>
      <div className="catalogue-actions">
        <button className="subtle-button" onClick={() => setShowCreate("folder")} disabled={!activeWorkspaceId}><FolderPlus size={14} />Folder</button>
        <button className="primary-button" onClick={() => setShowCreate("space")} disabled={!activeWorkspaceId}><Plus size={15} />New Space</button>
      </div>
    </div>

    <div className="catalogue-filters">
      <div className="catalogue-search"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search Spaces, descriptions and hosts" /></div>
      <select aria-label="Filter by folder" value={folderFilter} onChange={event => setFolderFilter(event.target.value)}>
        <option value="all">All folders</option><option value="unfiled">Unfiled</option>
        {folders.map(folder => <option key={folder.id} value={folder.id}>{folderPath(folder.id, folders)}</option>)}
      </select>
      <label className="archive-toggle"><input type="checkbox" checked={showArchived} onChange={event => setShowArchived(event.target.checked)} />Show archived</label>
      <div className="layout-toggle">
        <button className={layout === "grid" ? "selected" : ""} aria-label="Grid layout" onClick={() => setLayout("grid")}><Grid2X2 size={15} /></button>
        <button className={layout === "list" ? "selected" : ""} aria-label="List layout" onClick={() => setLayout("list")}><List size={16} /></button>
      </div>
    </div>

    {loading ? <div className="workspace-empty">Loading workspace catalogue…</div> :
      !activeWorkspaceId ? <div className="workspace-empty"><Server size={22} /><strong>No workspace selected</strong><span>Create a workspace or sign in to an existing one.</span></div> :
      visibleSpaces.length === 0 ? <div className="workspace-empty"><Server size={22} /><strong>No matching Spaces</strong><span>Create a Space or change the current filters.</span></div> :
      <div className={`space-catalogue ${layout}`}>
        {visibleSpaces.map(space => <article key={space.id} className={`space-card ${selectedSpaceId === space.id ? "selected" : ""} ${space.archived ? "archived" : ""}`}>
          <button className="space-card-main" onClick={() => setSelectedSpaceId(selectedSpaceId === space.id ? null : space.id)}>
            <div className="space-card-icon">{space.ownership === "muse-host" ? <Server size={18} /> : <Grid2X2 size={18} />}</div>
            <div className="space-card-copy"><strong>{space.name}</strong><span>{space.description || "No description provided."}</span><small>{space.kind} · {space.ownership === "mwa" ? "MWA-owned" : `Muse host: ${space.hostName ?? "unnamed"}`}</small></div>
          </button>
          <div className="space-card-meta">
            {space.pinned && <span className="space-tag"><Pin size={11} />Pinned</span>}
            {space.archived && <span className="space-tag">Archived</span>}
            <button aria-label={space.pinned ? "Unpin Space" : "Pin Space"} title={space.pinned ? "Unpin" : "Pin"} disabled={saving} onClick={() => void mutateSpace(space, { pinned: !space.pinned })}><Pin size={14} /></button>
            <button aria-label={space.archived ? "Restore Space" : "Archive Space"} title={space.archived ? "Restore" : "Archive"} disabled={saving} onClick={() => void mutateSpace(space, { archived: !space.archived })}><Archive size={14} /></button>
          </div>
        </article>)}
      </div>}

    {selectedSpace && <section className="space-detail">
      <div className="space-detail-heading"><div><span>SPACE DETAILS</span><h3>{selectedSpace.name}</h3></div><button className="icon-button" aria-label="Close details" onClick={() => setSelectedSpaceId(null)}><X size={17} /></button></div>
      <div className="space-detail-grid">
        <div><label>Ownership</label><strong>{selectedSpace.ownership === "mwa" ? "MWA-owned" : "Remote Muse host"}</strong></div>
        <div><label>Host status</label><strong>{selectedSpace.hostStatus}</strong></div>
        <div><label>Authorization</label><strong>{selectedSpace.authorization}</strong></div>
        <div><label>Updated</label><strong>{new Date(selectedSpace.updatedAt).toLocaleString()}</strong></div>
      </div>
      <div className="space-folder-breadcrumb"><label>Folder path</label><strong>{folderPath(selectedSpace.folderId, folders) || "Unfiled"}</strong></div>
      {selectedSpace.ownership === "muse-host" && (selectedSpace.hostStatus !== "available" || selectedSpace.authorization !== "authorized") &&
        <p className="space-boundary-note"><ShieldAlert size={14} />Remote launch is unavailable until the host is connected and explicitly authorizes this identity.</p>}
      {safeHttpsUrl(selectedSpace.launchUrl) && selectedSpace.hostStatus === "available" && selectedSpace.authorization === "authorized" &&
        <a className="primary-button launch-space" href={safeHttpsUrl(selectedSpace.launchUrl) ?? undefined} target="_blank" rel="noopener noreferrer">Open authorized Space <ExternalLink size={14} /></a>}
      <label className="move-folder-label">Move to folder
        <select value={selectedSpace.folderId ?? ""} disabled={saving} onChange={event => void mutateSpace(selectedSpace, { folderId: event.target.value || null })}>
          <option value="">Unfiled</option>{folders.map(folder => <option key={folder.id} value={folder.id}>{folder.name}</option>)}
        </select>
      </label>
    </section>}

    {showCreate && <div className="modal-backdrop" role="presentation" onClick={() => setShowCreate(null)}>
      <form className="create-modal" onSubmit={submitCreate} onClick={event => event.stopPropagation()}>
        <div className="create-modal-heading"><h3>{showCreate === "workspace" ? "Create workspace" : showCreate === "space" ? "Create Space" : "Create folder"}</h3><button type="button" className="icon-button" onClick={() => setShowCreate(null)} aria-label="Close"><X size={17} /></button></div>
        <label>Name<input autoFocus value={name} onChange={event => setName(event.target.value)} required maxLength={100} placeholder="Give it a useful name" /></label>
        {showCreate !== "folder" && <label>Description<textarea value={description} onChange={event => setDescription(event.target.value)} rows={3} placeholder="Optional description" /></label>}
        {showCreate === "space" && <label>Content type<select value={kind} onChange={event => setKind(event.target.value as SpaceRecord["kind"])}>{["space","chat","idea","goal","connector","library","feed-topic"].map(value => <option key={value} value={value}>{value}</option>)}</select></label>}
        {showCreate === "folder" && <label>Parent folder<select value={folderParentId} onChange={event => setFolderParentId(event.target.value)}><option value="">Top level</option>{folders.map(folder => <option key={folder.id} value={folder.id}>{folderPath(folder.id, folders)}</option>)}</select></label>}
        <div className="create-modal-actions"><button type="button" className="subtle-button" onClick={() => setShowCreate(null)}>Cancel</button><button className="primary-button" disabled={saving || !name.trim()} type="submit">{saving ? "Saving…" : "Create"}</button></div>
      </form>
    </div>}
  </div>;
}
