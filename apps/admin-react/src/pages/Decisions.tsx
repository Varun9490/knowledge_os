import { Scale, Clock, User, Tag, Gavel } from "lucide-react";

const decisions = [
  { id: "1", decision: "Migrate all services to Kubernetes by Q4", topic: "Infrastructure", owner: "Sarah Chen", status: "active", date: "Jan 15", tags: ["k8s", "migration"], source: "Architecture Review" },
  { id: "2", decision: "Adopt TypeScript strict mode across all repos", topic: "Engineering Standards", owner: "Alex Kim", status: "active", date: "Jan 10", tags: ["typescript", "standards"], source: "Tech Radar" },
  { id: "3", decision: "Use Gemini API for all LLM workloads", topic: "AI/ML", owner: "Varun M", status: "active", date: "Jan 8", tags: ["ai", "gemini"], source: "ML Platform RFC" },
  { id: "4", decision: "Deprecate legacy REST API by March", topic: "API", owner: "Jordan Lee", status: "pending", date: "Jan 5", tags: ["api", "deprecation"], source: "API Review" },
  { id: "5", decision: "Standardize on PostgreSQL for all new services", topic: "Database", owner: "Maria G", status: "active", date: "Dec 20", tags: ["postgres", "database"], source: "DB Strategy Doc" },
  { id: "6", decision: "Use SSO for all internal tools", topic: "Security", owner: "David W", status: "superseded", date: "Nov 15", tags: ["security", "sso"], source: "Security Policy" },
];

const statusBadge: Record<string, string> = { active: "badge-success", pending: "badge-warning", superseded: "badge-neutral", revoked: "badge-danger" };

export default function Decisions() {
  return (
    <div className="space-y-6 lg:space-y-8">
      <header className="anim-fade">
        <div className="flex items-center gap-2 mb-1">
          <Gavel className="w-4 h-4 text-[var(--color-amber)]" />
          <span className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-[0.15em]">Records</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Decision <span className="grad-text">Explorer</span>
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1.5">Track extracted decisions, owners, and status</p>
      </header>

      <div className="space-y-3.5">
        {decisions.length === 0 ? (
          <div className="card p-10 empty-state">
            <Scale className="empty-state-icon" />
            <p className="empty-state-title">No decisions extracted</p>
            <p className="empty-state-desc">Decisions will appear here once documents are ingested and processed.</p>
          </div>
        ) : decisions.map((d, i) => (
          <div key={d.id} className="card p-4 sm:p-5 anim-slide" style={{ animationDelay: `${(i + 1) * 50}ms` }}>
            <div className="flex flex-col sm:flex-row sm:items-start gap-3.5">
              <div className="icon-bubble w-10 h-10" style={{ background: "var(--color-accent-dim)" }}>
                <Scale className="w-4 h-4 text-[var(--color-accent)]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                  <h3 className="text-sm font-bold text-[var(--color-text-primary)]">{d.decision}</h3>
                  <span className={`badge ${statusBadge[d.status]} shrink-0 w-fit`}>{d.status}</span>
                </div>
                <p className="text-xs text-[var(--color-text-muted)] mb-3">From: <span className="text-[var(--color-text-secondary)]">{d.source}</span></p>
                <hr className="grad-divider mb-3" />
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--color-text-secondary)]">
                  <span className="flex items-center gap-1.5"><Tag className="w-3 h-3 text-[var(--color-violet)]" />{d.topic}</span>
                  <span className="flex items-center gap-1.5"><User className="w-3 h-3 text-[var(--color-cyan)]" />{d.owner}</span>
                  <span className="flex items-center gap-1.5"><Clock className="w-3 h-3 text-[var(--color-amber)]" />{d.date}</span>
                  <div className="flex gap-1.5 sm:ml-auto">
                    {d.tags.map((t) => <span key={t} className="badge badge-neutral">{t}</span>)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
