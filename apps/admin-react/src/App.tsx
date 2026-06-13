import { useCallback, useEffect, useMemo, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { BrowserRouter, Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  ChevronRight,
  ClipboardList,
  Command,
  Database,
  FileText,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Scale,
  Search,
  Settings,
  Sparkles,
  Users,
  X,
  Zap,
} from "lucide-react";
import { api } from "./lib/api";
import Analytics from "./pages/Analytics";
import AuditLogs from "./pages/AuditLogs";
import Contradictions from "./pages/Contradictions";
import Decisions from "./pages/Decisions";
import Documents from "./pages/Documents";
import Experts from "./pages/Experts";
import Overview from "./pages/Overview";
import SettingsPage from "./pages/Settings";
import Sources from "./pages/Sources";

type NavItemConfig = {
  path: string;
  label: string;
  section: "Workspace" | "Intelligence" | "System";
  icon: ComponentType<{ className?: string }>;
};

const navItems: NavItemConfig[] = [
  { path: "/overview", label: "Overview", section: "Workspace", icon: LayoutDashboard },
  { path: "/sources", label: "Sources", section: "Workspace", icon: Database },
  { path: "/documents", label: "Documents", section: "Workspace", icon: FileText },
  { path: "/decisions", label: "Decisions", section: "Intelligence", icon: Scale },
  { path: "/contradictions", label: "Contradictions", section: "Intelligence", icon: AlertTriangle },
  { path: "/experts", label: "Experts", section: "Intelligence", icon: Users },
  { path: "/analytics", label: "Analytics", section: "System", icon: BarChart3 },
  { path: "/audit", label: "Audit Logs", section: "System", icon: ClipboardList },
  { path: "/settings", label: "Settings", section: "System", icon: Settings },
];

function PageTransition({ children }: { children: ReactNode }) {
  const location = useLocation();

  return (
    <div key={location.pathname} className="route-shell">
      {children}
    </div>
  );
}

function NavItem({
  path,
  label,
  icon: Icon,
  collapsed,
  onClick,
}: NavItemConfig & { collapsed: boolean; onClick: () => void }) {
  return (
    <NavLink
      to={path}
      onClick={onClick}
      aria-label={label}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        [
          "group relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-[13px] font-bold transition-all duration-200",
          collapsed ? "justify-center" : "",
          isActive
            ? "bg-[var(--color-accent)] text-white shadow-[0_14px_26px_rgba(15,118,110,0.18)]"
            : "text-[var(--color-text-secondary)] hover:bg-white hover:text-[var(--color-text-primary)] hover:shadow-[0_10px_24px_rgba(23,33,43,0.08)]",
        ].join(" ")
      }
    >
      {({ isActive }) => (
        <>
          <Icon className="h-4 w-4 shrink-0" />
          <span
            className={[
              "min-w-0 truncate transition-[opacity,width] duration-200",
              collapsed ? "w-0 opacity-0" : "w-auto opacity-100",
            ].join(" ")}
          >
            {label}
          </span>
          {!collapsed && isActive && <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0" />}
        </>
      )}
    </NavLink>
  );
}

function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
  onToggleCollapsed,
  onQuickAsk,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleCollapsed: () => void;
  onQuickAsk: (question: string) => void;
}) {
  const groupedNav = useMemo(
    () =>
      navItems.reduce<Record<NavItemConfig["section"], NavItemConfig[]>>(
        (groups, item) => {
          groups[item.section].push(item);
          return groups;
        },
        { Workspace: [], Intelligence: [], System: [] }
      ),
    []
  );

  return (
    <aside
      aria-label="Main navigation"
      className={[
        "app-sidebar fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[var(--color-border)] transition-all duration-300 ease-out",
        collapsed ? "md:w-[86px]" : "md:w-[280px]",
        mobileOpen ? "w-[288px] translate-x-0" : "w-[288px] -translate-x-full md:translate-x-0",
      ].join(" ")}
    >
      <div className="flex min-h-[76px] items-center gap-3 border-b border-[var(--color-border-subtle)] px-4">
        <div className="anim-float flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent)] text-white shadow-[0_18px_30px_rgba(15,118,110,0.22)]">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className={`min-w-0 transition-all duration-200 ${collapsed ? "md:w-0 md:opacity-0" : "opacity-100"}`}>
          <p className="truncate text-[15px] font-black tracking-normal text-[var(--color-text-primary)]">Knowledge OS</p>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[var(--color-text-muted)]">Admin Console</p>
        </div>
        <button
          type="button"
          className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-text-muted)] transition hover:bg-white hover:text-[var(--color-text-primary)] md:hidden"
          onClick={onCloseMobile}
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <button
        type="button"
        onClick={onToggleCollapsed}
        className="absolute -right-4 top-[92px] hidden h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] shadow-[0_10px_24px_rgba(23,33,43,0.12)] transition hover:text-[var(--color-text-primary)] md:flex"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
      </button>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {Object.entries(groupedNav).map(([section, items]) => (
          <div key={section} className="mb-5 last:mb-0">
            <p
              className={[
                "mb-2 px-3 text-[10px] font-black uppercase tracking-[0.14em] text-[var(--color-text-dim)] transition",
                collapsed ? "md:px-0 md:text-center md:text-[0px]" : "",
              ].join(" ")}
            >
              <span className={collapsed ? "md:hidden" : ""}>{section}</span>
              {collapsed && <span className="hidden h-px w-full bg-[var(--color-border)] md:block" />}
            </p>
            <div className="space-y-1.5">
              {items.map((item) => (
                <NavItem key={item.path} {...item} collapsed={collapsed} onClick={onCloseMobile} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className={`border-t border-[var(--color-border-subtle)] p-3 transition-all duration-200 ${collapsed ? "md:opacity-0" : "opacity-100"}`}>
        <div className="glass-flat p-3">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.12em] text-[var(--color-text-secondary)]">
              <Zap className="h-3.5 w-3.5 text-[var(--color-amber)]" />
              Quick Ask
            </span>
            <span className="badge badge-success">Live</span>
          </div>
          <label className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 shadow-[0_1px_0_rgba(255,255,255,0.75)_inset]">
            <Search className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" />
            <input
              type="text"
              placeholder="Ask anything"
              aria-label="Quick ask"
              className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  const val = event.currentTarget.value.trim();
                  if (val) {
                    onQuickAsk(val);
                    event.currentTarget.value = "";
                  }
                }
              }}
            />
          </label>
        </div>
      </div>
    </aside>
  );
}

