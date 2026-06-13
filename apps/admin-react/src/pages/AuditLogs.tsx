import { ClipboardList, User, Clock, Search, Filter, ScrollText, MessageSquare, DownloadCloud, RefreshCw, ThumbsUp, AlertTriangle, Link, ShieldAlert, Cpu } from "lucide-react";
import { useState, useEffect } from "react";

const allLogs = [
  { id: "1", user: "Sarah Chen", action: "ask_question", detail: "How does deployment work?", conf: 0.92, time: "2m ago" },
  { id: "2", user: "System", action: "ingestion_complete", detail: "Deployment Guide v3 indexed (42 chunks)", conf: null, time: "5m ago" },
  { id: "3", user: "Alex Kim", action: "ask_question", detail: "What are our TypeScript standards?", conf: 0.88, time: "8m ago" },
  { id: "4", user: "System", action: "sync_completed", detail: "Google Drive sync - 14 documents", conf: null, time: "12m ago" },
  { id: "5", user: "Varun M", action: "submit_feedback", detail: "Marked answer #3840 as helpful", conf: null, time: "15m ago" },
  { id: "6", user: "Jordan Lee", action: "ask_question", detail: "Where is the API deprecation timeline?", conf: 0.45, time: "20m ago" },
  { id: "7", user: "System", action: "contradiction_detected", detail: "Deployment approval conflict detected", conf: null, time: "25m ago" },
  { id: "8", user: "Maria G", action: "ask_question", detail: "What is the DB backup schedule?", conf: 0.71, time: "30m ago" },
  { id: "9", user: "System", action: "freshness_alert", detail: "API Standards freshness below 30%", conf: null, time: "1h ago" },
  { id: "10", user: "David W", action: "ingest_url", detail: "Ingested: https://wiki.internal/security", conf: null, time: "2h ago" },
];

const actionConfig: Record<string, { cls: string; icon: any; label: string }> = {
  ask_question: { cls: "badge-info", icon: MessageSquare, label: "Question Asked" },
  ingestion_complete: { cls: "badge-success", icon: DownloadCloud, label: "Ingestion" },
  sync_completed: { cls: "badge-success", icon: RefreshCw, label: "Sync Complete" },
  submit_feedback: { cls: "badge-neutral", icon: ThumbsUp, label: "Feedback" },
  contradiction_detected: { cls: "badge-warning", icon: AlertTriangle, label: "Contradiction" },
  freshness_alert: { cls: "badge-danger", icon: ShieldAlert, label: "Stale Content" },
  ingest_url: { cls: "badge-accent", icon: Link, label: "URL Ingested" },
};

