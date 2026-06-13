import { useQuery } from "@tanstack/react-query";
import {
  FileText, Database, HelpCircle, CheckCircle, AlertTriangle,
  Activity, TrendingUp, Clock, Zap, Shield, FileInput, RefreshCw
} from "lucide-react";
import { api } from "../lib/api";
import { SkeletonCard, SkeletonStat, SkeletonRow, ErrorState, AnimatedList } from "../components/ui";
import { formatNumber, timeAgo } from "../lib/utils";

const statIcons = [
  { key: "total_documents", label: "Documents", icon: FileText, color: "#6366f1" },
  { key: "active_sources", label: "Active Sources", icon: Database, color: "#10b981" },
  { key: "total_questions", label: "Questions", icon: HelpCircle, color: "#3b82f6" },
  { key: "total_answers", label: "Answers", icon: CheckCircle, color: "#10b981" },
  { key: "contradictions_open", label: "Contradictions", icon: AlertTriangle, color: "#f59e0b" },
  { key: "avg_confidence", label: "Confidence", icon: TrendingUp, color: "#a78bfa" },
];

const activityIcon = (type: string) => {
  if (type?.includes("ingest")) return FileInput;
  if (type?.includes("question")) return HelpCircle;
  if (type?.includes("sync")) return RefreshCw;
  if (type?.includes("decision")) return CheckCircle;
  if (type?.includes("alert")) return AlertTriangle;
  return Activity;
};

const activityBadge = (type: string) => {
  if (type?.includes("ingest")) return "badge-success";
  if (type?.includes("question")) return "badge-info";
  if (type?.includes("sync")) return "badge-accent";
  if (type?.includes("decision")) return "badge-warning";
  if (type?.includes("alert")) return "badge-danger";
  return "badge-neutral";
};

export default function Overview() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["overview"],
    queryFn: api.getOverview,
  });

  const health = Math.round(Number(data?.data?.avg_confidence ?? 0) * 100);
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (health / 100) * circumference;

  const stats = data?.data;
  const activity = stats?.recent_activity ?? [];

  if (error) return <ErrorState message={(error as Error).message} retry={refetch} />;

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Header */}
      <header className="anim-fade">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Dashboard <span className="grad-text">Overview</span>
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">Real-time knowledge system health and activity</p>
      </header>

      {/* Health Score + Quick Stats Row */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-4 lg:gap-6">
        {/* Health Score */}
        <div className="glass health-card p-6 flex items-center gap-5 anim-slide card-lift">
          <div className="relative w-24 h-24 shrink-0">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(23,33,43,0.1)" strokeWidth="7" />
              <circle
                cx="50" cy="50" r="42" fill="none"
                stroke="url(#scoreGrad)" strokeWidth="7" strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                style={{ transition: "stroke-dashoffset 1s ease-out" }}
              />
              <defs>
                <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#a78bfa" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-extrabold grad-text">{isLoading ? "-" : health}</span>
              <span className="text-[8px] text-[var(--color-text-muted)] uppercase tracking-wider font-semibold">Score</span>
            </div>
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[var(--color-text-primary)]">Knowledge Health</h2>
            <p className="text-xs text-[var(--color-text-muted)] mt-1 leading-relaxed">
              Based on freshness, coverage, accuracy, and citation quality across all sources
            </p>
            <div className="flex gap-2 mt-3">
              <span className="badge badge-success"><Shield className="w-3 h-3" />Healthy</span>
              <span className="badge badge-neutral flex items-center gap-1.5"><span className="live-dot" />Live</span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        {isLoading ? (
          <SkeletonStat count={6} />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {statIcons.map((s, i) => {
              const val = stats?.[s.key];
              const num = s.key === "avg_confidence" ? Number(val ?? 0).toFixed(2) : formatNumber(val);
              return (
                <div key={s.key} className={`glass p-4 anim-slide delay-${i + 1} card-lift`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `${s.color}12` }}>
                      <s.icon className="w-4 h-4" style={{ color: s.color }} />
                    </div>
                  </div>
                  <p className="stat-value" style={{ color: "var(--color-text-primary)" }}>{num}</p>
                  <p className="stat-label">{s.label}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Activity Feed */}
      <div className="glass p-5 sm:p-6 anim-slide delay-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--color-accent)]" />
            Recent Activity
          </h2>
          <span className="text-[10px] text-[var(--color-text-muted)] uppercase tracking-wider font-semibold flex items-center gap-1.5">
            <span className="live-dot" />Live Feed
          </span>
        </div>
        {isLoading ? (
          <SkeletonRow count={5} />
        ) : activity.length === 0 ? (
          <div className="text-center py-8 text-xs text-[var(--color-text-muted)]">No recent activity</div>
        ) : (
          <AnimatedList className="space-y-1" stagger={40}>
            {activity.map((a: any, i: number) => {
              const Icon = activityIcon(a.type);
              return (
                <div key={i} className="flex items-center gap-3 rounded-lg px-3 py-2.5 table-row">
                  <div className="w-7 h-7 rounded-md flex items-center justify-center bg-[var(--color-accent-dim)] shrink-0">
                    <Icon className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                  </div>
                  <p className="flex-1 text-[13px] text-[var(--color-text-primary)] truncate min-w-0">{a.description || a.type}</p>
                  <span className={`badge ${activityBadge(a.type)} hidden sm:inline-flex`}>{a.type?.replace(/_/g, " ")}</span>
                  <span className="text-[11px] text-[var(--color-text-dim)] font-medium tabular-nums shrink-0 w-10 text-right flex items-center gap-1">
                    <Clock className="w-3 h-3 hidden sm:block" />{timeAgo(a.timestamp)}
                  </span>
                </div>
              );
            })}
          </AnimatedList>
        )}
      </div>
    </div>
  );
}
