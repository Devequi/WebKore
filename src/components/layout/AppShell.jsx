import { AuthenticatedContent } from "./AuthenticatedContent.jsx";
import { useEffect, useRef, useState } from "react";
import { CoachNavigation, MobileNavigation, useCompactNavigation } from "./MobileNavigation.jsx";

export function AppShell({
  activeView,
  children,
  currentUser,
  onLobby,
  onLogout,
  setActiveView,
  tabs,
  team
}) {
  const navRef = useRef(null);
  const [collapsed, setCollapsed] = useState(false);
  const coach = currentUser.role === "coach";
  const mobile = useCompactNavigation();
  const shellClassName = coach ? "app-shell coach-experience" : "app-shell";
  const selectedView = activeView;

  useEffect(() => {
    if (mobile) return;
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selectedView, mobile, collapsed]);

  return (
    <div className={`${shellClassName}${activeView === "coach-home" ? " app-shell--coach-home" : ""} app-shell--coach-navigation${collapsed ? " app-shell--sidebar-collapsed" : ""}`}>
      {mobile ? <MobileNavigation tabs={tabs} activeView={selectedView} onNavigate={setActiveView}
        onLobby={onLobby} onLogout={onLogout} currentUser={currentUser} team={team} /> : <aside className="sidebar coach-navigation" aria-label="Menu lateral">
        <CoachNavigation tabs={tabs} activeView={selectedView} onNavigate={setActiveView} onLobby={onLobby}
          onLogout={onLogout} currentUser={currentUser} team={team} collapsed={collapsed} onToggle={() => setCollapsed(value => !value)} navRef={navRef} />
      </aside>}

      <AuthenticatedContent className="main-content">
        <header className="topbar">
          <div className="topbar__title">
            <span className="eyebrow">{team?.modality || "WebKore"}</span>
            <h1>{activeView === "coach-home" ? team?.name || "Painel" : activeView === "profile" ? "Meu perfil" : activeView === "athlete-search" ? "Buscar equipe" : tabs.find(tab => tab.id === selectedView)?.label || "WebKore"}</h1>
          </div>
        </header>
        {children}
      </AuthenticatedContent>
    </div>
  );
}
