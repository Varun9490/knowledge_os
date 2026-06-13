import { AlertTriangle, FileText, CheckCircle, ChevronDown, ChevronUp, Siren } from "lucide-react";
import { useState } from "react";

const items = [
  { id: "1", severity: "critical", desc: "Deployment requires approval vs. auto-deploy on merge", docA: "Deployment Process v3", exA: "All production deployments require VP-level approval before proceeding.", docB: "CI/CD Pipeline Guide", exB: "Merges to main automatically trigger production deployment.", resolved: false },
  { id: "2", severity: "high", desc: "API rate limit discrepancy (100 vs 500 req/min)", docA: "API Design Standards", exA: "Rate limiting: 100 requests per minute per client.", docB: "Developer Onboarding", exB: "Our APIs support up to 500 requests per minute.", resolved: false },
  { id: "3", severity: "medium", desc: "Database backup schedule inconsistency", docA: "DB Ops Runbook", exA: "Full backups are taken every 24 hours at 2 AM UTC.", docB: "Incident Response Plan", exB: "Database backups occur every 6 hours.", resolved: false },
  { id: "4", severity: "low", desc: "Onboarding timeline differs across docs", docA: "HR Policy", exA: "Onboarding is completed within 2 weeks.", docB: "Engineering Handbook", exB: "New engineers should expect a 30-day onboarding period.", resolved: true },
];

const severityConfig: Record<string, { badge: string; color: string; bg: string }> = {
  critical: { badge: "badge-danger", color: "var(--color-rose)", bg: "rgba(239,68,68,0.04)" },
  high: { badge: "badge-warning", color: "var(--color-amber)", bg: "rgba(245,158,11,0.04)" },
  medium: { badge: "badge-info", color: "var(--color-blue)", bg: "rgba(37,99,235,0.04)" },
  low: { badge: "badge-neutral", color: "var(--color-text-muted)", bg: "rgba(107,114,128,0.04)" },
};

export default function Contradictions() {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-6 lg:space-y-8">
      <header className="anim-fade">
        <div className="flex items-center gap-2 mb-1">
          <Siren className="w-4 h-4 text-[var(--color-rose)]" />
          <span className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-[0.15em]">Alerts</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Contradiction <span className="grad-text">Detection</span>
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1.5">Automatically detected conflicting statements across sources</p>
      </header>

      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="card p-10 empty-state">
            <AlertTriangle className="empty-state-icon" />
            <p className="empty-state-title">No contradictions detected</p>
            <p className="empty-state-desc">Your knowledge base is consistent across all sources. Contradictions will appear here when found.</p>
          </div>
        ) : items.map((c, i) => {
          const cfg = severityConfig[c.severity]!;
          const isExpanded = expanded[c.id] ?? true;

          return (
            <div key={c.id} className="card overflow-hidden anim-slide" style={{ animationDelay: `${(i + 1) * 50}ms`, borderLeftWidth: "3px", borderLeftColor: cfg.color }}>
              <div className="p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AlertTriangle className="w-5 h-5 shrink-0" style={{ color: cfg.color }} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-[var(--color-text-primary)] truncate">{c.desc}</h3>
                        <button
                          onClick={() => setExpanded((prev) => ({ ...prev, [c.id]: !isExpanded }))}
                          className="p-0.5 rounded-md hover:bg-[rgba(255,255,255,0.05)] transition-colors shrink-0"
                          aria-label={isExpanded ? "Collapse details" : "Expand details"}
                        >
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-[var(--color-text-muted)]" /> : <ChevronDown className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />}
                        </button>
                      </div>
                      <span className={`badge ${cfg.badge} mt-1`}>{c.severity}</span>
                    </div>
                  </div>
                  {c.resolved ? (
                    <span className="badge badge-success shrink-0"><CheckCircle className="w-3 h-3" />Resolved</span>
                  ) : (
                    <button className="btn btn-ghost text-xs shrink-0 w-fit">Resolve</button>
                  )}
                </div>

                {isExpanded && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 anim-scale">
                    {[{ doc: c.docA, ex: c.exA }, { doc: c.docB, ex: c.exB }].map((side, j) => (
                      <div key={j} className="rounded-xl p-3.5" style={{ background: cfg.bg, border: `1px solid ${cfg.color}18` }}>
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <FileText className="w-3 h-3" style={{ color: cfg.color }} />
                          <span className="text-xs font-bold text-[var(--color-text-primary)]">{side.doc}</span>
                        </div>
                        <p className="text-xs text-[var(--color-text-secondary)] italic leading-relaxed">"{side.ex}"</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
