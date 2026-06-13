import { TrendingUp, HelpCircle, FileText, PieChart as PieIcon, BarChart3 } from "lucide-react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from "recharts";
import { useEffect, useRef, useState } from "react";

const queryTrend = [
  { day: "Mon", queries: 45 }, { day: "Tue", queries: 72 }, { day: "Wed", queries: 89 },
  { day: "Thu", queries: 64 }, { day: "Fri", queries: 93 }, { day: "Sat", queries: 24 }, { day: "Sun", queries: 18 },
];

const topDocs = [
  { name: "Deployment Process", citations: 312 },
  { name: "API Standards", citations: 256 },
  { name: "K8s Migration", citations: 198 },
  { name: "Onboarding Guide", citations: 187 },
  { name: "Security Policy", citations: 145 },
];

const srcDist = [
  { name: "Google Drive", value: 423, color: "#0f766e" },
  { name: "Notion", value: 189, color: "#2563eb" },
  { name: "Slack", value: 2081, color: "#0f8b5f" },
  { name: "Gmail", value: 67, color: "#c77700" },
  { name: "URLs", value: 34, color: "#0e8fa3" },
];

const unanswered = [
  { q: "What is the SLA for production incidents?", asks: 14, team: "Engineering" },
  { q: "How to request cloud budget increase?", asks: 9, team: "Finance" },
  { q: "What's the process for vendor evaluation?", asks: 7, team: "Procurement" },
  { q: "Where is the data retention policy?", asks: 6, team: "Legal" },
  { q: "How to set up VPN for remote offices?", asks: 5, team: "IT" },
];

const chartTooltip = {
  contentStyle: {
    background: "rgba(255, 255, 255, 0.96)",
    border: "1px solid rgba(20,37,48,0.12)",
    borderRadius: "8px",
    fontSize: "12px",
    color: "#17212b",
    boxShadow: "0 18px 42px rgba(23,33,43,0.14)",
    backdropFilter: "blur(16px)",
  },
};

function useContainerWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(400);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (w > 0) setWidth(Math.floor(w));
      }
    });
    obs.observe(el);
    const w = el.getBoundingClientRect().width;
    if (w > 0) setWidth(Math.floor(w));

    return () => obs.disconnect();
  }, []);

  return [ref, width];
}

function SkeletonChart() {
  return (
    <div className="space-y-3 p-4">
      <div className="skeleton h-4 w-32" />
      <div className="skeleton h-[200px] w-full" />
    </div>
  );
}

export default function Analytics() {
  const [areaRef, areaW] = useContainerWidth();
  const [barRef, barW] = useContainerWidth();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 lg:space-y-8">
        <header className="anim-fade">
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="w-4 h-4 text-[var(--color-cyan)]" />
            <span className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-[0.15em]">Insights</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Knowledge <span className="grad-text">Analytics</span>
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1.5">Usage patterns, knowledge gaps, and system intelligence</p>
        </header>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
          <div className="card p-5 sm:p-6"><SkeletonChart /></div>
          <div className="card p-5 sm:p-6"><SkeletonChart /></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
          <div className="card p-5 sm:p-6"><SkeletonChart /></div>
          <div className="card p-5 sm:p-6"><SkeletonChart /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      <header className="anim-fade">
        <div className="flex items-center gap-2 mb-1">
          <BarChart3 className="w-4 h-4 text-[var(--color-cyan)]" />
          <span className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-[0.15em]">Insights</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Knowledge <span className="grad-text">Analytics</span>
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1.5">Usage patterns, knowledge gaps, and system intelligence</p>
      </header>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        {/* Query Volume */}
        <div className="card p-5 sm:p-6 anim-slide delay-1">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[var(--color-violet)]" />
            Query Volume
            <span className="badge badge-neutral ml-auto">7 days</span>
          </h2>
          <div ref={areaRef} className="w-full overflow-hidden">
            {queryTrend.length === 0 ? (
              <div className="flex items-center justify-center h-[220px] text-xs text-[var(--color-text-muted)]">No data available</div>
            ) : (
              <AreaChart width={areaW} height={220} data={queryTrend}>
                <defs>
                  <linearGradient id="qGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0f766e" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#0f766e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                <XAxis dataKey="day" stroke="#4b5563" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#4b5563" fontSize={11} tickLine={false} axisLine={false} width={30} />
                <Tooltip {...chartTooltip} cursor={{ stroke: "rgba(15,118,110,0.22)" }} />
                <Area type="monotone" dataKey="queries" stroke="#0f766e" fill="url(#qGrad)" strokeWidth={2.5} dot={{ r: 3, fill: "#0f766e", strokeWidth: 0 }} activeDot={{ r: 5, fill: "#0b6b86", strokeWidth: 0 }} />
              </AreaChart>
            )}
          </div>
        </div>

        {/* Source Distribution */}
        <div className="card p-5 sm:p-6 anim-slide delay-2">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
            <PieIcon className="w-4 h-4 text-[var(--color-violet)]" />
            Source Distribution
          </h2>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="shrink-0">
              <PieChart width={180} height={180}>
                <Pie data={srcDist} cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={3} dataKey="value" stroke="none">
                  {srcDist.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip {...chartTooltip} />
              </PieChart>
            </div>
            <div className="flex-1 space-y-2.5 w-full">
              {srcDist.map((s) => (
                <div key={s.name} className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: s.color }} />
                  <span className="text-xs text-[var(--color-text-secondary)] flex-1">{s.name}</span>
                  <span className="text-xs font-bold text-[var(--color-text-primary)] tabular-nums">{s.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        {/* Most Cited */}
        <div className="card p-5 sm:p-6 anim-slide delay-3">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[var(--color-violet)]" />
            Most Cited Documents
          </h2>
          <div ref={barRef} className="w-full overflow-hidden">
            {topDocs.length === 0 ? (
              <div className="flex items-center justify-center h-[200px] text-xs text-[var(--color-text-muted)]">No data available</div>
            ) : (
              <BarChart width={barW} height={200} data={topDocs} layout="vertical" margin={{ left: 0, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" horizontal={false} />
                <XAxis type="number" stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" stroke="#6b7280" fontSize={10} width={110} tickLine={false} axisLine={false} />
                <Tooltip {...chartTooltip} cursor={{ fill: "rgba(15,118,110,0.06)" }} />
                <Bar dataKey="citations" fill="#0f766e" radius={[0, 6, 6, 0]} barSize={14} />
              </BarChart>
            )}
          </div>
        </div>

        {/* Unanswered Questions */}
        <div className="card p-5 sm:p-6 anim-slide delay-4">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)] mb-4 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[var(--color-amber)]" />
            Top Unanswered Questions
          </h2>
          <div className="space-y-2">
            {unanswered.length === 0 ? (
              <div className="flex items-center justify-center h-[200px] text-xs text-[var(--color-text-muted)]">No unanswered questions</div>
            ) : unanswered.map((u, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl px-3 py-2.5 table-row">
                <span className="w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-extrabold bg-[var(--color-warning-bg)] text-[var(--color-amber)] shrink-0 tabular-nums">
                  {u.asks}
                </span>
                <p className="flex-1 text-xs text-[var(--color-text-primary)] truncate min-w-0">{u.q}</p>
                <span className="badge badge-neutral hidden sm:inline-flex">{u.team}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
