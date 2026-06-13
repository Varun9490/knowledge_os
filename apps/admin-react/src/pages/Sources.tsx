import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Database, Plus, RefreshCw, CheckCircle, XCircle, Cloud,
  Mail, MessageSquare, FileText, Globe, ExternalLink, X
} from "lucide-react";
import { api } from "../lib/api";
import { SkeletonCard, ErrorState, AnimatedList } from "../components/ui";
import { timeAgo } from "../lib/utils";

const typeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  google_drive: Cloud,
  notion: FileText,
  slack_channel: MessageSquare,
  gmail: Mail,
  url: Globe,
};

const trustMap: Record<number, { label: string; cls: string }> = {
  5: { label: "Official", cls: "badge-success" },
  4: { label: "Approved", cls: "badge-info" },
  3: { label: "Standard", cls: "badge-warning" },
  2: { label: "Informal", cls: "badge-accent" },
  1: { label: "Personal", cls: "badge-neutral" },
};

const statusMap: Record<string, { cls: string; icon: typeof CheckCircle; text: string }> = {
  true: { cls: "badge-success", icon: CheckCircle, text: "active" },
  false: { cls: "badge-danger", icon: XCircle, text: "inactive" },
};

export default function Sources() {
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ name: "", type: "google_drive", trust_level: 3 });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["sources"],
    queryFn: api.getSources,
  });

  const syncMut = useMutation({
    mutationFn: api.triggerSync,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sources"] }),
  });

  const addMut = useMutation({
    mutationFn: api.addSource,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sources"] });
      setShowAdd(false);
      setAddForm({ name: "", type: "google_drive", trust_level: 3 });
    },
  });

  const sources = data?.data ?? [];

  if (error) return <ErrorState message={(error as Error).message} retry={refetch} />;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 anim-fade">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Source <span className="grad-text">Connectors</span>
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1">Manage data source connections and sync schedules</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}>
          <Plus className="w-4 h-4" /> {showAdd ? "Cancel" : "Add Source"}
        </button>
      </header>

      {showAdd && (
        <div className="glass p-5 anim-scale">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold">New Source</h3>
            <button onClick={() => setShowAdd(false)} className="p-1 rounded-lg hover:bg-[rgba(255,255,255,0.05)] text-[var(--color-text-muted)]">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              className="input"
              placeholder="Source name"
              value={addForm.name}
              onChange={(e) => setAddForm((p) => ({ ...p, name: e.target.value }))}
            />
            <select
              className="input"
              value={addForm.type}
              onChange={(e) => setAddForm((p) => ({ ...p, type: e.target.value }))}
            >
              <option value="google_drive">Google Drive</option>
              <option value="notion">Notion</option>
              <option value="slack_channel">Slack Channel</option>
              <option value="gmail">Gmail</option>
              <option value="url">URL</option>
            </select>
            <select
              className="input"
              value={addForm.trust_level}
              onChange={(e) => setAddForm((p) => ({ ...p, trust_level: Number(e.target.value) }))}
            >
              <option value={5}>5 - Official</option>
              <option value={4}>4 - Approved</option>
              <option value={3}>3 - Standard</option>
              <option value={2}>2 - Informal</option>
              <option value={1}>1 - Personal</option>
            </select>
          </div>
          <button
            className="btn btn-primary mt-3 w-full sm:w-auto"
            disabled={!addForm.name || addMut.isPending}
            onClick={() => addMut.mutate({ workspace_id: "00000000-0000-0000-0000-000000000000", ...addForm })}
          >
            {addMut.isPending ? <RefreshCw className="w-4 h-4 anim-spin" /> : <Plus className="w-4 h-4" />}
            {addMut.isPending ? "Adding..." : "Add Source"}
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : sources.length === 0 ? (
        <div className="glass p-8 text-center text-sm text-[var(--color-text-muted)]">No sources connected yet</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {sources.map((s: any, i: number) => {
            const st = statusMap[String(s.is_active)] ?? statusMap.false;
            const tr = trustMap[s.trust_level] ?? trustMap[3];
            const Icon = typeIcons[s.type] ?? Database;
            const syncing = (s.active_jobs ?? 0) > 0;
            return (
              <div key={s.id} className={`glass p-5 anim-slide delay-${Math.min(i + 1, 6)} card-lift`}>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--color-accent-dim)] shrink-0">
                      <Icon className="w-5 h-5 text-[var(--color-accent)]" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[var(--color-text-primary)] truncate">{s.name}</h3>
                      <p className="text-[11px] text-[var(--color-text-muted)]">{s.type.replace(/_/g, " ")}</p>
                    </div>
                  </div>
                  <span className={`badge ${st.cls} shrink-0`}>
                    <st.icon className={`w-3 h-3 ${syncing ? "anim-spin" : ""}`} />
                    {syncing ? "syncing" : st.text}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-4">
                  <div className="rounded-lg bg-[var(--color-bg-surface)] p-2.5 text-center">
                    <p className="text-base font-bold text-[var(--color-text-primary)]">{formatNumber(s.document_count)}</p>
                    <p className="stat-label !mt-1">Docs</p>
                  </div>
                  <div className="rounded-lg bg-[var(--color-bg-surface)] p-2.5 text-center">
                    <span className={`badge ${tr.cls} text-[10px]`}>{tr.label}</span>
                    <p className="stat-label !mt-1">Trust</p>
                  </div>
                  <div className="rounded-lg bg-[var(--color-bg-surface)] p-2.5 text-center">
                    <p className="text-[11px] font-medium text-[var(--color-text-secondary)]">{timeAgo(s.last_synced_at)}</p>
                    <p className="stat-label !mt-1">Synced</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    className="btn btn-ghost flex-1 text-xs py-2"
                    onClick={() => syncMut.mutate(s.id)}
                    disabled={syncMut.isPending && syncMut.variables === s.id}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${syncMut.isPending && syncMut.variables === s.id ? "anim-spin" : ""}`} />
                    {syncMut.isPending && syncMut.variables === s.id ? "Syncing" : "Sync"}
                  </button>
                  <button className="btn btn-ghost flex-1 text-xs py-2" onClick={() => alert("Jobs view not yet implemented")}>
                    <ExternalLink className="w-3.5 h-3.5" /> Jobs
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function formatNumber(n?: number) {
  if (n == null) return "0";
  return n.toLocaleString("en-US");
}
