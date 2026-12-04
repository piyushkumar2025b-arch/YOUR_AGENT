import React, { useState, useEffect } from "react";
import { Sparkles, ShieldCheck, Zap, RefreshCw, CheckCircle2, ArrowRight } from "lucide-react";

interface TokenSavingsData {
  status: string;
  totalSystemTokensSaved: number;
  totalSystemAiRequests: number;
  totalSystemCacheHits: number;
  cachedResponsesCount: number;
  efficiencyScore: string;
  activeOptimizations: string[];
}

const EMPTY_SAVINGS: TokenSavingsData = {
  status: "loading",
  totalSystemTokensSaved: 0,
  totalSystemAiRequests: 0,
  totalSystemCacheHits: 0,
  cachedResponsesCount: 0,
  efficiencyScore: "--",
  activeOptimizations: []
};

export const HumanizedTokenEfficiencyMeter: React.FC = () => {
  const [data, setData] = useState<TokenSavingsData>(EMPTY_SAVINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [testPrompt, setTestPrompt] = useState(
    "Please explain how this React component works\n\n\n\nconst [state, setState] = useState(0);\n    return <div>{state}</div>;"
  );
  const [testResult, setTestResult] = useState<{
    originalChars: number;
    compressedChars: number;
    estimatedTokensSaved: number;
    percentage: number;
  } | null>(null);

  const fetchSavings = async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const res = await fetch("/api/system/token-savings");
      if (!res.ok) {
        throw new Error(`Telemetry unavailable (${res.status})`);
      }
      const json = await res.json();
      setData({
        status: json.status || "ok",
        totalSystemTokensSaved: Number(json.totalSystemTokensSaved || 0),
        totalSystemAiRequests: Number(json.totalSystemAiRequests || 0),
        totalSystemCacheHits: Number(json.totalSystemCacheHits || 0),
        cachedResponsesCount: Number(json.cachedResponsesCount || 0),
        efficiencyScore: String(json.efficiencyScore ?? "--"),
        activeOptimizations: Array.isArray(json.activeOptimizations) ? json.activeOptimizations : []
      });
    } catch (err: any) {
      setFetchError(err?.message || "Unable to load live telemetry");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSavings();
  }, []);

  const handleTestCompression = () => {
    const raw = testPrompt;
    const compressed = raw
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]{4,}/g, "  ")
      .trim();

    const originalChars = raw.length;
    const compressedChars = compressed.length;
    const charsSaved = Math.max(0, originalChars - compressedChars);
    const estimatedTokensSaved = Math.round(charsSaved / 4);
    const percentage = originalChars > 0 ? Math.round((charsSaved / originalChars) * 100) : 0;

    setTestResult({
      originalChars,
      compressedChars,
      estimatedTokensSaved,
      percentage
    });
  };

  return (
    <div className="rounded-2xl p-5 sm:p-8 bg-zinc-900/70 border border-zinc-800/90 space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-semibold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Zero Token Waste Engine</span>
          </div>
          <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight">Live System Token Efficiency</h3>
          <p className="text-xs md:text-sm text-zinc-400">
            Real-time metrics measuring tokens saved via prompt distillation, cache hits, and adaptive payload sizing.
          </p>
          {fetchError && (
            <p className="text-xs text-rose-400 font-mono pt-1">{fetchError}</p>
          )}
        </div>

        <button
          type="button"
          onClick={fetchSavings}
          disabled={isLoading}
          className="px-3.5 py-2 min-h-[40px] rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700/80 text-zinc-200 text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-cyan-400" : ""}`} />
          <span>{isLoading ? "Refreshing..." : "Refresh Metrics"}</span>
        </button>
      </div>

      {/* METRICS ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1">
          <div className="text-xs font-medium text-zinc-400">Total Tokens Saved</div>
          <div className="text-2xl font-bold text-emerald-400 font-mono tabular-figures">
            {data.totalSystemTokensSaved.toLocaleString()}
          </div>
          <div className="text-[11px] text-zinc-500">Across active session turns</div>
        </div>

        <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1">
          <div className="text-xs font-medium text-zinc-400">Zero-Token Cache Hits</div>
          <div className="text-2xl font-bold text-cyan-400 font-mono tabular-figures">
            {data.totalSystemCacheHits}
          </div>
          <div className="text-[11px] text-zinc-500">Instant cache returns</div>
        </div>

        <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1">
          <div className="text-xs font-medium text-zinc-400">Active Cache Entries</div>
          <div className="text-2xl font-bold text-indigo-400 font-mono tabular-figures">
            {data.cachedResponsesCount}
          </div>
          <div className="text-[11px] text-zinc-500">10-minute expiring TTL</div>
        </div>

        <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1">
          <div className="text-xs font-medium text-zinc-400">Efficiency Score</div>
          <div className="text-2xl font-bold text-amber-400 font-mono tabular-figures">
            {data.efficiencyScore}
          </div>
          <div className="text-[11px] text-zinc-500">Minimum waste threshold</div>
        </div>
      </div>

      {/* ACTIVE ZERO WASTE RULES */}
      <div className="rounded-xl bg-zinc-950/50 p-4 border border-zinc-800/70 space-y-2.5">
        <div className="text-xs font-semibold text-zinc-200 flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span>Active Token Conservation Protections</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-zinc-400">
          {data.activeOptimizations.length > 0 ? (
            data.activeOptimizations.map((rule, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{rule}</span>
              </div>
            ))
          ) : (
            <div className="text-zinc-500 col-span-full">
              {isLoading ? "Loading active token conservation rules..." : "Telemetry rules unavailable."}
            </div>
          )}
        </div>
      </div>

      {/* INTERACTIVE PROMPT SANITIZER TESTER */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold text-zinc-200 flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Test Prompt Compression Live</span>
          </label>
          <span className="text-[11px] text-zinc-500">Paste messy whitespace or code to inspect compression</span>
        </div>

        <textarea
          value={testPrompt}
          onChange={(e) => setTestPrompt(e.target.value)}
          rows={3}
          aria-label="Prompt compression input"
          className="w-full rounded-xl p-3 text-xs font-mono bg-zinc-950 border border-zinc-800 text-zinc-200 focus:outline-none focus:border-emerald-500"
          placeholder="Paste raw text or code with excessive whitespace..."
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleTestCompression}
            className="px-4 py-2 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <span>Test Compression</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {testResult && (
            <div className="flex items-center gap-3 text-xs font-mono tabular-figures bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 px-3 py-1.5 rounded-lg">
              <span>Saved ~{testResult.estimatedTokensSaved} tokens</span>
              <span>&bull;</span>
              <span>{testResult.percentage}% reduction</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
