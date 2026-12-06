import React, { useEffect } from "react";
import { Palette, Check, Moon, Sun } from "lucide-react";
import { THEME_PRESETS, ThemePreset, resolveThemePreset } from "../utils/themePresets";

export { THEME_PRESETS };
export type { ThemePreset };

interface ThemeSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTheme: string;
  onSelectTheme: (themeId: string) => void;
}

export const ThemeSelectorModal: React.FC<ThemeSelectorModalProps> = ({
  isOpen,
  onClose,
  currentTheme,
  onSelectTheme
}) => {
  const activePreset = resolveThemePreset(currentTheme);
  const isLightModal = activePreset.id === "light";

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Theme and Visual Customizer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
    >
      <div
        className={`border w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col ${
          isLightModal
            ? "bg-white border-slate-200 text-slate-900"
            : "bg-zinc-950 border-zinc-800 text-white"
        }`}
      >
        {/* HEADER */}
        <div
          className={`p-5 border-b flex items-center justify-between ${
            isLightModal ? "border-slate-200 bg-slate-50" : "border-zinc-800 bg-zinc-900/80"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${
              isLightModal
                ? "bg-slate-900 border-slate-800 text-white"
                : "bg-zinc-800 border-zinc-700 text-zinc-100"
            }`}>
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Theme & Visual Customizer</h2>
              <p className={`text-xs mt-0.5 ${isLightModal ? "text-slate-600" : "text-slate-400"}`}>
                Active: {activePreset.name}. Select your preferred workspace palette.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Theme Selector"
            className={`p-1.5 rounded-xl cursor-pointer transition-colors ${
              isLightModal
                ? "text-slate-500 hover:text-slate-900 hover:bg-slate-200"
                : "text-slate-400 hover:text-white hover:bg-zinc-800"
            }`}
          >
            ✕
          </button>
        </div>

        {/* THEMES GRID */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {THEME_PRESETS.map((preset) => {
            const isSelected = activePreset.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  onSelectTheme(preset.id);
                  onClose();
                }}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 relative overflow-hidden group ${
                  isSelected
                    ? isLightModal
                      ? "border-blue-600 bg-blue-50/70 shadow-lg ring-2 ring-blue-500/25"
                      : "border-blue-500 bg-zinc-900 shadow-xl ring-2 ring-blue-500/30"
                    : isLightModal
                    ? "border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-slate-100"
                    : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900"
                }`}
              >
                <div className={`h-2.5 w-full rounded-full bg-gradient-to-r ${preset.previewGradient}`} />

                <div className="w-full">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className={`text-xs font-bold flex items-center gap-2 ${isLightModal ? "text-slate-900" : "text-white"}`}>
                      {preset.isDark ? <Moon className="w-3.5 h-3.5 text-blue-400" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
                      {preset.name}
                    </h3>

                    {isSelected && (
                      <span className="p-1 rounded-full bg-blue-500 text-white text-[10px]">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <p className={`text-[11px] mt-1 line-clamp-2 ${isLightModal ? "text-slate-600" : "text-slate-400"}`}>
                    {preset.description}
                  </p>
                </div>

                <div
                  className={`w-full flex items-center justify-between text-[10px] font-mono border-t pt-2 ${
                    isLightModal
                      ? "text-slate-500 border-slate-200"
                      : "text-slate-400 border-zinc-800/80"
                  }`}
                >
                  <span>{preset.isDark ? "Dark Palette" : "Light Palette"}</span>
                  <span className={`flex items-center gap-1 font-bold ${isLightModal ? "text-slate-700" : "text-slate-300"}`}>
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: preset.accentColor }} />
                    Accent
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* FOOTER */}
        <div
          className={`p-4 border-t flex justify-end ${
            isLightModal ? "border-slate-200 bg-slate-50" : "border-zinc-800 bg-zinc-900/50"
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
