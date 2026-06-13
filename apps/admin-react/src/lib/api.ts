// ============================================
// API Client - knowledge-os-varun admin
// ============================================

const API_BASE = "/api";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) throw new Error(`API Error: ${res.status} ${res.statusText}`);
  return res.json();
}

export const api = {
  // Health
  health: () => apiFetch<{ status: string }>("/health"),

  // Documents
  getDocuments: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<any>(`/documents${qs}`);
  },
  getDocument: (id: string) => apiFetch<any>(`/documents/${id}`),
  deleteDocument: (id: string) => apiFetch<any>(`/documents/${id}`, { method: "DELETE" }),
  ingestUrl: (url: string) => apiFetch<any>("/documents/ingest-url", { method: "POST", body: JSON.stringify({ url }) }),
  uploadDocument: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE}/documents/upload`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) throw new Error(`Upload Failed: ${res.statusText}`);
    return res.json();
  },

  // Sources
  getSources: () => apiFetch<any>("/sources"),
  addSource: (data: any) => apiFetch<any>("/sources", { method: "POST", body: JSON.stringify(data) }),
  triggerSync: (id: string) => apiFetch<any>(`/sources/${id}/sync`, { method: "POST" }),
  getSyncJobs: (id: string) => apiFetch<any>(`/sources/${id}/jobs`),

  // Decisions
  getDecisions: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<any>(`/decisions${qs}`);
  },

  // Analytics
  getOverview: () => apiFetch<any>("/analytics/overview"),
  getTopDocs: () => apiFetch<any>("/analytics/top-docs"),
  getExperts: () => apiFetch<any>("/analytics/experts"),
  getHeatmap: () => apiFetch<any>("/analytics/heatmap"),

  // Questions
  getQuestions: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<any>(`/questions${qs}`);
  },

  // Contradictions
  getContradictions: () => apiFetch<any>("/contradictions"),

  // Audit
  getAuditLogs: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<any>(`/audit-logs${qs}`);
  },

  // Ask
  ask: (question: string) => apiFetch<any>("/ask", { method: "POST", body: JSON.stringify({ question }) }),

  // Feedback
  submitFeedback: (data: any) => apiFetch<any>("/feedback", { method: "POST", body: JSON.stringify(data) }),

  // Settings
  getSettings: (workspaceId: string) => apiFetch<any>(`/settings?workspace_id=${workspaceId}`),
  updateSettings: (data: any) => apiFetch<any>("/settings", { method: "PUT", body: JSON.stringify(data) }),
};