function TopBar({
  collapsed,
  onOpenMobile,
}: {
  collapsed: boolean;
  onOpenMobile: () => void;
}) {
  const location = useLocation();
  const active = navItems.find((item) => item.path === location.pathname) ?? navItems[0];
  const ActiveIcon = active.icon;

  return (
    <header className="app-topbar sticky top-0 z-30 border-b border-[var(--color-border-subtle)]">
      <div className="mx-auto flex max-w-[1500px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMobile}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-border)] bg-white text-[var(--color-text-primary)] shadow-[0_10px_24px_rgba(23,33,43,0.08)] transition hover:border-[var(--color-border-accent)] md:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden h-10 items-center gap-3 rounded-lg border border-[var(--color-border)] bg-white px-3 shadow-[0_1px_0_rgba(255,255,255,0.78)_inset] sm:flex">
          <ActiveIcon className="h-4 w-4 text-[var(--color-accent)]" />
          <div className="leading-tight">
            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[var(--color-text-muted)]">{active.section}</p>
            <p className="text-sm font-black text-[var(--color-text-primary)]">{active.label}</p>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <label className="mx-auto flex h-10 max-w-xl items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white/90 px-3 shadow-[0_1px_0_rgba(255,255,255,0.78)_inset] transition focus-within:border-[var(--color-border-accent)] focus-within:shadow-[0_0_0_4px_rgba(15,118,110,0.1)]">
            <Search className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
            <input
              aria-label="Search workspace"
              placeholder="Search workspace"
              className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-muted)]"
            />
            <span className="hidden items-center gap-1 rounded-md bg-[var(--color-bg-secondary)] px-2 py-1 text-[10px] font-black text-[var(--color-text-muted)] lg:flex">
              <Command className="h-3 w-3" /> K
            </span>
          </label>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <span className="badge badge-success">
            <span className="live-dot" />
            Online
          </span>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] shadow-[0_1px_0_rgba(255,255,255,0.78)_inset] transition hover:border-[var(--color-border-accent)] hover:text-[var(--color-text-primary)]"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1500px] items-center gap-2 px-4 pb-3 sm:hidden">
        <ActiveIcon className="h-4 w-4 text-[var(--color-accent)]" />
        <span className="text-sm font-black text-[var(--color-text-primary)]">{active.label}</span>
        <span className="ml-auto badge badge-success">
          <span className="live-dot" />
          Online
        </span>
      </div>
      <span className="sr-only">{collapsed ? "Sidebar collapsed" : "Sidebar expanded"}</span>
    </header>
  );
}

