import { useEffect, useState } from "react";
import { AuthStatus } from "./auth/AuthStatus";
import { UserManagement } from "./admin/UserManagement";
import { WorkspaceManagement } from "./workspaces/WorkspaceManagement";
import { SettingsManagement } from "./settings/SettingsManagement";
import { ChatWorkspace } from "./chat/ChatWorkspace";
import { AgentWorkspace } from "./agents/AgentWorkspace";
import { OrchestrationWorkspace } from "./orchestration/OrchestrationWorkspace";
import { KnowledgeWorkspace, FilesWorkspace, ToolsWorkspace } from "./parity/ParityWorkspaces";\nimport { SpaceContentWorkspace } from "./parity/SpaceContentWorkspace";
import { HelpWorkspace, NotificationsWorkspace } from "./auxiliary/AuxiliaryWorkspaces";
import { HostsWorkspace, WWWorkspace } from "./integrations/HostWorkspaces";
import { MCPWorkspace, AutomationWorkspace, ProjectsWorkspace } from "./operations/AdvancedWorkspaces";
import {
  Activity, Bot, Boxes, Brain, Cable, CheckSquare, ChevronDown,
  Bell, CircleHelp, Command, Compass, FileText, Folder, FolderTree, Goal, Home, Inbox, Wrench, Server, Smartphone,
  LayoutGrid, Library, Menu, MessageCircle, Network, PanelLeftClose,
  Search, Settings, Shield, Sparkles, Users, Workflow, X
} from "lucide-react";

const sections = [
  { id: "home", label: "Overview", icon: Home, group: "Workspace" },
  { id: "chat", label: "Main chat", icon: MessageCircle, group: "Workspace" },
  { id: "chats", label: "All chats", icon: Inbox, group: "Workspace" },
  { id: "side-chats", label: "Side chats", icon: Users, group: "Workspace" },
  { id: "network", label: "Muse network", icon: Network, group: "Workspace" },
  { id: "channels", label: "Channels", icon: Cable, group: "Workspace" },
  { id: "spaces", label: "Spaces", icon: Boxes, group: "Manage" },
  { id: "feed", label: "Feed", icon: Compass, group: "Manage" },
  { id: "ideas", label: "Ideas", icon: Sparkles, group: "Manage" },
  { id: "projects", label: "Projects", icon: FolderTree, group: "Manage" },
  { id: "goals", label: "Goals", icon: Goal, group: "Manage" },
  { id: "connectors", label: "Connectors", icon: Workflow, group: "Manage" },
  { id: "library", label: "Library", icon: Library, group: "Manage" },
  { id: "files", label: "Files", icon: Folder, group: "Manage" },
  { id: "organise", label: "Organise", icon: FolderTree, group: "Manage" },
  { id: "work", label: "Work", icon: CheckSquare, group: "Operate" },
  { id: "agents", label: "Agents", icon: Bot, group: "Operate" },
  { id: "orchestration", label: "Orchestration", icon: Workflow, group: "Operate" },
  { id: "tools", label: "Tools & extensions", icon: Wrench, group: "Operate" },
  { id: "knowledge", label: "Knowledge", icon: Brain, group: "Operate" },
  { id: "activity", label: "Activity", icon: Activity, group: "Operate" },
  { id: "admin", label: "Administration", icon: Shield, group: "System" },
  { id: "settings", label: "Settings", icon: Settings, group: "System" },
  { id: "notifications", label: "Notifications", icon: Bell, group: "System" },
  { id: "help", label: "Help & documentation", icon: CircleHelp, group: "System" },
  { id: "hosts", label: "Connected hosts", icon: Server, group: "System" },
  { id: "ww", label: "WW runtime", icon: Smartphone, group: "System" },
  { id: "central", label: "Central bridge", icon: Network, group: "System" },
] as const;

type SectionId = typeof sections[number]["id"];

