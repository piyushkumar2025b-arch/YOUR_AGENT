import React, { useState, useEffect } from "react";
import {
  Dog,
  Cat,
  Sparkles,
  RefreshCw,
  Heart,
  Bot,
  Zap,
  Info,
  Copy,
  Check
} from "lucide-react";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface AnimalFactsAgentProps {
  apiKey?: string;
  selectedModel?: string;
  theme: "light" | "dark";
  onAddLog?: (type: string, msg: string) => void;
}

export const AnimalFactsAgent: React.FC<AnimalFactsAgentProps> = ({
  apiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme,
  onAddLog
}) => {
  const [petType, setPetType] = useState<"dog" | "cat">("dog");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [petFact, setPetFact] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiPetBehavior, setAiPetBehavior] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  useEffect(() => {
    fetchPetMedia();
  }, [petType]);

  const fetchPetMedia = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setAiPetBehavior("");
    if (onAddLog) onAddLog("agent", `Fetching random ${petType} media & facts from free public APIs...`);

    try {
      const res = await fetch(`/api/animals/pet?type=${encodeURIComponent(petType)}`);
      if (!res.ok) {
        const { message } = await extractApiErrorMessage(res, `Failed to fetch ${petType} data (${res.status})`);
        throw new Error(message);
      }
      const data = await res.json();
      if (!data.imageUrl && !data.fact) {
        throw new Error(`Animal API returned no ${petType} media or trivia.`);
      }
      setImageUrl(data.imageUrl || "");
      setPetFact(data.fact || "");
      if (onAddLog) onAddLog("success", `Fetched new ${petType} media via backend!`);
    } catch (e: any) {
      const msg = e?.message || `Unable to reach ${petType} media APIs right now.`;
      setErrorMsg(msg);
      setImageUrl("");
      setPetFact("");
      if (onAddLog) onAddLog("error", msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAiPetAnalysis = async () => {
    setIsAnalyzing(true);
    setAiPetBehavior("");
    if (onAddLog) onAddLog("agent", `AI Veterinary & Pet Behaviorist synthesizing species profile...`);

    try {
      const res = await fetchWithAuth("/api/openrouter/chat", {
        method: "POST",
        body: JSON.stringify({
          model: selectedModel,
          messages: [
            {
              role: "system",
              content: "You are a Certified Veterinary Ethologist & Pet Behaviorist."
            },
            {
              role: "user",
              content: `Provide 3 fun science-backed facts and care guidelines for ${petType}s.`
            }
          ]
        })
      }, apiKey);

      if (!res.ok) {
        const { message: errMsg } = await extractApiErrorMessage(res, "Pet behavior analysis failed");
        throw new Error(errMsg);
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content?.trim() || "";
      if (!text) throw new Error("Empty ethology response returned");
      setAiPetBehavior(text);
      if (onAddLog) onAddLog("success", "AI Pet Ethology facts generated!");
    } catch (e: any) {
      if (onAddLog) onAddLog("error", e?.message || "Pet analysis failed");
      setAiPetBehavior(`⚠️ Analysis Error: ${e?.message || "Failed to reach AI provider."}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className={`w-full min-h-full flex flex-col p-4 md:p-6 transition-colors duration-200 ${
      theme === "dark" ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-900"
    }`}>
      {/* Banner Header */}
      <div className={`p-5 rounded-2xl border mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
        theme === "dark" ? "bg-gradient-to-r from-zinc-900 via-orange-950/40 to-zinc-900 border-zinc-800" : "bg-white border-slate-200"
      }`}>
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-md shrink-0">
            <Dog className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight">Dog & Cat Media Facts Agent</h1>
              <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${
                theme === "dark" ? "bg-orange-500/15 text-orange-400 border-orange-500/30" : "bg-orange-50 text-orange-700 border-orange-200"
              }`}>
                Live Dog CEO & CatNinja APIs
              </span>
            </div>
            <p className={`text-xs mt-0.5 ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
              Random high-resolution pet media, feline trivia, and AI veterinary ethology insights!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setPetType(petType === "dog" ? "cat" : "dog")}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${
              theme === "dark" ? "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-white" : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800"
            }`}
          >
            {petType === "dog" ? <Cat className="w-3.5 h-3.5 text-amber-500" /> : <Dog className="w-3.5 h-3.5 text-orange-500" />}
            Switch to {petType === "dog" ? "Cats" : "Dogs"}
          </button>

          <button
            onClick={fetchPetMedia}
            disabled={isLoading}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            New Pet
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className={`mb-6 p-4 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-3 ${
          theme === "dark" ? "bg-rose-950/30 border-rose-500/30 text-rose-300" : "bg-rose-50 border-rose-200 text-rose-800"
        }`}>
          <span>{errorMsg}</span>
          <button
            onClick={fetchPetMedia}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Media Canvas (6 cols) */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className={`p-4 rounded-2xl border flex flex-col items-center justify-center min-h-[360px] ${
            theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={petType}
                className={`w-full max-h-[420px] object-cover rounded-xl shadow-lg border ${
                  theme === "dark" ? "border-zinc-800" : "border-slate-200"
                }`}
              />
            ) : isLoading ? (
              <div className="p-10 text-slate-400 text-xs flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin text-orange-500" />
                <span>Loading live {petType} photo...</span>
              </div>
            ) : (
              <div className="p-10 text-slate-400 text-xs text-center space-y-2">
                <p>No {petType} photo loaded yet.</p>
                <button
                  onClick={fetchPetMedia}
                  className="px-3 py-1.5 rounded-xl bg-orange-500 text-white font-bold text-xs cursor-pointer"
                >
                  Load {petType === "dog" ? "Dog" : "Cat"} Photo
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Fact & AI Ethology (6 cols) */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className={`p-5 rounded-2xl border space-y-4 shadow-sm ${
            theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            {petFact && (
              <div className={`p-4 rounded-xl border space-y-1 ${
                theme === "dark" ? "bg-amber-950/30 border-amber-500/30" : "bg-amber-50 border-amber-200"
              }`}>
                <span className={`text-[10px] font-bold uppercase ${
                  theme === "dark" ? "text-amber-400" : "text-amber-800"
                }`}>
                  {petType === "dog" ? "Canine Fact Trivia" : "Feline Fact Trivia"}
                </span>
                <p className={`text-xs leading-relaxed font-sans ${
                  theme === "dark" ? "text-slate-200" : "text-slate-800"
                }`}>{petFact}</p>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 flex-wrap gap-2">
              <h3 className={`text-xs font-bold uppercase tracking-wider ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                Species Behavioral Ethology
              </h3>
              <button
                onClick={handleAiPetAnalysis}
                disabled={isAnalyzing}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-600 text-white font-bold text-xs flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
              >
                <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? "animate-spin" : ""}`} />
                {isAnalyzing ? "Analyzing..." : "AI Ethology Insights"}
              </button>
            </div>

            {aiPetBehavior && (
              <div className={`p-4 rounded-xl border space-y-2 ${
                theme === "dark" ? "bg-orange-950/30 border-orange-500/30" : "bg-orange-50 border-orange-200"
              }`}>
                <h4 className={`text-xs font-bold uppercase flex items-center gap-1.5 ${
                  theme === "dark" ? "text-orange-400" : "text-orange-800"
                }`}>
                  <Sparkles className="w-3.5 h-3.5" /> AI Ethology Care Guidelines
                </h4>
                <div className={`text-xs leading-relaxed font-sans whitespace-pre-line ${
                  theme === "dark" ? "text-slate-200" : "text-slate-800"
                }`}>
                  {aiPetBehavior}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