function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Quick Ask states
  const [showQuickAsk, setShowQuickAsk] = useState(false);
  const [quickAskQuery, setQuickAskQuery] = useState("");
  const [quickAskLoading, setQuickAskLoading] = useState(false);
  const [quickAskAnswer, setQuickAskAnswer] = useState("");
  const [quickAskCitations, setQuickAskCitations] = useState<any[]>([]);
  const [quickAskError, setQuickAskError] = useState("");

  const handleQuickAsk = useCallback(async (question: string) => {
    if (!question.trim()) return;
    setQuickAskQuery(question);
    setShowQuickAsk(true);
    setQuickAskLoading(true);
    setQuickAskAnswer("");
    setQuickAskCitations([]);
    setQuickAskError("");

    try {
      const res = await api.ask(question);
      if (res.success && res.data) {
        setQuickAskAnswer(res.data.answer || "No response generated.");
        setQuickAskCitations(res.data.sources || []);
      } else {
        setQuickAskError(res.error || "Failed to retrieve an answer.");
      }
    } catch (err: any) {
      setQuickAskError(err.message || "An unexpected error occurred.");
    } finally {
      setQuickAskLoading(false);
    }
  }, []);

  const openMobile = useCallback(() => setMobileOpen(true), []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  return (
    <div className="min-h-screen">
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={closeMobile}
        onToggleCollapsed={() => setSidebarCollapsed((value) => !value)}
        onQuickAsk={handleQuickAsk}
      />

      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-[rgba(23,33,43,0.42)] backdrop-blur-sm md:hidden"
          onClick={closeMobile}
          aria-label="Close navigation overlay"
        />
      )}

      <main
        className={[
          "min-h-screen transition-[padding] duration-300 ease-out",
          sidebarCollapsed ? "md:pl-[86px]" : "md:pl-[280px]",
        ].join(" ")}
      >
        <TopBar collapsed={sidebarCollapsed} onOpenMobile={openMobile} />
        <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          <Routes>
            <Route path="/" element={<Navigate to="/overview" replace />} />
            <Route path="/overview" element={<PageTransition><Overview /></PageTransition>} />
            <Route path="/sources" element={<PageTransition><Sources /></PageTransition>} />
            <Route path="/documents" element={<PageTransition><Documents /></PageTransition>} />
            <Route path="/decisions" element={<PageTransition><Decisions /></PageTransition>} />
            <Route path="/contradictions" element={<PageTransition><Contradictions /></PageTransition>} />
            <Route path="/experts" element={<PageTransition><Experts /></PageTransition>} />
            <Route path="/analytics" element={<PageTransition><Analytics /></PageTransition>} />
            <Route path="/audit" element={<PageTransition><AuditLogs /></PageTransition>} />
            <Route path="/settings" element={<PageTransition><SettingsPage /></PageTransition>} />
          </Routes>
        </div>
      </main>

      {/* Quick Ask Response Modal */}
      {showQuickAsk && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[rgba(23,33,43,0.6)] backdrop-blur-md anim-fade">
          <div className="glass max-w-2xl w-full p-6 space-y-4 anim-scale-up max-h-[90vh] flex flex-col relative shadow-[0_20px_50px_rgba(0,0,0,0.3)]">
            <button 
              onClick={() => setShowQuickAsk(false)} 
              className="absolute top-4 right-4 p-1.5 rounded-lg hover:bg-[rgba(255,255,255,0.05)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
              aria-label="Close modal"
            >
              <X className="w-4.5 h-4.5" />
            </button>

            <div className="flex items-center gap-2 border-b border-[var(--color-border-subtle)] pb-3">
              <Zap className="h-5 w-5 text-[var(--color-amber)]" />
              <h3 className="text-lg font-extrabold text-[var(--color-text-primary)]">Quick Ask Response</h3>
            </div>

            <div className="text-xs text-[var(--color-text-muted)] font-bold">
              Question: <span className="text-[var(--color-text-primary)] font-semibold">"{quickAskQuery}"</span>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-4">
              {quickAskLoading ? (
                <div className="flex flex-col items-center justify-center py-12 space-y-3">
                  <RefreshCw className="w-8 h-8 text-[var(--color-accent)] anim-spin" />
                  <p className="text-xs text-[var(--color-text-muted)] font-medium">Querying Knowledge Base...</p>
                </div>
              ) : quickAskError ? (
                <div className="bg-[rgba(239,68,68,0.1)] border border-[rgba(239,68,68,0.2)] rounded-xl p-4 text-sm text-red-400 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>{quickAskError}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="glass-flat p-4 rounded-xl space-y-2">
                    <p className="text-xs font-bold text-[var(--color-accent)] uppercase tracking-wider">Answer</p>
                    <p className="text-[13px] text-[var(--color-text-primary)] leading-relaxed whitespace-pre-wrap">{quickAskAnswer}</p>
                  </div>

                  {quickAskCitations.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider">Sources & Citations</p>
                      <div className="grid grid-cols-1 gap-2.5">
                        {quickAskCitations.map((c: any, index: number) => (
                          <div key={index} className="glass-flat p-3 rounded-lg border border-[var(--color-border-subtle)] space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-[var(--color-text-primary)] flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                                {c.document_title}
                              </span>
                              {c.source_type && (
                                <span className="badge badge-neutral text-[9px] uppercase font-bold tracking-wider">{c.source_type}</span>
                              )}
                            </div>
                            {c.excerpt && (
                              <p className="text-xs text-[var(--color-text-secondary)] italic bg-[rgba(255,255,255,0.02)] p-2 rounded leading-normal">
                                "{c.excerpt.slice(0, 250)}{c.excerpt.length > 250 ? '...' : ''}"
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-[var(--color-border-subtle)] pt-3 flex justify-end">
              <button onClick={() => setShowQuickAsk(false)} className="btn btn-ghost">Dismiss</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
