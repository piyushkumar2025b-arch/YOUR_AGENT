import React, { useState, useMemo, useEffect } from "react";
import {
  GitCompare,
  X,
  Columns,
  Rows,
  Copy,
  Check,
  ArrowRight
} from "lucide-react";
import { VirtualFile } from "../types";

interface CodeDiffInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  files: VirtualFile[];
  activeFilePath?: string;
  theme?: "light" | "dark" | string;
  embedded?: boolean;
  onApplyDiff?: (targetPath: string, newContent: string) => void;
}

interface DiffLine {
  type: "added" | "deleted" | "unchanged";
  leftLineNum?: number;
  rightLineNum?: number;
  content: string;
}

// Line-by-line Myers / LCS Diff calculation
function computeSimpleDiff(originalText: string, modifiedText: string): DiffLine[] {
  const origLines = (originalText || "").split("\n");
  const modLines = (modifiedText || "").split("\n");
  const diff: DiffLine[] = [];

  let origIdx = 0;
  let modIdx = 0;

  while (origIdx < origLines.length || modIdx < modLines.length) {
    const oLine = origLines[origIdx];
    const mLine = modLines[modIdx];

    if (origIdx >= origLines.length) {
      diff.push({ type: "added", rightLineNum: modIdx + 1, content: mLine });
      modIdx++;
    } else if (modIdx >= modLines.length) {
      diff.push({ type: "deleted", leftLineNum: origIdx + 1, content: oLine });
      origIdx++;
    } else if (oLine === mLine) {
      diff.push({ type: "unchanged", leftLineNum: origIdx + 1, rightLineNum: modIdx + 1, content: oLine });
      origIdx++;
      modIdx++;
    } else {
      // Lookahead to see if line was deleted or added
      const nextMatchInMod = modLines.slice(modIdx, modIdx + 5).indexOf(oLine);
      const nextMatchInOrig = origLines.slice(origIdx, origIdx + 5).indexOf(mLine);

      if (nextMatchInMod !== -1 && (nextMatchInOrig === -1 || nextMatchInMod <= nextMatchInOrig)) {
        diff.push({ type: "added", rightLineNum: modIdx + 1, content: mLine });
        modIdx++;
      } else {
        diff.push({ type: "deleted", leftLineNum: origIdx + 1, content: oLine });
        origIdx++;
      }
    }
  }

  return diff;
}

