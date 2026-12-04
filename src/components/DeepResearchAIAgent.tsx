import React, { useState, useRef, useEffect } from "react";
import {
  Compass,
  Search,
  Sparkles,
  Layers,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Bot,
  RefreshCw,
  Cpu,
  Bookmark,
  Share2,
  Copy,
  Check,
  Globe,
  Zap,
  Filter
} from "lucide-react";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface DeepResearchAIAgentProps {
  apiKey?: string;
  selectedModel?: string;
  theme: "light" | "dark";
  onAddLog?: (type: string, msg: string) => void;
}

// Abort controller ref — defined per component instance with unmount cleanup
export const DeepResearchAIAgent: React.FC<DeepResearchAIAgentProps> = ({
  apiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme,
  onAddLog
}) => {
  const [researchTopic, setResearchTopic] = useState<string>("");
  const [researchDepth, setResearchDepth] = useState<"quick" | "deep" | "exhaustive">("deep");
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [researchOutput, setResearchOutput] = useState<string | null>(null);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [keySources, setKeySources] = useState<{ title: string; url: string }[]>([]);
  const [copied, setCopied] = useState<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      try {
        abortControllerRef.current?.abort("Component unmounted");
      } catch {}
    };
  }, []);

  const runDeepResearch = async () => {
    if (!researchTopic.trim()) return;

    setIsSearching(true);
    setResearchOutput(null);
    setResearchError(null);
    setKeySources([]);
    if (onAddLog) onAddLog("agent", `Initiating Deep Research Agent scan for topic: "${researchTopic}" (Depth: ${researchDepth})`);

    try {
      const prompt = `Conduct a ${researchDepth} autonomous research investigation on the following query:
"${researchTopic}"

Provide a detailed, structured, executive research paper in Markdown format with:
1. **Executive Summary**
2. **Key Technological / Domain Breakthroughs**
3. **Comparative Analysis & Industry Benchmarks**
4. **Architectural & Practical Recommendations for Developers**
5. **Key Citations & References** (include real public documentation links in [Title](https://...) format where relevant)`;

      abortControllerRef.current = new AbortController();
      const res = await fetchWithAuth(
        "/api/openrouter/chat",
        {
          signal: abortControllerRef.current.signal,
          method: "POST",
          body: JSON.stringify({
            model: selectedModel,
            messages: [
              {
                role: "system",
                content: "You are a Deep Research Agent. Synthesize multi-source intelligence, technical documentation, and verifiable references into comprehensive research briefs without inventing statistics."
              },
              { role: "user", content: prompt }
            ],
            temperature: 0.6
          })
        },
        apiKey
      );

      if (!res.ok) {
        const { message } = await extractApiErrorMessage(res, `API call returned error status (${res.status})`);
        throw new Error(message);
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content?.trim() || "";
      if (!content) {
        throw new Error("AI model returned an empty research report.");
      }

      setResearchOutput(content);

      // Extract real markdown URL citations referenced inside the model response
      const extracted: { title: string; url: string }[] = [];
      const seenUrls = new Set<string>();
      const linkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
      let match: RegExpExecArray | null;
      while ((match = linkRegex.exec(content)) !== null) {
        const title = match[1].trim();
        const url = match[2].trim();
        if (title && url && !seenUrls.has(url)) {
          seenUrls.add(url);
          extracted.push({ title, url });
        }
      }
      setKeySources(extracted);

      if (onAddLog) onAddLog("success", `Completed Deep Research Agent report for "${researchTopic}"`);
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      const msg = err?.message || "Unable to complete deep research query.";
      setResearchError(msg);
      if (onAddLog) onAddLog("error", msg);
    } finally {
      setIsSearching(false);
    }
  };

  const handleStartDeepResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await runDeepResearch();
  };

  const handleCopyReport = () => {
    if (!researchOutput) return;
    navigator.clipboard.writeText(researchOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isDark = theme === "dark";

  return (
    <div className={`w-full min-h-full flex flex-col p-4 md:p-6 transition-colors duration-200 ${
      isDark ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-900"
    }`}>
      {/* Agent Banner */}
      <div className={`p-5 rounded-2xl border mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
        isDark ? "bg-gradient-to-r from-zinc-900 via-indigo-950/40 to-zinc-900 border-zinc-800" : "bg-white border-slate-200"
      }`}>
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md shrink-0">
            <Compass className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight">Deep Research & Intelligence Agent</h1>
              <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${
                isDark ? "bg-cyan-500/15 text-cyan-400 border-cyan-500/30" : "bg-cyan-50 text-cyan-700 border-cyan-200"
              }`}>
                Multi-Source Synthesis
              </span>
            </div>
            <p className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Autonomous research synthesis agent generating deep technical briefs, comparative analysis, and cited documentation!
            </p>
          </div>
        </div>
      </div>

      {/* Input Form */}
      <form onSubmit={handleStartDeepResearch} className="space-y-4 mb-6">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
            <input
              type="text"
              value={researchTopic}
              onChange={(e) => setResearchTopic(e.target.value)}
              placeholder="e.g. Next-gen WebAssembly runtimes vs Docker containers performance..."
              className={`w-full pl-10 pr-4 py-3 rounded-2xl text-xs font-medium border outline-none transition-all ${
                isDark
                  ? "bg-zinc-900 border-zinc-800 text-white focus:border-cyan-500"
                  : "bg-white border-slate-300 text-slate-900 focus:border-cyan-500"
              }`}
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className={`flex items-center p-1 rounded-2xl border ${
              isDark ? "bg-zinc-900 border-zinc-800" : "bg-slate-100 border-slate-200"
            }`}>
              <button
                type="button"
                onClick={() => setResearchDepth("quick")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  researchDepth === "quick"
                    ? "bg-cyan-600 text-white shadow"
                    : isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Quick
              </button>
              <button
                type="button"
                onClick={() => setResearchDepth("deep")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  researchDepth === "deep"
                    ? "bg-cyan-600 text-white shadow"
                    : isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Deep
              </button>
              <button
                type="button"
                onClick={() => setResearchDepth("exhaustive")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  researchDepth === "exhaustive"
                    ? "bg-cyan-600 text-white shadow"
                    : isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Exhaustive
              </button>
            </div>

            <button
              type="submit"
              disabled={isSearching || !researchTopic.trim()}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-cyan-500/20 transition-all cursor-pointer disabled:opacity-50 shrink-0"
            >
              {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{isSearching ? "Agent Researching..." : "Run Agent Scan"}</span>
            </button>
          </div>
        </div>
      </form>

      {researchError && (
        <div className={`p-5 rounded-2xl border mb-6 flex items-center justify-between gap-4 flex-wrap ${
          isDark ? "bg-rose-950/30 border-rose-500/40 text-rose-200" : "bg-rose-50 border-rose-200 text-rose-800"
        }`}>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{researchError}</span>
          </div>
          <button
            type="button"
            onClick={runDeepResearch}
            disabled={isSearching}
            className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
          >
            Retry Research
          </button>
        </div>
      )}

      {/* Output View */}
      {researchOutput && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className={keySources.length > 0 ? "lg:col-span-8 flex flex-col gap-4" : "lg:col-span-12 flex flex-col gap-4"}>
            <div className={`p-6 rounded-2xl border shadow-sm ${
              isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <div className={`flex items-center justify-between pb-4 border-b mb-4 ${
                isDark ? "border-zinc-800" : "border-slate-200"
              }`}>
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-cyan-500" />
                  <h3 className="text-sm font-bold">Research Brief Output</h3>
                </div>

                <button
                  onClick={handleCopyReport}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${
                    isDark ? "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-white" : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800"
                  }`}
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied" : "Copy Brief"}
                </button>
              </div>

              <div className={`max-w-none text-xs whitespace-pre-line leading-relaxed font-mono ${
                isDark ? "text-slate-200" : "text-slate-800"
              }`}>
                {researchOutput}
              </div>
            </div>
          </div>

          {keySources.length > 0 && (
            <div className="lg:col-span-4 flex flex-col gap-4">
              <div className={`p-5 rounded-2xl border shadow-sm ${
                isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
              }`}>
                <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2 ${
                  isDark ? "text-slate-400" : "text-slate-600"
                }`}>
                  <Globe className="w-4 h-4 text-cyan-500" /> Referenced Links ({keySources.length})
                </h4>

                <div className="space-y-2.5">
                  {keySources.map((source, idx) => (
                    <a
                      key={idx}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`p-3 rounded-xl border hover:border-cyan-500/50 flex items-center justify-between gap-2 transition-all group ${
                        isDark ? "bg-zinc-950/60 border-zinc-800" : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="min-w-0">
                        <h5 className="text-xs font-bold group-hover:text-cyan-500 transition-colors truncate">{source.title}</h5>
                        <span className={`text-[10px] font-mono truncate block ${isDark ? "text-slate-400" : "text-slate-500"}`}>{source.url}</span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-cyan-500 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