const PAGE_SIZE = 5;

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export default function AuditLogs() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const debouncedQ = useDebounce(q, 150);
  const filtered = allLogs.filter((l) => l.detail.toLowerCase().includes(debouncedQ.toLowerCase()) || l.user.toLowerCase().includes(debouncedQ.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  useEffect(() => {
    setPage(0);
  }, [debouncedQ]);

  return (
    <div className="space-y-6 lg:space-y-8 pb-10">
      <header className="anim-fade">
        <div className="flex items-center gap-2 mb-2">
          <ScrollText className="w-4 h-4 text-[var(--color-cyan)]" />
          <span className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-[0.15em]">Security & Compliance</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Audit <span className="grad-text">Event Trail</span>
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-2 max-w-2xl">
          An immutable, chronological record of all system queries, background syncs, and administrative actions.
        </p>
      </header>

      {/* Premium Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 anim-slide delay-1 relative z-10">
        <div className="flex-1 flex items-center gap-3 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-2xl px-4 py-3 shadow-[0_4px_16px_rgba(0,0,0,0.02)] transition-all focus-within:shadow-[0_4px_24px_rgba(var(--color-cyan-rgb),0.15)] focus-within:border-[var(--color-cyan)]">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
          <input 
            type="text" 
            placeholder="Search by event detail, user, or action type..." 
            value={q} 
            onChange={(e) => setQ(e.target.value)} 
            className="bg-transparent flex-1 text-sm text-[var(--color-text-primary)] placeholder-[var(--color-text-dim)] outline-none min-w-0" 
          />
        </div>
        <button className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-strong)] transition-all shadow-sm">
          <Filter className="w-4 h-4" /> 
          Filters
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 empty-state anim-slide delay-2 text-center border border-dashed border-[var(--color-border-strong)] bg-transparent shadow-none">
          <div className="w-16 h-16 rounded-full bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] flex items-center justify-center mx-auto mb-4 shadow-sm">
            <ClipboardList className="w-8 h-8 text-[var(--color-text-dim)]" />
          </div>
          <p className="text-lg font-semibold text-[var(--color-text-primary)] mb-1">No events found</p>
          <p className="text-sm text-[var(--color-text-muted)] max-w-sm mx-auto">
            {q ? `We couldn't find any logs matching "${q}". Try a different keyword.` : "Your event trail is currently empty. Actions will appear here automatically."}
          </p>
        </div>
      ) : (
        <div className="relative anim-slide delay-2">
          {/* Timeline connecting line */}
          <div className="absolute left-6 sm:left-[4.5rem] top-8 bottom-8 w-px bg-gradient-to-b from-[var(--color-border-subtle)] via-[var(--color-border-strong)] to-transparent hidden sm:block z-0"></div>

          <div className="space-y-4 sm:space-y-6 relative z-10">
            {paged.map((l, i) => {
              const config = actionConfig[l.action] || { cls: "badge-neutral", icon: ClipboardList, label: l.action };
              const Icon = config.icon;
              
              return (
                <div key={l.id} className="group flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
                  
                  {/* Left Column: Timestamp & User Icon */}
                  <div className="flex sm:w-32 shrink-0 sm:justify-end items-center sm:items-start gap-4">
                    <div className="text-right hidden sm:block pt-2">
                      <span className="block text-[11px] font-mono text-[var(--color-text-secondary)]">{l.time}</span>
                    </div>
                    <div className={`w-10 h-10 rounded-full border-[3px] border-[var(--color-bg-base)] flex items-center justify-center shrink-0 shadow-sm relative z-10 transition-transform group-hover:scale-110 duration-300 ${l.user === 'System' ? 'bg-[var(--color-bg-surface)]' : 'bg-gradient-to-br from-[var(--color-accent)] to-[var(--color-cyan)]'}`}>
                      {l.user === "System" ? (
                        <Cpu className="w-4 h-4 text-[var(--color-text-muted)]" />
                      ) : (
                        <User className="w-4 h-4 text-white" />
                      )}
                    </div>
                  </div>

                  {/* Right Column: Event Card */}
                  <div className="flex-1 min-w-0 w-full sm:w-auto">
                    <div className="p-4 sm:p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] shadow-[0_2px_8px_rgba(0,0,0,0.02)] transition-all duration-300 group-hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] group-hover:border-[var(--color-border-strong)] group-hover:-translate-y-0.5">
                      
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2.5">
                          <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${config.cls}`}>
                            <Icon className="w-3 h-3" />
                            {config.label}
                          </span>
                          <span className="text-xs font-medium text-[var(--color-text-secondary)] flex items-center gap-1.5">
                            <span className="w-1 h-1 rounded-full bg-[var(--color-border-strong)]"></span>
                            {l.user}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-[var(--color-text-muted)] sm:hidden flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {l.time}
                        </span>
                      </div>

                      <p className="text-sm sm:text-[15px] font-medium text-[var(--color-text-primary)] leading-relaxed">
                        {l.detail}
                      </p>

                      {l.conf !== null && (
                        <div className="mt-3 pt-3 border-t border-[var(--color-border-subtle)] flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[var(--color-bg-base)] overflow-hidden max-w-[120px]">
                            <div 
                              className="h-full rounded-full bg-gradient-to-r from-[var(--color-cyan)] to-[var(--color-accent)]" 
                              style={{ width: `${l.conf * 100}%` }}
                            ></div>
                          </div>
                          <span className="text-[10px] font-mono text-[var(--color-text-secondary)] font-medium">
                            {(l.conf * 100).toFixed(0)}% Confidence
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          
          {/* Pagination */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[var(--color-border-subtle)] anim-fade">
            <span className="text-xs font-medium text-[var(--color-text-muted)]">
              Showing <span className="text-[var(--color-text-primary)]">{page * PAGE_SIZE + 1}</span> to <span className="text-[var(--color-text-primary)]">{Math.min((page + 1) * PAGE_SIZE, filtered.length)}</span> of <span className="text-[var(--color-text-primary)]">{filtered.length}</span> events
            </span>
            <div className="flex gap-2">
              <button
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Previous
              </button>
              <button
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
