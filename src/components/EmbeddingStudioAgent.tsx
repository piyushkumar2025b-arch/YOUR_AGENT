import React, { useEffect, useMemo, useState } from "react";
import {
  Sparkles,
  Search,
  Cpu,
  Layers,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  ArrowRightLeft,
  FileCode
} from "lucide-react";
import { VirtualFile } from "../types";
import {
  EMBEDDING_MODELS_CATALOG,
  EmbeddingModelInfo,
  chunkTextForEmbedding,
  cosineSimilarity,
  l2Normalize,
  rankBySimilarity
} from "../utils/embeddingMath";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface EmbeddingStudioAgentProps {
  theme: "light" | "dark";
  files: VirtualFile[];
  apiKey?: string;
  onSelectFile?: (path: string) => void;
  onAddLog?: (type: string, message: string) => void;
}

interface SemanticMatch {
  path: string;
  chunkIndex: number;
  snippet: string;
  score: number;
}

export const EmbeddingStudioAgent: React.FC<EmbeddingStudioAgentProps> = ({
  theme,
  files,
  apiKey,
  onSelectFile,
  onAddLog
}) => {
  const isDark = theme !== "light";

  const [models, setModels] = useState<EmbeddingModelInfo[]>(EMBEDDING_MODELS_CATALOG);
  const [selectedModel, setSelectedModel] = useState<string>("gemini-embedding-2");
  const [taskType, setTaskType] = useState<string>("SEMANTIC_SIMILARITY");
  const [outputDim, setOutputDim] = useState<number>(768);

  // Single / Pairwise Text Embedding state
  const [inputTextA, setInputTextA] = useState<string>(
    "Type-safe React client architecture with Tailwind CSS and server-side Gemini SDK orchestration."
  );
  const [inputTextB, setInputTextB] = useState<string>(
    "Modular frontend components powered by TypeScript, responsive utility styling, and @google/genai backend routes."
  );
  const [vectorA, setVectorA] = useState<number[] | null>(null);
  const [vectorB, setVectorB] = useState<number[] | null>(null);
  const [liveSimilarity, setLiveSimilarity] = useState<number | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [copiedVector, setCopiedVector] = useState<boolean>(false);

  // Workspace Semantic Search state
  const [searchQuery, setSearchQuery] = useState<string>("navigation header bar and responsive toolbar");
  const [isSearchingWorkspace, setIsSearchingWorkspace] = useState<boolean>(false);
  const [searchResults, setSearchResults] = useState<SemanticMatch[]>([]);

  // Interactive Vector Math Lab state (works offline without external API)
  const [customVecInputA, setCustomVecInputA] = useState<string>("0.85, 0.42, -0.15, 0.28");
  const [customVecInputB, setCustomVecInputB] = useState<string>("0.81, 0.48, -0.11, 0.30");

  useEffect(() => {
    let active = true;
    fetch("/api/embeddings/models")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.models) && data.models.length > 0) {
          setModels(data.models);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const currentModelInfo = useMemo(
    () => models.find((m) => m.id === selectedModel) || models[0],
    [models, selectedModel]
  );

  const parsedVectorMath = useMemo(() => {
    const parseVec = (raw: string) =>
      raw
        .split(/[,\s]+/)
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n));

    const a = parseVec(customVecInputA);
    const b = parseVec(customVecInputB);
    const similarity = a.length > 0 && b.length > 0 ? cosineSimilarity(a, b) : 0;
    const normA = l2Normalize(a);
    return { a, b, similarity, normA };
  }, [customVecInputA, customVecInputB]);

  const requestEmbeddings = async (texts: string[]): Promise<number[][]> => {
    const cleanTexts = texts.map((t) => t.trim()).filter(Boolean);
    if (cleanTexts.length === 0) {
      throw new Error("Please enter non-empty text to embed.");
    }

    const isGemini = currentModelInfo?.provider === "Google Gemini";
    const endpoint = isGemini ? "/api/gemini/embed" : "/api/openrouter/embeddings";

    const payload = isGemini
      ? {
          texts: cleanTexts,
          model: selectedModel,
          taskType,
          outputDimensionality: outputDim
        }
      : {
          model: selectedModel,
          input: cleanTexts
        };

    const res = await fetchWithAuth(
      endpoint,
      {
        method: "POST",
        body: JSON.stringify(payload)
      },
      !isGemini ? apiKey : undefined
    );

    if (!res.ok) {
      const { message } = await extractApiErrorMessage(res, `Embedding request failed (${res.status})`);
      throw new Error(message);
    }

    const data = await res.json().catch(() => ({}));
    if (!Array.isArray(data.embeddings) || data.embeddings.length === 0) {
      throw new Error("Embedding service returned an empty vector payload.");
    }
    return data.embeddings;
  };

  const handleGenerateComparison = async () => {
    setIsGenerating(true);
    setStatusError(null);
    try {
      const vectors = await requestEmbeddings([inputTextA, inputTextB]);
      const va = vectors[0] || [];
      const vb = vectors[1] || [];
      setVectorA(va);
      setVectorB(vb);
      setLiveSimilarity(va.length && vb.length ? cosineSimilarity(va, vb) : null);
      onAddLog?.("info", `Generated ${va.length}d embeddings via ${selectedModel}.`);
    } catch (err: any) {
      setStatusError(err?.message || "Failed to generate embeddings.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleWorkspaceSemanticSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearchingWorkspace(true);
    setStatusError(null);
    try {
      const chunkEntries: Array<{ path: string; chunkIndex: number; text: string }> = [];
      for (const file of files) {
        if (!file.content || !file.content.trim()) continue;
        const chunks = chunkTextForEmbedding(file.content, 900, 120).slice(0, 3);
        chunks.forEach((chunk, idx) => {
          chunkEntries.push({ path: file.path, chunkIndex: idx + 1, text: chunk });
        });
        if (chunkEntries.length >= 24) break;
      }

      if (chunkEntries.length === 0) {
        setSearchResults([]);
        return;
      }

      const allInputs = [searchQuery.trim(), ...chunkEntries.map((c) => c.text)];
      const vectors = await requestEmbeddings(allInputs);
      const queryVec = vectors[0];
      const ranked = rankBySimilarity(
        queryVec,
        chunkEntries.map((item, idx) => ({
          item,
          vector: vectors[idx + 1] || []
        })),
        8
      );

      setSearchResults(
        ranked.map((r) => ({
          path: r.item.path,
          chunkIndex: r.item.chunkIndex,
          snippet: r.item.text.slice(0, 220),
          score: r.score
        }))
      );
      onAddLog?.("info", `Semantic workspace search completed across ${chunkEntries.length} chunks.`);
    } catch (err: any) {
      setStatusError(err?.message || "Semantic search could not run.");
    } finally {
      setIsSearchingWorkspace(false);
    }
  };

  const handleCopyVectorA = () => {
    if (!vectorA) return;
    navigator.clipboard.writeText(JSON.stringify(vectorA)).catch(() => {});
    setCopiedVector(true);
    setTimeout(() => setCopiedVector(false), 1800);
  };

  const cardClass = isDark
    ? "bg-[#15151a] border-zinc-800 text-zinc-100"
    : "bg-white border-slate-200 text-slate-900 shadow-xs";

  const subCardClass = isDark
    ? "bg-zinc-900/70 border-zinc-800/90 text-zinc-200"
    : "bg-slate-50 border-slate-200 text-slate-800";

  const inputClass = isDark
    ? "bg-zinc-900 border-zinc-800 text-zinc-100 placeholder-zinc-500 focus:border-indigo-500"
    : "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-indigo-500";

  return (
    <div
      className={`flex-1 h-full overflow-y-auto p-4 sm:p-6 space-y-6 ${
        isDark ? "bg-[#0d0d10] text-zinc-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Header Banner */}
      <div className={`rounded-2xl border p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${cardClass}`}>
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white shadow-sm">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight flex items-center gap-2">
                Embeddings & Semantic Vector Studio
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
                  gemini-embedding-2
                </span>
              </h2>
              <p className={`text-xs ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                Generate dense semantic vectors, measure cosine similarity, and search workspace files using Google Gemini Embedding 2 & OpenRouter embedding models.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono shrink-0">
          <span
            className={`px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
              isDark
                ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-300"
                : "bg-indigo-50 border-indigo-200 text-indigo-700"
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            Google Gemini • OpenRouter
          </span>
        </div>
      </div>

      {/* Model Selector & Parameters */}
      <div className={`rounded-2xl border p-5 space-y-4 ${cardClass}`}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5 min-w-0">
            <label htmlFor="embedding-model-select" className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
              Embedding Model
            </label>
            <select
              id="embedding-model-select"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className={`w-full min-w-0 truncate rounded-xl border px-3 py-2 text-xs font-medium focus:outline-none cursor-pointer ${inputClass}`}
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.dimensions}d)
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="embedding-task-select" className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
              Task Type (Gemini)
            </label>
            <select
              id="embedding-task-select"
              value={taskType}
              onChange={(e) => setTaskType(e.target.value)}
              disabled={currentModelInfo?.provider !== "Google Gemini"}
              className={`w-full rounded-xl border px-3 py-2 text-xs font-medium focus:outline-none cursor-pointer disabled:opacity-50 ${inputClass}`}
            >
              <option value="SEMANTIC_SIMILARITY">SEMANTIC_SIMILARITY</option>
              <option value="RETRIEVAL_DOCUMENT">RETRIEVAL_DOCUMENT</option>
              <option value="RETRIEVAL_QUERY">RETRIEVAL_QUERY</option>
              <option value="CODE_RETRIEVAL_QUERY">CODE_RETRIEVAL_QUERY</option>
              <option value="CLUSTERING">CLUSTERING</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="embedding-dim-select" className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
              Output Dimensions (Matryoshka)
            </label>
            <select
              id="embedding-dim-select"
              value={outputDim}
              onChange={(e) => setOutputDim(Number(e.target.value))}
              disabled={currentModelInfo?.provider !== "Google Gemini"}
              className={`w-full rounded-xl border px-3 py-2 text-xs font-mono focus:outline-none cursor-pointer disabled:opacity-50 ${inputClass}`}
            >
              <option value={256}>256 dimensions (Ultra-compact)</option>
              <option value={768}>768 dimensions (Balanced)</option>
              <option value={1536}>1536 dimensions (High-fidelity)</option>
              <option value={3072}>3072 dimensions (Full native)</option>
            </select>
          </div>
        </div>

        {currentModelInfo && (
          <div className={`rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${subCardClass}`}>
            <span>{currentModelInfo.description}</span>
            <span className={`font-mono text-[11px] ${isDark ? "text-indigo-400" : "text-indigo-600 font-semibold"}`}>
              Max {currentModelInfo.maxInputTokens.toLocaleString()} tokens • Native {currentModelInfo.dimensions}d{currentModelInfo.multimodal ? " • Multimodal" : ""}
            </span>
          </div>
        )}
      </div>

      {statusError && (
        <div className={`rounded-xl border px-4 py-3 text-xs flex items-center gap-2 ${
          isDark ? "bg-rose-500/10 border-rose-500/30 text-rose-300" : "bg-rose-50 border-rose-300 text-rose-800"
        }`}>
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{statusError}</span>
        </div>
      )}

      {/* Dual Text Embedding & Cosine Similarity */}
      <div className={`rounded-2xl border p-5 space-y-4 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold">Live Text Embedding & Pairwise Similarity</h3>
          </div>
          <button
            type="button"
            onClick={handleGenerateComparison}
            disabled={isGenerating}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {isGenerating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{isGenerating ? "Embedding..." : "Embed & Compare"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className={`text-[11px] font-semibold ${isDark ? "text-zinc-400" : "text-slate-600"}`}>Document / Query A</label>
            <textarea
              value={inputTextA}
              onChange={(e) => setInputTextA(e.target.value)}
              rows={3}
              className={`w-full rounded-xl border p-3 text-xs font-mono focus:outline-none ${inputClass}`}
            />
          </div>
          <div className="space-y-1.5">
            <label className={`text-[11px] font-semibold ${isDark ? "text-zinc-400" : "text-slate-600"}`}>Document / Candidate B</label>
            <textarea
              value={inputTextB}
              onChange={(e) => setInputTextB(e.target.value)}
              rows={3}
              className={`w-full rounded-xl border p-3 text-xs font-mono focus:outline-none ${inputClass}`}
            />
          </div>
        </div>

        {vectorA && (
          <div className={`rounded-xl border p-4 space-y-2 ${subCardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="font-bold text-indigo-400">Dimensions: {vectorA.length}</span>
                {liveSimilarity !== null && (
                  <span className="font-bold text-emerald-400">
                    Cosine Similarity: {(liveSimilarity * 100).toFixed(2)}% ({liveSimilarity.toFixed(4)})
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleCopyVectorA}
                className="text-xs px-2.5 py-1 rounded-lg border border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 flex items-center gap-1 cursor-pointer"
              >
                {copiedVector ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedVector ? "Copied" : "Copy Vector A JSON"}</span>
              </button>
            </div>
            <div className="font-mono text-[11px] overflow-x-auto whitespace-nowrap text-zinc-400">
              [{vectorA.slice(0, 12).map((n) => n.toFixed(5)).join(", ")}{vectorA.length > 12 ? ", ..." : ""}]
            </div>
          </div>
        )}
      </div>

      {/* Semantic Workspace Search */}
      <div className={`rounded-2xl border p-5 space-y-4 ${cardClass}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold">Semantic Workspace Code Search</h3>
          </div>
          <span className={`text-[11px] font-mono ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
            {files.filter((f) => Boolean(f.content)).length} indexed files
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Describe what code or component you want to find semantically..."
            className={`flex-1 rounded-xl border px-3 py-2 text-xs focus:outline-none ${inputClass}`}
          />
          <button
            type="button"
            onClick={handleWorkspaceSemanticSearch}
            disabled={isSearchingWorkspace}
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            {isSearchingWorkspace ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>{isSearchingWorkspace ? "Searching..." : "Search Workspace"}</span>
          </button>
        </div>

        {searchResults.length > 0 && (
          <div className="space-y-2">
            {searchResults.map((hit, idx) => (
              <div
                key={`${hit.path}-${hit.chunkIndex}-${idx}`}
                className={`rounded-xl border p-3 flex flex-col gap-1.5 ${subCardClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectFile?.(hit.path)}
                    className="flex items-center gap-1.5 text-xs font-mono font-bold text-indigo-400 hover:underline cursor-pointer"
                  >
                    <FileCode className="w-3.5 h-3.5" />
                    <span>{hit.path}</span>
                    <span className="text-[10px] opacity-70">(chunk #{hit.chunkIndex})</span>
                  </button>
                  <span className="text-[11px] font-mono font-bold text-emerald-400">
                    {(hit.score * 100).toFixed(1)}% match
                  </span>
                </div>
                <p className={`text-[11px] font-mono line-clamp-2 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                  {hit.snippet}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Local Vector Math Workbench (Always Live) */}
      <div className={`rounded-2xl border p-5 space-y-4 ${cardClass}`}>
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold">Cosine Similarity & L2 Normalization Lab</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className={`text-[11px] font-semibold ${isDark ? "text-zinc-400" : "text-slate-600"}`}>Vector A (comma-separated)</label>
            <input
              type="text"
              value={customVecInputA}
              onChange={(e) => setCustomVecInputA(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-xs font-mono focus:outline-none ${inputClass}`}
            />
          </div>
          <div className="space-y-1">
            <label className={`text-[11px] font-semibold ${isDark ? "text-zinc-400" : "text-slate-600"}`}>Vector B (comma-separated)</label>
            <input
              type="text"
              value={customVecInputB}
              onChange={(e) => setCustomVecInputB(e.target.value)}
              className={`w-full rounded-xl border px-3 py-2 text-xs font-mono focus:outline-none ${inputClass}`}
            />
          </div>
        </div>
        <div className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono ${subCardClass}`}>
          <span>
            Cosine Similarity:{" "}
            <strong className={isDark ? "text-emerald-400" : "text-emerald-700"}>
              {parsedVectorMath.similarity.toFixed(6)} ({(parsedVectorMath.similarity * 100).toFixed(2)}%)
            </strong>
          </span>
          <span className={isDark ? "text-zinc-400" : "text-slate-600"}>
            L2 Norm(A): [{parsedVectorMath.normA.map((n) => n.toFixed(3)).join(", ")}]
          </span>
        </div>
      </div>
    </div>
  );
};

export default EmbeddingStudioAgent;
