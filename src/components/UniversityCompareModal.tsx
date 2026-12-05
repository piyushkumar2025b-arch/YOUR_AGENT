import React, { useEffect } from "react";
import { University } from "../data/comprehensiveUniversitiesData";
import { X, ExternalLink, Award, Globe, Building, DollarSign, BookOpen } from "lucide-react";

interface UniversityCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedUnis: University[];
  onRemoveUni: (id: string) => void;
  theme: "light" | "dark";
}

export const UniversityCompareModal: React.FC<UniversityCompareModalProps> = ({
  isOpen,
  onClose,
  selectedUnis,
  onRemoveUni,
  theme
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDark = theme !== "light";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="University Comparison Dashboard"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-5xl max-h-[90vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          isDark ? "bg-[#121216] border-zinc-800 text-zinc-100" : "bg-white border-slate-200 text-slate-800"
        }`}
      >
        {/* Header */}
        <div className={`p-4 border-b flex items-center justify-between gap-2 shrink-0 ${
          isDark ? "border-zinc-800 bg-zinc-900/80" : "border-slate-200 bg-slate-50"
        }`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold tracking-tight truncate">University Comparison Dashboard</h3>
              <p className={`text-[11px] truncate ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                Compare rankings, tuition, top programs, and entry criteria side-by-side
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close comparison dialog"
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-all cursor-pointer shrink-0 ${
              isDark ? "hover:bg-zinc-800 text-zinc-400 hover:text-white" : "hover:bg-slate-200 text-slate-500 hover:text-slate-900"
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Comparison Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {selectedUnis.length === 0 ? (
            <div className="py-16 sm:py-20 text-center space-y-2">
              <p className={`text-sm font-semibold ${isDark ? "text-zinc-400" : "text-slate-600"}`}>No universities selected for comparison.</p>
              <p className={`text-xs ${isDark ? "text-zinc-500" : "text-slate-500"}`}>
                Click the "Compare" button on university cards in the main view to compare up to 4 institutions.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {selectedUnis.map((uni) => (
                <div
                  key={uni.id || uni.name}
                  className={`p-4 rounded-xl border flex flex-col relative space-y-4 ${
                    isDark ? "bg-zinc-950/80 border-zinc-800" : "bg-slate-50 border-slate-200 shadow-xs"
                  }`}
                >
                  {/* Remove pin button */}
                  <button
                    type="button"
                    aria-label={`Remove ${uni.name} from comparison`}
                    onClick={() => onRemoveUni(uni.id || uni.name)}
                    className="absolute top-3 right-3 p-1 rounded-md bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 cursor-pointer text-xs"
                    title="Remove from comparison"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>

                  <div>
                    <span className="text-2xl mr-2">{uni.flag}</span>
                    <h4 className={`text-xs font-bold leading-snug mt-1 ${isDark ? "text-indigo-400" : "text-indigo-700"}`}>{uni.name}</h4>
                    <p className={`text-[10px] font-mono flex items-center gap-1 mt-0.5 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                      <Globe className="w-3 h-3 shrink-0" /> {uni.city}, {uni.country}
                    </p>
                  </div>

                  {/* Badges */}
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div className={`p-2 rounded-lg border text-center ${isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"}`}>
                      <span className={`block text-[9px] ${isDark ? "text-zinc-500" : "text-slate-500"}`}>World Rank</span>
                      <span className="font-extrabold text-amber-500 text-xs">#{uni.world_rank || "N/A"}</span>
                    </div>
                    <div className={`p-2 rounded-lg border text-center ${isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"}`}>
                      <span className={`block text-[9px] ${isDark ? "text-zinc-500" : "text-slate-500"}`}>Acceptance</span>
                      <span className="font-bold text-emerald-500 text-xs">{uni.acceptance_rate || "N/A"}</span>
                    </div>
                  </div>

                  {/* Tuition & Type */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[10px] flex items-center gap-1 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                        <DollarSign className="w-3 h-3 text-emerald-500" /> Tuition (Avg)
                      </span>
                      <span className={`font-semibold text-xs ${isDark ? "text-zinc-200" : "text-slate-800"}`}>{uni.avg_tuition_usd || "Varies"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[10px] flex items-center gap-1 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                        <Building className="w-3 h-3 text-cyan-500" /> Type
                      </span>
                      <span className={`font-semibold text-xs ${isDark ? "text-zinc-200" : "text-slate-800"}`}>{uni.type}</span>
                    </div>
                  </div>

                  {/* Top Programs */}
                  <div className={`space-y-1.5 pt-2 border-t ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                    <span className={`text-[10px] font-bold uppercase flex items-center gap-1 ${isDark ? "text-zinc-500" : "text-slate-500"}`}>
                      <BookOpen className="w-3 h-3 text-indigo-500" /> Top Programs
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {uni.top_majors.map((m, idx) => (
                        <span
                          key={idx}
                          className={`px-2 py-0.5 rounded border text-[10px] ${
                            isDark
                              ? "bg-indigo-950/50 border-indigo-500/20 text-indigo-300"
                              : "bg-indigo-50 border-indigo-200 text-indigo-700"
                          }`}
                        >
                          {m}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Entry Criteria */}
                  {uni.admission_requirements && (
                    <div className={`space-y-1 text-[10px] pt-2 border-t ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                      <span className={`font-bold ${isDark ? "text-zinc-400" : "text-slate-700"}`}>Required Exams & Criteria:</span>
                      <div className={`space-y-0.5 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                        <div><strong className={isDark ? "text-zinc-300" : "text-slate-800"}>GPA:</strong> {uni.admission_requirements.gpa}</div>
                        <div><strong className={isDark ? "text-zinc-300" : "text-slate-800"}>Tests:</strong> {uni.admission_requirements.tests?.join(", ")}</div>
                        <div><strong className={isDark ? "text-zinc-300" : "text-slate-800"}>Lang:</strong> {uni.admission_requirements.language?.join(", ")}</div>
                      </div>
                    </div>
                  )}

                  {/* Web Link */}
                  {uni.web_pages[0] && (
                    <a
                      href={uni.web_pages[0]}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-auto px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                    >
                      Website <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