export const CodeDiffInspectorModal: React.FC<CodeDiffInspectorModalProps> = ({
  isOpen,
  onClose,
  files,
  activeFilePath = "",
  theme = "dark",
  embedded = false
}) => {
  const isDark = theme !== "light";

  const [leftPath, setLeftPath] = useState<string>(files[0]?.path || "");
  const [rightPath, setRightPath] = useState<string>(activeFilePath || files[1]?.path || files[0]?.path || "");
  const [viewMode, setViewMode] = useState<"side-by-side" | "unified">("side-by-side");
  const [copiedPatch, setCopiedPatch] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || embedded) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, embedded, onClose]);

  const leftFile = useMemo(() => files.find(f => f.path === leftPath) || files[0] || null, [files, leftPath]);
  const rightFile = useMemo(() => files.find(f => f.path === rightPath) || files[1] || files[0] || null, [files, rightPath]);

  const diffLines = useMemo(() => {
    return computeSimpleDiff(leftFile?.content || "", rightFile?.content || "");
  }, [leftFile, rightFile]);

  const stats = useMemo(() => {
    const added = diffLines.filter(l => l.type === "added").length;
    const deleted = diffLines.filter(l => l.type === "deleted").length;
    return { added, deleted };
  }, [diffLines]);

  const unifiedPatchText = useMemo(() => {
    return diffLines.map(line => {
      const prefix = line.type === "added" ? "+" : line.type === "deleted" ? "-" : " ";
      return `${prefix} ${line.content}`;
    }).join("\n");
  }, [diffLines]);

  if (!isOpen) return null;

  const panelContent = (
    <div
      className={`${
        embedded
          ? "w-full h-full flex-1 flex flex-col overflow-hidden"
          : "w-full max-w-6xl h-[85vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden"
      } ${
        isDark ? "bg-[#18181b] border-zinc-800 text-white" : "bg-white border-slate-300 text-slate-900"
      }`}
    >
      {/* Top Header */}
      <div className={`p-3 sm:p-4 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${
        isDark ? "border-zinc-800 bg-[#141416]" : "border-slate-200 bg-slate-50"
      }`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-500/30 shrink-0">
            <GitCompare className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold flex flex-wrap items-center gap-2">
              Workspace Code Diff & Patch Inspector
              <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full ${
                isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-100 text-emerald-700"
              }`}>
                +{stats.added} / -{stats.deleted} lines
              </span>
            </h3>
            <p className={`text-xs truncate ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
              Compare workspace files side-by-side or inspect diff patches before deployment.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle */}
          <div className={`flex items-center p-0.5 rounded-lg border ${
            isDark ? "bg-zinc-800/80 border-zinc-700" : "bg-slate-200/80 border-slate-300"
          }`}>
            <button
              onClick={() => setViewMode("side-by-side")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                viewMode === "side-by-side"
                  ? isDark ? "bg-zinc-100 text-zinc-950 font-bold" : "bg-slate-900 text-white font-bold"
                  : isDark ? "text-zinc-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              Side-by-Side
            </button>
            <button
              onClick={() => setViewMode("unified")}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                viewMode === "unified"
                  ? isDark ? "bg-zinc-100 text-zinc-950 font-bold" : "bg-slate-900 text-white font-bold"
                  : isDark ? "text-zinc-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Rows className="w-3.5 h-3.5" />
              Unified
            </button>
          </div>

          {/* Copy Patch */}
          <button
            onClick={() => {
              navigator.clipboard.writeText(unifiedPatchText);
              setCopiedPatch(true);
              setTimeout(() => setCopiedPatch(false), 2000);
            }}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              isDark ? "border-zinc-700 hover:bg-zinc-800 text-zinc-300" : "border-slate-300 hover:bg-slate-100 text-slate-700"
            }`}
          >
            {copiedPatch ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedPatch ? "Copied" : "Copy Patch"}
          </button>

          {/* Close (modal only) */}
          {!embedded && (
            <button
              onClick={onClose}
              aria-label="Close Diff Inspector"
              className={`p-1.5 rounded-lg cursor-pointer ${
                isDark ? "hover:bg-zinc-800 text-zinc-400 hover:text-white" : "hover:bg-slate-200 text-slate-500 hover:text-slate-800"
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* File Selection Bars */}
      <div className={`p-3 border-b flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 text-xs font-mono shrink-0 ${
        isDark ? "border-zinc-800 bg-[#1a1a1d]" : "border-slate-200 bg-slate-100"
      }`}>
        <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto">
          <span className={`font-bold shrink-0 ${isDark ? "text-rose-400" : "text-rose-600"}`}>Base (Original):</span>
          <select
            aria-label="Base file for diff comparison"
            value={leftPath}
            onChange={(e) => setLeftPath(e.target.value)}
            className={`min-w-0 flex-1 sm:flex-initial px-2 py-1 rounded border outline-none cursor-pointer ${
              isDark ? "bg-zinc-800 border-zinc-700 text-white" : "bg-white border-slate-300 text-slate-800"
            }`}
          >
            {files.map(f => (
              <option key={`left-${f.path}`} value={f.path}>{f.path}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto">
          <ArrowRight className={`w-4 h-4 shrink-0 hidden sm:block ${isDark ? "text-zinc-500" : "text-slate-400"}`} />
          <span className={`font-bold shrink-0 ${isDark ? "text-emerald-400" : "text-emerald-700"}`}>Target (Modified):</span>
          <select
            aria-label="Target file for diff comparison"
            value={rightPath}
            onChange={(e) => setRightPath(e.target.value)}
            className={`min-w-0 flex-1 sm:flex-initial px-2 py-1 rounded border outline-none cursor-pointer ${
              isDark ? "bg-zinc-800 border-zinc-700 text-white" : "bg-white border-slate-300 text-slate-800"
            }`}
          >
            {files.map(f => (
              <option key={`right-${f.path}`} value={f.path}>{f.path}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Diff Content View */}
      <div className="flex-1 overflow-auto p-3 sm:p-4 font-mono text-xs select-text min-h-0">
        {viewMode === "unified" ? (
          /* Unified Diff View */
          <div className="space-y-0.5">
            {diffLines.map((line, idx) => {
              const bg =
                line.type === "added"
                  ? isDark ? "bg-emerald-950/40 text-emerald-300" : "bg-emerald-50 text-emerald-800"
                  : line.type === "deleted"
                  ? isDark ? "bg-rose-950/40 text-rose-300" : "bg-rose-50 text-rose-800"
                  : isDark ? "text-zinc-400" : "text-slate-700";

              const sign = line.type === "added" ? "+" : line.type === "deleted" ? "-" : " ";

              return (
                <div key={idx} className={`flex items-start px-2 py-0.5 rounded leading-relaxed ${bg}`}>
                  <span className="w-8 sm:w-10 text-right pr-2 sm:pr-3 opacity-50 select-none shrink-0">
                    {line.leftLineNum || ""}
                  </span>
                  <span className="w-8 sm:w-10 text-right pr-2 sm:pr-3 opacity-50 select-none shrink-0">
                    {line.rightLineNum || ""}
                  </span>
                  <span className="w-4 select-none font-bold shrink-0">{sign}</span>
                  <span className="flex-1 whitespace-pre-wrap break-all min-w-0">{line.content}</span>
                </div>
              );
            })}
          </div>
        ) : (
          /* Side-by-Side Diff View */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:h-full min-h-0">
            {/* Left Column (Original) */}
            <div className={`p-3 rounded-xl border overflow-y-auto min-h-[240px] ${
              isDark ? "bg-[#111113] border-zinc-800" : "bg-slate-50 border-slate-200"
            }`}>
              <div className={`text-[11px] font-bold pb-2 border-b mb-2 truncate ${
                isDark ? "text-rose-400 border-zinc-800" : "text-rose-600 border-slate-200"
              }`}>
                {leftFile?.path} (Original)
              </div>
              {(leftFile?.content || "").split("\n").map((l, i) => (
                <div key={`l-${i}`} className={`flex items-start leading-relaxed ${
                  isDark ? "text-zinc-300" : "text-slate-700"
                }`}>
                  <span className={`w-8 text-right pr-2 select-none shrink-0 ${
                    isDark ? "text-zinc-600" : "text-slate-400"
                  }`}>{i + 1}</span>
                  <span className="flex-1 whitespace-pre-wrap break-all min-w-0">{l}</span>
                </div>
              ))}
            </div>

            {/* Right Column (Modified) */}
            <div className={`p-3 rounded-xl border overflow-y-auto min-h-[240px] ${
              isDark ? "bg-[#111113] border-zinc-800" : "bg-slate-50 border-slate-200"
            }`}>
              <div className={`text-[11px] font-bold pb-2 border-b mb-2 truncate ${
                isDark ? "text-emerald-400 border-zinc-800" : "text-emerald-700 border-slate-200"
              }`}>
                {rightFile?.path} (Modified)
              </div>
              {(rightFile?.content || "").split("\n").map((l, i) => (
                <div key={`r-${i}`} className={`flex items-start leading-relaxed ${
                  isDark ? "text-zinc-300" : "text-slate-700"
                }`}>
                  <span className={`w-8 text-right pr-2 select-none shrink-0 ${
                    isDark ? "text-zinc-600" : "text-slate-400"
                  }`}>{i + 1}</span>
                  <span className="flex-1 whitespace-pre-wrap break-all min-w-0">{l}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return panelContent;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workspace Code Diff Inspector"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in"
    >
      {panelContent}
    </div>
  );
};

export default CodeDiffInspectorModal;