const descriptions: Record<SectionId, string> = {
  home: "A unified view of your work, agents and connected systems.",
  chat: "Your primary conversation surface. Connect a runtime to start a live session.",
  chats: "Search and manage conversations across your workspace.",
  "side-chats": "Focused conversations and delegated threads.",
  network: "People and Muse agents available through authorized connections.",
  channels: "Shared spaces for persistent group conversations.",
  spaces: "Launch and manage your working Spaces.",
  feed: "Research, updates and saved topics.",
  ideas: "Capture, develop and promote ideas.",
  projects: "Plan projects, milestones, deliverables and evidence-derived progress.",
  goals: "Track goals, milestones and progress.",
  connectors: "Manage MCP servers, authentication references and capability catalogues.",
  library: "A searchable collection of saved knowledge and resources.",
  files: "Browse resources exposed by connected systems.",
  organise: "Organise content with folders, search and shared workspace structure.",
  work: "Automations, event triggers, schedules, retries and run history.",
  agents: "Invoke the Muse full agent and inspect host-reported execution.",
  orchestration: "Manage agent registration, messaging, delegation and workflows.",
  tools: "Discover tools and extensions, inspect scopes and submit authorized operations.",
  knowledge: "Search and manage knowledge across authorized sources.",
  activity: "A traceable timeline of system events and operations.",
  admin: "Manage users, roles, policies and system-level configuration.",
  settings: "Configure your MWA experience and connected services.",
  notifications: "Review server-delivered notifications and update read state.",
  help: "Guides, documentation and onboarding for MWA and connected runtimes.",
  hosts: "Register and inspect independently authorized Muse, WW and Central hosts.",
  ww: "Connect to the local WW runtime and use its model-only Gemini review endpoint.",
  central: "Coordinate with Central through an authenticated host adapter.",
};

function App() {
  const [active, setActive] = useState<SectionId>("home");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const current = sections.find((s) => s.id === active)!;
  const Icon = current.icon;

  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen]);

  const navigate = (id: SectionId) => {
    setActive(id);
    setMobileOpen(false);
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      {mobileOpen && <button className="scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside id="primary-navigation" aria-label="Primary navigation" className={`sidebar ${mobileOpen ? "mobile-open" : ""} ${collapsed ? "collapsed" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark">M</div>
          {!collapsed && <div className="brand-copy"><strong>MWA</strong><span>Muse Web App</span></div>}
          <button className="icon-button collapse-button" aria-label={collapsed ? "Expand navigation" : "Collapse navigation"} aria-expanded={!collapsed} onClick={() => setCollapsed(v => !v)}><PanelLeftClose size={17} /></button>
          <button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={18} /></button>
        </div>
        <button className="workspace-switch" onClick={() => navigate("spaces")}><div className="workspace-avatar">G</div><span>Manage workspaces</span><ChevronDown size={15} /></button>
        <div className="nav-scroll">
          {["Workspace", "Manage", "Operate", "System"].map(group => (
            <div className="nav-group" key={group}>
              {!collapsed && <div className="nav-label">{group}</div>}
              {sections.filter(s => s.group === group).map(item => {
                const ItemIcon = item.icon;
                return <button key={item.id} title={collapsed ? item.label : undefined} aria-current={active === item.id ? "page" : undefined} className={`nav-item ${active === item.id ? "active" : ""}`} onClick={() => navigate(item.id)}>
                  <ItemIcon size={18} strokeWidth={1.8} />{!collapsed && <span>{item.label}</span>}
                </button>;
              })}
            </div>
          ))}
        </div>
        <div className="sidebar-bottom">
          
          <div className="profile-row"><div className="profile-avatar">H</div>{!collapsed && <div className="profile-copy"><strong>Identity pending</strong><span>Session supplied by MWA API</span></div>}</div>
        </div>
      </aside>

      <main id="main-content" className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" aria-controls="primary-navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumbs"><span>MWA</span><span className="crumb-sep">/</span><strong>{current.label}</strong></div>
          <div className="top-actions">
            <button className="search-trigger"><Search size={16} /><span>Search</span><kbd>⌘ K</kbd></button>
            <button className="icon-button" aria-label="Command menu"><Command size={18} /></button>
            <button className="icon-button" aria-label="Notifications" onClick={() => navigate("notifications")}><Bell size={18} /></button>
            <AuthStatus />
          </div>
        </header>
        <section className="page-content">
          <div className="page-heading">
            <div><div className="eyebrow">MUSE WEB APP</div><h1>{current.label}</h1><p>{descriptions[active]}</p></div>
            <div className="heading-mark"><Icon size={23} /></div>
          </div>
          {active === "home" ? <Overview navigate={navigate} /> : active === "admin" ? <UserManagement /> : active === "spaces" ? <WorkspaceManagement /> : active === "organise" || active === "ideas" || active === "goals" || active === "library" || active === "feed" ? <SpaceContentWorkspace section={active} /> : active === "projects" ? <ProjectsWorkspace /> : active === "connectors" ? <MCPWorkspace /> : active === "work" ? <AutomationWorkspace /> : active === "settings" ? <SettingsManagement /> : active === "chat" ? <ChatWorkspace mode="main" /> : active === "chats" ? <ChatWorkspace mode="all" /> : active === "side-chats" ? <ChatWorkspace mode="side" /> : active === "agents" ? <AgentWorkspace /> : active === "orchestration" ? <OrchestrationWorkspace /> : active === "central" ? <OrchestrationWorkspace initialTab="central" /> : active === "knowledge" ? <KnowledgeWorkspace /> : active === "files" ? <FilesWorkspace /> : active === "tools" ? <ToolsWorkspace /> : active === "notifications" ? <NotificationsWorkspace /> : active === "help" ? <HelpWorkspace /> : active === "hosts" ? <HostsWorkspace /> : active === "ww" ? <WWWorkspace /> : <SectionPlaceholder title={current.label} />}
        </section>
        <footer className="statusbar"><span><i className="status-dot" />Local shell</span><span>Backend not connected</span><span>v0.1.0</span></footer>
      </main>
    </div>
  );
}

