import React, { useState, useEffect } from "react";
import { RefreshCw, Check, ArrowRight } from "lucide-react";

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

export const HumanizedTokenEfficiencyMeter: React.FC<{ theme?: "light" | "dark" }> = ({ theme = "dark" }) => {
  const isLight = theme === "light";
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
        throw new Error(`Metrics unavailable (${res.status})`);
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
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-xl">
          <div className="text-xs font-mono text-zinc-500">03 / Token cache</div>
          <h2 className={`text-2xl sm:text-3xl font-bold tracking-tight ${isLight ? "text-zinc-900" : "text-white"}`}>
            Context caching &amp; prompt trimming
          </h2>
          <p className={`text-sm leading-relaxed ${isLight ? "text-zinc-600" : "text-zinc-400"}`}>
            Live session metrics from <code className={`font-mono text-xs ${isLight ? "text-zinc-800" : "text-zinc-300"}`}>/api/system/token-savings</code>. Repeated queries return from memory without re-sending your workspace.
          </p>
          {fetchError && (
            <p className={`text-xs font-mono pt-1 ${isLight ? "text-rose-600" : "text-rose-400"}`}>{fetchError}</p>
          )}
        </div>

        <button
          type="button"
          onClick={fetchSavings}
          disabled={isLoading}
          className={`self-start sm:self-auto px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer shrink-0 ${
            isLight
              ? "text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 border-zinc-200 bg-white"
              : "text-zinc-300 hover:text-white hover:bg-zinc-900 border-zinc-800"
          }`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>{isLoading ? "Refreshing" : "Refresh"}</span>
        </button>
      </div>

      {/* Single unboxed horizontal hairline metric strip */}
      <div
        className={`border-y grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x ${
          isLight ? "border-zinc-200 divide-zinc-200" : "border-zinc-800 divide-zinc-800"
        }`}
      >
        <div className="py-5 pr-4 lg:pr-6 space-y-1">
          <div className="text-xs text-zinc-500">Tokens saved</div>
          <div className={`text-2xl font-bold font-mono tabular-figures ${isLight ? "text-zinc-900" : "text-white"}`}>
            {data.totalSystemTokensSaved.toLocaleString()}
          </div>
        </div>

        <div className="py-5 px-4 lg:px-6 space-y-1">
          <div className="text-xs text-zinc-500">Cache hits</div>
          <div className={`text-2xl font-bold font-mono tabular-figures ${isLight ? "text-zinc-900" : "text-white"}`}>
            {data.totalSystemCacheHits}
          </div>
        </div>

        <div className="py-5 pr-4 lg:px-6 space-y-1">
          <div className="text-xs text-zinc-500">Cached entries</div>
          <div className={`text-2xl font-bold font-mono tabular-figures ${isLight ? "text-zinc-900" : "text-white"}`}>
            {data.cachedResponsesCount}
          </div>
        </div>

        <div className="py-5 pl-4 lg:pl-6 space-y-1">
          <div className="text-xs text-zinc-500">Efficiency score</div>
          <div className={`text-2xl font-bold font-mono tabular-figures ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>
            {data.efficiencyScore}
          </div>
        </div>
      </div>

      {/* Plain two-column list + prompt compressor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-3">
          <h3 className={`text-sm font-semibold ${isLight ? "text-zinc-900" : "text-white"}`}>Active safeguards</h3>
          {data.activeOptimizations.length > 0 ? (
            <ul className={`space-y-2.5 text-xs ${isLight ? "text-zinc-600" : "text-zinc-400"}`}>
              {data.activeOptimizations.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                  <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${isLight ? "text-emerald-600" : "text-emerald-400"}`} />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-zinc-500">
              {isLoading ? "Loading active conservation rules..." : "Telemetry rules unavailable."}
            </p>
          )}
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="prompt-compression-input" className={`text-sm font-semibold ${isLight ? "text-zinc-900" : "text-white"}`}>
              Test prompt compression
            </label>
            {testResult && (
              <span className={`text-xs font-mono tabular-figures ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>
                Saved ~{testResult.estimatedTokensSaved} tokens ({testResult.percentage}% smaller)
              </span>
            )}
          </div>

          <textarea
            id="prompt-compression-input"
            value={testPrompt}
            onChange={(e) => setTestPrompt(e.target.value)}
            rows={3}
            className={`w-full rounded-lg p-3.5 text-xs font-mono border focus:outline-none ${
              isLight
                ? "bg-white border-zinc-200 text-zinc-800 focus:border-blue-500"
                : "bg-[#101115] border-zinc-800 text-zinc-200 focus:border-blue-500"
            }`}
            placeholder="Paste raw text or code with extra blank lines..."
          />

          <button
            type="button"
            onClick={handleTestCompression}
            className={`px-4 py-2 rounded-lg border font-medium text-xs transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              isLight
                ? "bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-800"
                : "bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-zinc-200 hover:text-white"
            }`}
          >
            <span>Test compression</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
