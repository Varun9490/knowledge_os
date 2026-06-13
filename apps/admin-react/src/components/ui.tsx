import { useEffect, useRef, useState } from "react";
import { AlertCircle, RefreshCw, Inbox } from "lucide-react";

/* ============================================
   Shared UI Primitives
   ============================================ */

export function SkeletonCard({ className = "" }: { className?: string }) {
  return (
    <div className={`glass p-5 ${className}`}>
      <div className="animate-pulse space-y-4">
        <div className="flex items-center gap-3">
          <div className="skeleton w-10 h-10 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-3.5 w-3/4 rounded" />
            <div className="skeleton h-2.5 w-1/2 rounded" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="skeleton h-14 rounded-lg" />
          <div className="skeleton h-14 rounded-lg" />
          <div className="skeleton h-14 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonRow({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3 animate-pulse">
          <div className="skeleton w-7 h-7 rounded-lg shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="skeleton h-3 w-2/3 rounded" />
            <div className="skeleton h-2.5 w-1/3 rounded" />
          </div>
          <div className="skeleton h-5 w-16 rounded-full shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonStat({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass p-4 animate-pulse">
          <div className="flex items-center justify-between mb-3">
            <div className="skeleton w-9 h-9 rounded-lg" />
            <div className="skeleton h-3 w-10 rounded" />
          </div>
          <div className="skeleton h-6 w-16 rounded mb-1" />
          <div className="skeleton h-2.5 w-20 rounded" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="glass overflow-x-auto animate-pulse">
      <table className="w-full min-w-[700px]">
        <thead>
          <tr>
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i} className="table-head">
                <div className="skeleton h-2.5 w-16 rounded" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>
              {Array.from({ length: cols }).map((_, c) => (
                <td key={c} className="table-cell">
                  <div className="skeleton h-3 rounded" style={{ width: `${40 + Math.random() * 50}%` }} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonChart() {
  return (
    <div className="glass p-5 sm:p-6 animate-pulse">
      <div className="skeleton h-4 w-32 rounded mb-4" />
      <div className="skeleton h-[220px] rounded-lg" />
    </div>
  );
}

export function ErrorState({ message, retry }: { message?: string; retry?: () => void }) {
  return (
    <div className="glass p-8 flex flex-col items-center justify-center text-center anim-fade">
      <div className="w-12 h-12 rounded-2xl bg-[var(--color-danger-bg)] flex items-center justify-center mb-4">
        <AlertCircle className="w-6 h-6 text-[var(--color-danger)]" />
      </div>
      <h3 className="text-sm font-bold text-[var(--color-text-primary)] mb-1">Something went wrong</h3>
      <p className="text-xs text-[var(--color-text-muted)] max-w-xs mb-4">{message || "Failed to load data. Please try again."}</p>
      {retry && (
        <button onClick={retry} className="btn btn-ghost text-xs">
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ message, icon: Icon }: { message?: string; icon?: React.ComponentType<{ className?: string }> }) {
  const I = Icon || Inbox;
  return (
    <div className="glass p-8 flex flex-col items-center justify-center text-center anim-fade">
      <div className="w-12 h-12 rounded-2xl bg-[rgba(255,255,255,0.03)] flex items-center justify-center mb-4">
        <I className="w-6 h-6 text-[var(--color-text-muted)]" />
      </div>
      <h3 className="text-sm font-bold text-[var(--color-text-primary)] mb-1">No data yet</h3>
      <p className="text-xs text-[var(--color-text-muted)] max-w-xs">{message || "Nothing to show here at the moment."}</p>
    </div>
  );
}

/** Animate children with staggered entrance */
export function AnimatedList({ children, className = "", stagger = 50 }: { children: React.ReactNode; className?: string; stagger?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); obs.disconnect(); }
    }, { threshold: 0.05 });
    obs.observe(el);
    // fallback
    const t = setTimeout(() => setVisible(true), 300);
    return () => { obs.disconnect(); clearTimeout(t); };
  }, []);

  const items = Array.isArray(children) ? children : [children];

  return (
    <div ref={ref} className={className}>
      {items.map((child, i) => (
        <div
          key={i}
          className="transition-all duration-500 ease-out"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? "translateY(0)" : "translateY(16px)",
            transitionDelay: visible ? `${i * stagger}ms` : "0ms",
          }}
        >
          {child}
        </div>
      ))}
    </div>
  );
}
