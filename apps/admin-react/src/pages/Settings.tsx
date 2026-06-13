import { Sliders, Database, Clock, Shield, Key, Save, Cog } from "lucide-react";
import { useState } from "react";

interface ToggleItem {
  label: string;
  key: string;
  defaultOn: boolean;
}

const toggles: ToggleItem[] = [
  { label: "Enable PII/Secret Detection", key: "piiDetection", defaultOn: true },
  { label: "Auto-answer on Monitored Channels", key: "autoAnswer", defaultOn: false },
  { label: "Require Citation for All Answers", key: "requireCitation", defaultOn: true },
  { label: "Refuse on Low Confidence", key: "refuseLowConfidence", defaultOn: true },
  { label: "Prompt Injection Defense", key: "promptInjectionDefense", defaultOn: true },
];

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle flex items-center justify-between w-full group cursor-pointer">
      <span className="text-xs text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] transition-colors">{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={label}
      />
      <div className="toggle-track shrink-0">
        <div className="toggle-thumb" />
      </div>
    </label>
  );
}

export default function SettingsPage() {
  const [retrievalConfig, setRetrievalConfig] = useState({
    topK: 20,
    rerankTopK: 5,
    citationThreshold: 0.7,
    defaultTrust: 3,
  });

  const [cacheConfig, setCacheConfig] = useState({
    exactTtl: 3600,
    semanticTtl: 7200,
    freshnessDecay: 90,
  });

  const [toggleStates, setToggleStates] = useState<Record<string, boolean>>(
    Object.fromEntries(toggles.map((t) => [t.key, t.defaultOn]))
  );

  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 lg:space-y-8">
      <header className="anim-fade">
        <div className="flex items-center gap-2 mb-1">
          <Cog className="w-4 h-4 text-[var(--color-violet)]" />
          <span className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-[0.15em]">Configuration</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          Workspace <span className="grad-text">Settings</span>
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1.5">Configure knowledge system behavior, access, and integrations</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        {/* Retrieval Settings */}
        <div className="card p-5 sm:p-6 anim-slide delay-1">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)] mb-5 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[var(--color-violet)]" /> Retrieval Pipeline
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-[11px] text-[var(--color-text-muted)] font-medium uppercase tracking-wider mb-1.5 block">Top-K Results</label>
              <input type="number" value={retrievalConfig.topK} onChange={(e) => setRetrievalConfig((p) => ({ ...p, topK: +e.target.value }))} className="input" />
            </div>
            <div>
              <label className="text-[11px] text-[var(--color-text-muted)] font-medium uppercase tracking-wider mb-1.5 block">Rerank Top-K</label>
              <input type="number" value={retrievalConfig.rerankTopK} onChange={(e) => setRetrievalConfig((p) => ({ ...p, rerankTopK: +e.target.value }))} className="input" />
            </div>
            <div>
              <label className="text-[11px] text-[var(--color-text-muted)] font-medium uppercase tracking-wider mb-1.5 block">Citation Coverage Threshold</label>
              <input type="number" value={retrievalConfig.citationThreshold} onChange={(e) => setRetrievalConfig((p) => ({ ...p, citationThreshold: +e.target.value }))} step={0.1} className="input" />
            </div>
            <div>
              <label className="text-[11px] text-[var(--color-text-muted)] font-medium uppercase tracking-wider mb-1.5 block">Default Trust Level</label>
              <select value={retrievalConfig.defaultTrust} onChange={(e) => setRetrievalConfig((p) => ({ ...p, defaultTrust: +e.target.value }))} className="input">
                <option value={5}>5 - Official Policy</option>
                <option value={4}>4 - Approved Team Doc</option>
                <option value={3}>3 - Meeting Notes</option>
                <option value={2}>2 - Slack Messages</option>
                <option value={1}>1 - Personal Notes</option>
              </select>
            </div>
          </div>
        </div>

        {/* Hybrid Search Weights */}
        <div className="card p-5 sm:p-6 anim-slide delay-2">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)] mb-5 flex items-center gap-2">
            <Database className="w-4 h-4 text-[var(--color-violet)]" /> Hybrid Search Weights
          </h2>
          <div className="space-y-5">
            {[
              { label: "Semantic Similarity", value: 50, color: "var(--color-violet)" },
              { label: "Keyword Relevance", value: 30, color: "var(--color-blue)" },
              { label: "Freshness Weight", value: 10, color: "var(--color-emerald)" },
              { label: "Trust Weight", value: 10, color: "var(--color-amber)" },
            ].map((w) => (
              <div key={w.label}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[var(--color-text-secondary)]">{w.label}</span>
                  <span className="text-xs font-extrabold tabular-nums" style={{ color: w.color }}>{w.value}%</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${w.value}%`, background: w.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cache Config */}
        <div className="card p-5 sm:p-6 anim-slide delay-3">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)] mb-5 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[var(--color-violet)]" /> Cache Configuration
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-[11px] text-[var(--color-text-muted)] font-medium uppercase tracking-wider mb-1.5 block">Exact Cache TTL (sec)</label>
              <input type="number" value={cacheConfig.exactTtl} onChange={(e) => setCacheConfig((p) => ({ ...p, exactTtl: +e.target.value }))} className="input" />
            </div>
            <div>
              <label className="text-[11px] text-[var(--color-text-muted)] font-medium uppercase tracking-wider mb-1.5 block">Semantic Cache TTL (sec)</label>
              <input type="number" value={cacheConfig.semanticTtl} onChange={(e) => setCacheConfig((p) => ({ ...p, semanticTtl: +e.target.value }))} className="input" />
            </div>
            <div>
              <label className="text-[11px] text-[var(--color-text-muted)] font-medium uppercase tracking-wider mb-1.5 block">Freshness Decay (days)</label>
              <input type="number" value={cacheConfig.freshnessDecay} onChange={(e) => setCacheConfig((p) => ({ ...p, freshnessDecay: +e.target.value }))} className="input" />
            </div>
          </div>
        </div>

        {/* Security */}
        <div className="card p-5 sm:p-6 anim-slide delay-4">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)] mb-5 flex items-center gap-2">
            <Shield className="w-4 h-4 text-[var(--color-violet)]" /> Security & Guardrails
          </h2>
          <div className="space-y-4">
            {toggles.map((t) => (
              <Toggle
                key={t.key}
                label={t.label}
                checked={toggleStates[t.key] ?? t.defaultOn}
                onChange={(v) => setToggleStates((p) => ({ ...p, [t.key]: v }))}
              />
            ))}
          </div>
        </div>
      </div>

      {/* API Connections */}
      <div className="card p-5 sm:p-6 anim-slide delay-5">
        <h2 className="text-sm font-bold text-[var(--color-text-primary)] mb-5 flex items-center gap-2">
          <Key className="w-4 h-4 text-[var(--color-violet)]" /> API Connections
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { name: "Gemini API", desc: "AI generation & embeddings" },
            { name: "Slack Bot Token", desc: "Slack integration" },
            { name: "Upstash Redis", desc: "Cache & queue" },
          ].map((api) => (
            <div key={api.name} className="rounded-xl bg-[var(--color-bg-surface)] p-4 border border-[var(--color-border)]">
              <h3 className="text-sm font-bold text-[var(--color-text-primary)] mb-0.5">{api.name}</h3>
              <p className="text-[11px] text-[var(--color-text-muted)] mb-3">{api.desc}</p>
              <button className="btn btn-ghost text-xs w-full py-2">Configure</button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        {saved && <span className="flex items-center gap-1.5 text-xs text-[var(--color-emerald)] font-semibold anim-fade"><Save className="w-3 h-3" /> Settings saved!</span>}
        <button type="submit" className="btn btn-primary"><Save className="w-4 h-4" /> Save Settings</button>
      </div>
    </form>
  );
}
