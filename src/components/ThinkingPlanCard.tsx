import React, { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronRight, FileCode, Layers, ListChecks, Play } from "lucide-react";

interface ThinkingPlanCardProps {
  content: string;
  theme: "light" | "dark";
  onOpenPreview?: () => void;
}

export const ThinkingPlanCard: React.FC<ThinkingPlanCardProps> = ({ content = "", theme, onOpenPreview }) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  if (!content) return null;

  const planMatch = content.match(/<thinking_plan>([\s\S]*?)<\/thinking_plan>/i);
  const planText = planMatch ? planMatch[1].trim() : null;
  const fileMatches = Array.from(content.matchAll(/<file\s+path=["']([^"']+)["']/gi)).map(m => m[1]);

  if (!planText && fileMatches.length === 0) {
    return null;
  }

  const lines = (planText || "").split("\n").map(l => l.trim()).filter(Boolean);

  const filesRead: string[] = [];
  const planSteps: string[] = [];
  let architecturalSummary = "";

  lines.forEach(line => {
    if (line.toLowerCase().startsWith("read:") || line.toLowerCase().startsWith("context:") || line.toLowerCase().includes("file:")) {
      filesRead.push(line.replace(/^(read|context|file):\s*/i, ""));
    } else if (line.match(/^(\d+\.|-|\*|\[x\]|\[ \])\s*/)) {
      planSteps.push(line.replace(/^(\d+\.|-|\*|\[x\]|\[ \])\s*/, ""));
    } else if (line.length > 5 && !architecturalSummary) {
      architecturalSummary = line;
    }
  });

  return (
    <div className={`my-2 rounded-lg border transition-colors overflow-hidden ${
      theme === "dark"
        ? "bg-[#18181c] border-zinc-800 text-zinc-100"
        : "bg-slate-50 border-slate-200 text-slate-800"
    }`}>
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className={`px-3 py-2 flex items-center justify-between cursor-pointer select-none transition-colors ${
          theme === "dark" ? "hover:bg-zinc-800/60" : "hover:bg-slate-100"
        }`}
      >
        <div className="min-w-0 pr-2">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-semibold ${theme === "dark" ? "text-zinc-200" : "text-slate-800"}`}>
              Execution Plan
            </span>
            <span className="text-[11px] font-mono text-emerald-500">
              Ready
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 line-clamp-1">
            {architecturalSummary || "Planned workspace changes and file updates."}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenPreview && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenPreview();
              }}
              className={`flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-md transition-colors cursor-pointer ${
                theme === "dark" ? "bg-zinc-100 text-zinc-950 hover:bg-white" : "bg-slate-900 text-white hover:bg-slate-800"
              }`}
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Preview</span>
            </button>
          )}
          {isExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
        </div>
      </div>

      {isExpanded && (
        <div className={`p-3 border-t space-y-3 text-xs ${
          theme === "dark" ? "border-zinc-800 bg-[#141418]" : "border-slate-200 bg-white"
        }`}>
          {filesRead.length > 0 && (
            <div className="space-y-1">
              <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
                <FileCode className="w-3.5 h-3.5 text-zinc-400" /> Context read
              </span>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {filesRead.map((f, i) => (
                  <span key={i} className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-sky-700 dark:text-sky-300">
                    {f}
                  </span>
                ))}
              </div>
            </div>
          )}

          {planSteps.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
                <ListChecks className="w-3.5 h-3.5 text-zinc-400" /> Steps
              </span>
              <ul className="space-y-1">
                {planSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-[11px] text-slate-700 dark:text-zinc-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {fileMatches.length > 0 && (
            <div className="space-y-1 pt-1.5 border-t border-slate-200 dark:border-zinc-800">
              <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-zinc-400" /> Files updated ({fileMatches.length})
              </span>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {fileMatches.map((filePath, i) => (
                  <span key={i} className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    {filePath}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