function Overview({ navigate }: { navigate: (id: SectionId) => void }) {
  const cards = [
    { title: "Conversations", detail: "Chat and coordinate with Muse", icon: MessageCircle, target: "chat" as const },
    { title: "Spaces", detail: "Open focused working environments", icon: LayoutGrid, target: "spaces" as const },
    { title: "Agent operations", detail: "Delegate work and verify outcomes", icon: Bot, target: "agents" as const },
    { title: "Integrations", detail: "Connect Muse, WW and Central", icon: Network, target: "connectors" as const },
  ];
  return <div className="overview">
    <div className="notice"><Sparkles size={17} /><div><strong>MWA shell is online</strong><span>This is the first browser-native shell. Live data, authentication and integrations are not connected yet.</span></div></div>
    <div className="metric-grid">
      {[[ "Connected systems", "0" ], [ "Active agents", "0" ], [ "Open work items", "0" ], [ "Pending approvals", "0" ]].map(([label, value]) => <div className="metric-card" key={label}><span>{label}</span><strong>{value}</strong><small>Awaiting integration</small></div>)}
    </div>
    <h2>Workspace</h2>
    <div className="quick-grid">{cards.map(card => { const CardIcon = card.icon; return <button className="quick-card" key={card.title} onClick={() => navigate(card.target)}><div className="quick-icon"><CardIcon size={19} /></div><strong>{card.title}</strong><span>{card.detail}</span></button>; })}</div>
    <div className="section-note"><strong>Honest by design</strong><p>Nothing here is pretending to be connected. MWA will show source identity, permission scope, execution evidence and verification state as those systems are integrated.</p></div>
  </div>;
}

function SectionPlaceholder({ title }: { title: string }) {
  return <div className="empty-panel"><div className="empty-icon"><FileText size={22} /></div><h2>{title} module</h2><p>This module is scaffolded in navigation. Its data contract and implementation are scheduled in the MWA roadmap.</p><span>Not implemented · no live data</span></div>;
}

export default App;
