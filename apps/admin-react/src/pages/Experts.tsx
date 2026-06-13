import { FileText, Star, Award, Users as UsersIcon } from "lucide-react";

const experts = [
  { name: "Sarah Chen", topics: ["Infrastructure", "Kubernetes", "DevOps"], score: 0.94, docs: 47, citations: 312, avatar: "SC", role: "Principal Engineer", rank: 1 },
  { name: "Alex Kim", topics: ["TypeScript", "Frontend", "React"], score: 0.89, docs: 38, citations: 256, avatar: "AK", role: "Staff Engineer", rank: 2 },
  { name: "Varun M", topics: ["AI/ML", "Gemini", "RAG"], score: 0.87, docs: 29, citations: 198, avatar: "VM", role: "ML Engineer", rank: 3 },
  { name: "Maria G", topics: ["Database", "PostgreSQL", "Performance"], score: 0.82, docs: 34, citations: 187, avatar: "MG", role: "Senior DBA", rank: 4 },
  { name: "Jordan Lee", topics: ["API Design", "GraphQL", "REST"], score: 0.78, docs: 22, citations: 145, avatar: "JL", role: "Backend Lead", rank: 5 },
  { name: "David W", topics: ["Security", "Auth", "Compliance"], score: 0.75, docs: 19, citations: 98, avatar: "DW", role: "Security Engineer", rank: 6 },
];

const gradients = [
  "linear-gradient(135deg, #7c3aed, #a78bfa)",
  "linear-gradient(135deg, #2563eb, #06b6d4)",
  "linear-gradient(135deg, #22c55e, #34d399)",
  "linear-gradient(135deg, #f59e0b, #fbbf24)",
  "linear-gradient(135deg, #ef4444, #f97316)",
  "linear-gradient(135deg, #d946ef, #ec4899)",
];

function getGradient(i: number) {
  return gradients[i % gradients.length];
}

const rankColors = ["text-[color(display-p3_0.85_0.65_0.1)]", "text-[var(--color-text-muted)]", "text-[var(--color-amber)]"];

export default function Experts() {
  return (
    <div className="space-y-6 lg:space-y-8">
      <header className="anim-fade">
        <div className="flex items-center gap-2 mb-1">
          <UsersIcon className="w-4 h-4 text-[var(--color-violet)]" />
          <span className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-[0.15em]">People</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Expert <span className="grad-text">Finder</span>
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1.5">Domain experts by authorship, contributions, and citations</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-5">
        {experts.length === 0 ? (
          <div className="col-span-full card p-10 empty-state">
            <Star className="empty-state-icon" />
            <p className="empty-state-title">No experts identified</p>
            <p className="empty-state-desc">Experts will appear here once documents are ingested and authorship is analyzed.</p>
          </div>
        ) : experts.map((e, i) => (
          <div key={e.name} className="card p-5 anim-slide" style={{ animationDelay: `${(i + 1) * 50}ms` }}>
            {/* Rank badge */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white text-base font-bold shrink-0" style={{ background: getGradient(i) }} aria-hidden="true">
                  {e.avatar}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-[var(--color-text-primary)] truncate">{e.name}</h3>
                    {e.rank <= 3 && <Award className="w-3.5 h-3.5 text-[var(--color-amber)] shrink-0" />}
                  </div>
                  <p className="text-[11px] text-[var(--color-text-muted)]">{e.role}</p>
                </div>
              </div>
              <span className="text-lg font-extrabold tabular-nums" style={{ color: "var(--color-text-dim)" }}>#{e.rank}</span>
            </div>

            {/* Score */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] text-[var(--color-text-muted)] font-medium">Expertise Score</span>
                <span className="text-xs font-extrabold grad-text tabular-nums">{(e.score * 100).toFixed(0)}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${e.score * 100}%`, background: getGradient(i) }} />
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-2.5 mb-4">
              <div className="rounded-xl bg-[var(--color-bg-surface)] p-3 text-center">
                <div className="flex items-center justify-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[var(--color-violet)]" />
                  <span className="text-base font-bold tabular-nums">{e.docs}</span>
                </div>
                <p className="stat-label">Documents</p>
              </div>
              <div className="rounded-xl bg-[var(--color-bg-surface)] p-3 text-center">
                <div className="flex items-center justify-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-[var(--color-amber)]" />
                  <span className="text-base font-bold tabular-nums">{e.citations}</span>
                </div>
                <p className="stat-label">Citations</p>
              </div>
            </div>

            {/* Topics */}
            <div className="flex flex-wrap gap-1.5">
              {e.topics.map((t) => <span key={t} className="badge badge-neutral">{t}</span>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
