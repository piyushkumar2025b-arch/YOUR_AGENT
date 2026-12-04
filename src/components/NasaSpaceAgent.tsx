import React, { useState, useEffect } from "react";
import {
  Rocket,
  Sparkles,
  RefreshCw,
  ExternalLink,
  Globe2,
  Calendar,
  Layers,
  Copy,
  Check,
  Eye,
  Aperture,
  Bot,
  Zap
} from "lucide-react";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface NasaSpaceAgentProps {
  apiKey?: string;
  selectedModel?: string;
  theme: "light" | "dark";
  onAddLog?: (type: string, msg: string) => void;
}

interface NasaApodData {
  title: string;
  explanation: string;
  url: string;
  hdurl?: string;
  date: string;
  media_type: string;
  copyright?: string;
}

export const NasaSpaceAgent: React.FC<NasaSpaceAgentProps> = ({
  apiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme,
  onAddLog
}) => {
  const [apodData, setApodData] = useState<NasaApodData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiCosmicAnalysis, setAiCosmicAnalysis] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  useEffect(() => {
    fetchNasaApod();
  }, []);

  const fetchNasaApod = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    if (onAddLog) onAddLog("agent", "Fetching live NASA Astronomy Picture of the Day & space telemetry...");

    try {
      const res = await fetch("/api/space/apod");
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Failed to load NASA APOD via backend (${res.status})`);
      }
      const data: NasaApodData = await res.json();
      if (!data?.title || !data?.url) {
        throw new Error("Incomplete NASA APOD telemetry received.");
      }
      setApodData(data);
      if (onAddLog) onAddLog("success", `NASA Space Telemetry loaded: ${data.title}`);
    } catch (e: any) {
      const msg = e?.message || "Unable to fetch live NASA APOD telemetry.";
      setErrorMsg(msg);
      setApodData(null);
      if (onAddLog) onAddLog("error", msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyzeCosmic = async () => {
    if (!apodData) return;

    setIsAnalyzing(true);
    setAiCosmicAnalysis("");
    if (onAddLog) onAddLog("agent", `AI Astrophysics Agent analyzing deep space image: ${apodData.title}...`);

    try {
      const res = await fetchWithAuth("/api/openrouter/chat", {
        method: "POST",
        body: JSON.stringify({
          model: selectedModel,
          messages: [
            {
              role: "system",
              content: "You are a NASA Senior Astrophysicist & Astronomical Science Communicator."
            },
            {
              role: "user",
              content: `Analyze this astronomical discovery:\nTitle: ${apodData.title}\nDescription: ${apodData.explanation}\n\nProvide a 3-bullet breakdown covering astrophysics significance, light spectrum notes, and cosmic scale context.`
            }
          ]
        })
      }, apiKey);

      if (!res.ok) {
        const { message: errMsg } = await extractApiErrorMessage(res, "AI Cosmic analysis failed");
        throw new Error(errMsg);
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content?.trim() || "";
      if (!text) throw new Error("Empty analysis returned");
      setAiCosmicAnalysis(text);
      if (onAddLog) onAddLog("success", "AI Cosmic Astrophysics analysis completed!");
    } catch (e: any) {
      if (onAddLog) onAddLog("error", e?.message || "Cosmic analysis failed");
      setAiCosmicAnalysis(`⚠️ Astrophysics Analysis Error: ${e?.message || "Failed to reach AI provider."}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const isDark = theme === "dark";

  return (
    <div className={`w-full min-h-full flex flex-col p-4 md:p-6 transition-colors duration-200 ${
      isDark ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-900"
    }`}>
      {/* Banner Header */}
      <div className={`p-5 rounded-2xl border mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
        isDark ? "bg-gradient-to-r from-zinc-900 via-purple-950/40 to-zinc-900 border-zinc-800" : "bg-white border-slate-200"
      }`}>
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white shadow-md shrink-0">
            <Rocket className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight">NASA Space & Deep Astrophysics Agent</h1>
              <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${
                isDark ? "bg-purple-500/15 text-purple-400 border-purple-500/30" : "bg-purple-50 text-purple-700 border-purple-200"
              }`}>
                Live NASA Open REST API
              </span>
            </div>
            <p className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Explore daily space telemetry, James Webb deep-field captures, and AI astrophysics breakdowns!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={fetchNasaApod}
            disabled={isLoading}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${
              isDark ? "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-slate-300" : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh Telemetry
          </button>

          <button
            onClick={handleAnalyzeCosmic}
            disabled={isAnalyzing || !apodData}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-purple-500/20 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Sparkles className={`w-4 h-4 ${isAnalyzing ? "animate-spin" : ""}`} />
            {isAnalyzing ? "Analyzing Deep Space..." : "AI Astrophysics Review"}
          </button>
        </div>
      </div>

      {errorMsg ? (
        <div className={`max-w-xl mx-auto w-full p-6 rounded-2xl border text-center space-y-3 ${
          isDark ? "bg-zinc-900 border-zinc-800 text-rose-300" : "bg-white border-rose-200 text-rose-700"
        }`}>
          <p className="text-xs font-semibold">{errorMsg}</p>
          <button
            onClick={fetchNasaApod}
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer"
          >
            Retry NASA Feed
          </button>
        </div>
      ) : apodData ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* High-res Image Canvas (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className={`p-4 rounded-2xl border flex flex-col items-center justify-center relative overflow-hidden shadow-md ${
              isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              {apodData.media_type === "image" ? (
                <img
                  src={apodData.hdurl || apodData.url}
                  alt={apodData.title}
                  className={`w-full max-h-[500px] object-cover rounded-xl shadow-lg border ${
                    isDark ? "border-zinc-800" : "border-slate-200"
                  }`}
                />
              ) : (
                <iframe
                  src={apodData.url}
                  title={apodData.title}
                  className="w-full h-80 rounded-xl"
                />
              )}

              <div className={`mt-3 flex items-center justify-between w-full text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                <span className="flex items-center gap-1 font-mono">
                  <Calendar className="w-3.5 h-3.5 text-purple-500" /> {apodData.date}
                </span>
                {apodData.copyright && (
                  <span className="font-mono text-[10px]">© {apodData.copyright}</span>
                )}
              </div>
            </div>
          </div>

          {/* NASA Explanation & AI Review (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className={`p-5 rounded-2xl border space-y-4 shadow-sm ${
              isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <h3 className={`text-sm font-bold leading-snug ${isDark ? "text-white" : "text-slate-900"}`}>
                {apodData.title}
              </h3>

              <div className="space-y-1.5">
                <span className={`text-[10px] font-bold uppercase block ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  NASA Official Brief
                </span>
                <p className={`text-xs leading-relaxed font-sans max-h-48 overflow-y-auto pr-1 ${
                  isDark ? "text-slate-300" : "text-slate-700"
                }`}>
                  {apodData.explanation}
                </p>
              </div>

              {/* AI Astrophysics Analysis */}
              {aiCosmicAnalysis && (
                <div className={`p-4 rounded-xl border space-y-2 ${
                  isDark ? "bg-purple-950/30 border-purple-500/30" : "bg-purple-50 border-purple-200"
                }`}>
                  <h4 className="text-xs font-bold uppercase text-purple-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> AI Astrophysics Review
                  </h4>
                  <div className={`text-xs leading-relaxed font-sans whitespace-pre-line ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                    {aiCosmicAnalysis}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="p-10 text-center text-xs text-slate-500">Loading NASA APOD telemetry...</div>
      )}
    </div>
  );
};
