import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FileText, Search, Filter, Eye, Trash2, ExternalLink, UploadCloud, RefreshCw } from "lucide-react";
import { api } from "../lib/api";
import { SkeletonTable, SkeletonCard, ErrorState } from "../components/ui";
import { timeAgo } from "../lib/utils";

function fColor(v: number) {
  return v >= 0.8 ? "var(--color-success)" : v >= 0.5 ? "var(--color-warning)" : "var(--color-danger)";
}
function sBadge(s: string) {
  return s === "indexed" ? "badge-success" : s === "processing" ? "badge-warning" : "badge-danger";
}

export default function Documents() {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["documents", q],
    queryFn: () => api.getDocuments(q ? { search: q, page: "1", per_page: "50" } : { page: "1", per_page: "50" }),
  });

  const uploadMut = useMutation({
    mutationFn: api.uploadDocument,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (err: any) => {
      alert(err.message);
    }
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadMut.mutate(e.target.files[0]);
      e.target.value = ''; // Reset input
    }
  };

  const docs = data?.data ?? [];

  if (error) return <ErrorState message={(error as Error).message} retry={refetch} />;

  return (
    <div className="space-y-6">
      <header className="anim-fade">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Document <span className="grad-text">Explorer</span>
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">Browse, search, and manage ingested knowledge documents</p>
      </header>

      <div className="flex flex-col sm:flex-row gap-3 anim-slide delay-1">
        <div className="flex-1 flex items-center gap-2 input">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
          <input
            type="text" placeholder="Search documents by title..." value={q}
            onChange={(e) => setQ(e.target.value)}
            className="bg-transparent flex-1 text-sm text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] outline-none min-w-0"
          />
        </div>
        <input 
          type="file" 
          className="hidden" 
          ref={fileInputRef} 
          accept="application/pdf,text/plain" 
          onChange={handleFileChange} 
        />
        <button 
          className="btn btn-primary" 
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadMut.isPending}
        >
          {uploadMut.isPending ? <RefreshCw className="w-4 h-4 anim-spin" /> : <UploadCloud className="w-4 h-4" />}
          {uploadMut.isPending ? "Uploading..." : "Upload Document"}
        </button>
        <button className="btn btn-ghost"><Filter className="w-4 h-4" /> Filters</button>
      </div>

      {/* Mobile card view */}
      <div className="block lg:hidden space-y-3 anim-slide delay-2">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
        ) : docs.length === 0 ? (
          <div className="glass p-8 text-center text-sm text-[var(--color-text-muted)]">No documents found</div>
        ) : (
          docs.map((d: any) => (
            <div key={d.id} className="glass p-4 card-lift">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
                  <span className="text-sm font-semibold text-[var(--color-text-primary)] truncate">{d.title}</span>
                </div>
                <span className={`badge ${sBadge(d.status)}`}>{d.status}</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div><p className="text-xs font-bold">{d.trust_level}/5</p><p className="stat-label">Trust</p></div>
                <div>
                  <p className="text-xs font-bold" style={{ color: fColor(d.freshness_score) }}>{(d.freshness_score * 100).toFixed(0)}%</p>
                  <p className="stat-label">Fresh</p>
                </div>
                <div><p className="text-xs font-bold">{(d.word_count ?? 0).toLocaleString()}</p><p className="stat-label">Words</p></div>
                <div><p className="text-xs text-[var(--color-text-muted)]">{timeAgo(d.updated_at)}</p><p className="stat-label">Updated</p></div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop table */}
      <div className="glass overflow-x-auto hidden lg:block anim-slide delay-2">
        {isLoading ? (
          <SkeletonTable rows={5} cols={8} />
        ) : docs.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--color-text-muted)]">No documents found</div>
        ) : (
          <table className="w-full min-w-[700px]">
            <thead>
              <tr>
                <th className="table-head">Document</th>
                <th className="table-head">Source</th>
                <th className="table-head text-center">Status</th>
                <th className="table-head text-center">Trust</th>
                <th className="table-head text-center">Freshness</th>
                <th className="table-head text-right">Words</th>
                <th className="table-head text-right">Updated</th>
                <th className="table-head text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d: any) => (
                <tr key={d.id} className="table-row">
                  <td className="table-cell">
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
                      <span className="font-medium truncate max-w-[200px]">{d.title}</span>
                    </div>
                  </td>
                  <td className="table-cell text-[var(--color-text-secondary)]">{d.source_name || d.source_type}</td>
                  <td className="table-cell text-center"><span className={`badge ${sBadge(d.status)}`}>{d.status}</span></td>
                  <td className="table-cell text-center font-bold">{d.trust_level}/5</td>
                  <td className="table-cell text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="progress-track w-14">
                        <div className="progress-fill" style={{ width: `${d.freshness_score * 100}%`, background: fColor(d.freshness_score) }} />
                      </div>
                      <span className="text-[11px] font-bold tabular-nums" style={{ color: fColor(d.freshness_score) }}>{(d.freshness_score * 100).toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="table-cell text-right text-[var(--color-text-secondary)] tabular-nums">{(d.word_count ?? 0).toLocaleString()}</td>
                  <td className="table-cell text-right text-[var(--color-text-muted)] text-xs">{timeAgo(d.updated_at)}</td>
                  <td className="table-cell">
                    <div className="flex items-center justify-center gap-0.5">
                      <button className="p-1.5 rounded-lg hover:bg-[rgba(255,255,255,0.05)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"><Eye className="w-3.5 h-3.5" /></button>
                      <button className="p-1.5 rounded-lg hover:bg-[rgba(255,255,255,0.05)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"><ExternalLink className="w-3.5 h-3.5" /></button>
                      <button className="p-1.5 rounded-lg hover:bg-[var(--color-danger-bg)] text-[var(--color-text-muted)] hover:text-[var(--color-danger)] transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
