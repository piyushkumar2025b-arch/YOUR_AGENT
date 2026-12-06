import React, { useState, useEffect } from "react";
import { 
  Settings, Sliders, ShieldCheck, Lock, Database, Sparkles, Key, 
  Cpu, Trash2, CheckCircle2, AlertTriangle, Monitor, Sun, Moon, 
  Eye, RefreshCw, Radio, HardDrive, Link, Globe2, FileText, Zap, ChevronRight, Activity, Wifi
} from "lucide-react";
import { NetworkSpeedTestModal } from "./NetworkSpeedTestModal";
import { isValidOpenRouterKey } from "../utils/keyObfuscation";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface SettingsPanelProps {
  theme: "light" | "dark";
  onThemeChange: (theme: "light" | "dark") => void;
  sidebarWidth: number;
  onSidebarWidthChange: (width: number) => void;
  editorWidth?: number;
  onEditorWidthChange?: (width: number) => void;
  editorFontSize: number;
  onEditorFontSizeChange: (size: number) => void;
  apiKey: string;
  onApiKeyChange: (key: string) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  theme,
  onThemeChange,
  sidebarWidth,
  onSidebarWidthChange,
  editorWidth = 50,
  onEditorWidthChange,
  editorFontSize,
  onEditorFontSizeChange,
  apiKey,
  onApiKeyChange,
}) => {
  const isDark = theme !== "light";

  // Regulation & Data Usage Settings (persisted cleanly in localStorage)
  const [dataAccessMode, setDataAccessMode] = useState<"full" | "permission">(() => {
    try {
      const saved = localStorage.getItem("vibecoder_settings_governance");
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.dataAccessMode === "full" ? "full" : "permission";
      }
    } catch {}
    return "permission";
  });
  const [enableTelemetry, setEnableTelemetry] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("vibecoder_settings_governance");
      return saved ? Boolean(JSON.parse(saved).enableTelemetry) : false;
    } catch { return false; }
  });
  const [enableLocalCache, setEnableLocalCache] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("vibecoder_settings_governance");
      return saved ? JSON.parse(saved).enableLocalCache !== false : true;
    } catch { return true; }
  });
  const [enableContextSharing, setEnableContextSharing] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("vibecoder_settings_governance");
      return saved ? JSON.parse(saved).enableContextSharing !== false : true;
    } catch { return true; }
  });
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmClearCache, setConfirmClearCache] = useState<boolean>(false);

  // Speed test modal state
  const [isSpeedTestOpen, setIsSpeedTestOpen] = useState<boolean>(false);

  // Key testing state
  const [isTestingKeys, setIsTestingKeys] = useState<boolean>(false);
  const [keyTestResults, setKeyTestResults] = useState<{
    [key: string]: { status: "ok" | "error" | "missing"; latency: number; msg: string };
  }>({});

  // In-memory provider API key state (BUG-P1-011 & BUG-FE-003: Never persist sensitive keys in browser localStorage)
  const [geminiKey, setGeminiKey] = useState<string>("");
  const [ytKey, setYtKey] = useState<string>("");
  const [unsplashKey, setUnsplashKey] = useState<string>("");
  const [weatherKey, setWeatherKey] = useState<string>("");

  useEffect(() => {
    try {
      localStorage.removeItem("gemini_api_key");
      localStorage.removeItem("youtube_api_key");
      localStorage.removeItem("unsplash_api_key");
      localStorage.removeItem("openweather_api_key");
    } catch {}
  }, []);

  const handleTestAllKeys = async () => {
    setIsTestingKeys(true);
    const results: { [key: string]: { status: "ok" | "error" | "missing"; latency: number; msg: string } } = {};

    // 1. OpenRouter Key test (BUG-012: Pass key via Authorization header)
    if (apiKey) {
      const start = performance.now();
      try {
        const res = await fetchWithAuth(
          "/api/openrouter/verify-key",
          { method: "POST" },
          apiKey.trim()
        ).catch(() => null);
        const lat = Math.round(performance.now() - start);
        if (res && res.ok) {
          const data = await res.json().catch(() => ({}));
          if (data.valid) {
            results["openrouter"] = { status: "ok", latency: lat, msg: "Verified & Active (200 OK)" };
          } else {
            results["openrouter"] = { status: "error", latency: lat, msg: data.message || "Invalid key or unauthorized" };
          }
        } else if (res) {
          const { message } = await extractApiErrorMessage(res, "Verification failed");
          results["openrouter"] = { status: "error", latency: lat, msg: message };
        } else {
          results["openrouter"] = { status: "error", latency: lat, msg: "Verification failed" };
        }
      } catch {
        results["openrouter"] = { status: "error", latency: 0, msg: "Network error" };
      }
    } else {
      results["openrouter"] = { status: "missing", latency: 0, msg: "Key not set" };
    }

    // 2. Gemini Key test (BUG-013: Pass key via x-goog-api-key header instead of URL parameter)
    if (geminiKey) {
      const start = performance.now();
      try {
        const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
          method: "GET",
          headers: {
            "x-goog-api-key": geminiKey.trim()
          }
        }).catch(() => null);
        const lat = Math.round(performance.now() - start);
        if (res && res.ok) {
          results["gemini"] = { status: "ok", latency: lat, msg: "Active (200 OK)" };
        } else {
          results["gemini"] = { status: "error", latency: lat, msg: "Invalid key" };
        }
      } catch {
        results["gemini"] = { status: "error", latency: 0, msg: "Network error" };
      }
    } else {
      results["gemini"] = { status: "missing", latency: 0, msg: "Key not set" };
    }

    // 3. YouTube Key test
    if (ytKey) {
      const start = performance.now();
      try {
        const res = await fetch(`https://www.googleapis.com/youtube/v3/videoCategories?part=snippet&regionCode=US&key=${ytKey}`).catch(() => null);
        const lat = Math.round(performance.now() - start);
        if (res && res.ok) {
          results["youtube"] = { status: "ok", latency: lat, msg: "Active (200 OK)" };
        } else {
          results["youtube"] = { status: "error", latency: lat, msg: "Invalid key" };
        }
      } catch {
        results["youtube"] = { status: "error", latency: 0, msg: "Network error" };
      }
    } else {
      results["youtube"] = { status: "missing", latency: 0, msg: "Key not set" };
    }

    setKeyTestResults(results);
    setIsTestingKeys(false);
  };

  // Connectors State
  const [hfToken, setHfToken] = useState<string>("");
  const [webhookUrl, setWebhookUrl] = useState<string>(() => {
    try {
      const saved = localStorage.getItem("vibecoder_settings_governance");
      return saved ? String(JSON.parse(saved).webhookUrl || "") : "";
    } catch { return ""; }
  });

  const persistGovernance = (overrides?: Partial<{
    dataAccessMode: "full" | "permission";
    enableTelemetry: boolean;
    enableLocalCache: boolean;
    enableContextSharing: boolean;
    webhookUrl: string;
  }>) => {
    try {
      const payload = {
        dataAccessMode,
        enableTelemetry,
        enableLocalCache,
        enableContextSharing,
        webhookUrl,
        ...overrides
      };
      localStorage.setItem("vibecoder_settings_governance", JSON.stringify(payload));
    } catch {}
  };

  useEffect(() => {
    persistGovernance();
  }, [dataAccessMode, enableTelemetry, enableLocalCache, enableContextSharing, webhookUrl]);

  const handleSaveSettings = () => {
    persistGovernance();
    setSavedNotice("Settings & Data Governance preferences saved.");
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleClearCache = () => {
    if (!confirmClearCache) {
      setConfirmClearCache(true);
      setTimeout(() => setConfirmClearCache(false), 3500);
      return;
    }
    setConfirmClearCache(false);
    try {
      const transientKeys = [
        "openrouter_models_cache",
        "openrouter_models_cache_ts",
        "remix_api_client_history",
        "agent_workspace_files",
        "agent_workspace_messages",
        "agent_workspace_actions"
      ];
      transientKeys.forEach((k) => localStorage.removeItem(k));
    } catch {}
    setSavedNotice("Transient caches & request history cleared (active workspace files and credentials preserved).");
    setTimeout(() => setSavedNotice(null), 3500);
  };

  return (
    <div className={`h-full w-full flex-1 flex flex-col overflow-y-auto ${theme === "dark" ? "bg-[#121214] text-zinc-100" : "bg-slate-50 text-slate-800"}`}>
      
      {/* HEADER */}
      <div className={`p-5 border-b flex flex-wrap items-center justify-between gap-4 shrink-0 ${
        isDark ? "border-zinc-800 bg-zinc-900/80" : "border-slate-200 bg-white"
      }`}>
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl border ${
            isDark ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" : "bg-indigo-50 text-indigo-600 border-indigo-200"
          }`}>
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight">System Settings & Data Governance</h2>
            <p className={`text-xs ${isDark ? "text-zinc-400" : "text-slate-600"}`}>Configure layout sliders, data content regulations, and AI connectors</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveSettings}
          className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
        >
          <CheckCircle2 className="w-4 h-4" /> Save Regulations & Layout
        </button>
      </div>

      {savedNotice && (
        <div className={`border-b px-6 py-2.5 text-xs font-semibold flex items-center gap-2 shrink-0 ${
          isDark
            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
            : "bg-emerald-50 border-emerald-200 text-emerald-700"
        }`}>
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* CONTENT GRID */}
      <div className="p-6 space-y-8 max-w-5xl mx-auto w-full">
        
        {/* SECTION 1: LAYOUT & SCREEN ADJUSTABLE SLIDERS */}
        <div className={`p-6 rounded-2xl border shadow-sm space-y-5 ${
          isDark ? "bg-zinc-900/90 border-zinc-800" : "bg-white border-slate-200"
        }`}>
          <div className="flex items-center gap-2.5 border-b pb-3 border-slate-200 dark:border-zinc-800">
            <Sliders className="w-5 h-5 text-indigo-500" />
            <h3 className="text-sm font-bold tracking-tight">Interactive Screen Sliders & Visual Themes</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Sidebar Width Slider */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-300">
                  <Monitor className="w-4 h-4 text-indigo-500" /> Chat Sidebar Width
                </span>
                <span className="font-mono text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded text-[11px]">
                  {sidebarWidth}px
                </span>
              </div>
              <input
                type="range"
                aria-label="Chat Sidebar Width"
                min="240"
                max="600"
                value={sidebarWidth}
                onChange={(e) => onSidebarWidthChange(Number(e.target.value))}
                className="w-full accent-indigo-600 h-2 bg-slate-200 dark:bg-zinc-800 rounded-lg cursor-pointer"
              />
              <p className="text-[11px] text-slate-400">Drag to adjust pixel width of the chat & agent sidebar (240px - 600px).</p>
            </div>

            {/* Editor vs Viewer Split Slider */}
            {onEditorWidthChange && (
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-300">
                    <Sliders className="w-4 h-4 text-indigo-500" /> Editor / Viewer Split
                  </span>
                  <span className="font-mono text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded text-[11px]">
                    {editorWidth}% Editor / {100 - editorWidth}% Viewer
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Editor and Viewer Split Width"
                  min="20"
                  max="80"
                  value={editorWidth}
                  onChange={(e) => onEditorWidthChange(Number(e.target.value))}
                  className="w-full accent-indigo-600 h-2 bg-slate-200 dark:bg-zinc-800 rounded-lg cursor-pointer"
                />
                <p className="text-[11px] text-slate-400">Balance screen real-estate between Code Editor and Live Preview Viewer.</p>
              </div>
            )}

            {/* Code Font Size Slider */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-300">
                  <FileText className="w-4 h-4 text-indigo-500" /> Code Editor Font Size
                </span>
                <span className="font-mono text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded text-[11px]">
                  {editorFontSize}px
                </span>
              </div>
              <input
                type="range"
                aria-label="Code Editor Font Size"
                min="10"
                max="22"
                value={editorFontSize}
                onChange={(e) => onEditorFontSizeChange(Number(e.target.value))}
                className="w-full accent-indigo-600 h-2 bg-slate-200 dark:bg-zinc-800 rounded-lg cursor-pointer"
              />
              <p className="text-[11px] text-slate-400">Adjust syntax font density for optimal code readability.</p>
            </div>

          </div>

          {/* Theme Toggle Buttons */}
          <div className="pt-2">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Visual Palette Theme</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {[
                { id: "dark", label: "Obsidian Dark Mode", icon: "moon", accent: "#3b82f6" },
                { id: "midnight", label: "Midnight Deep Navy", icon: "moon", accent: "#6366f1" },
                { id: "cyberpunk", label: "Cyberpunk Neon", icon: "moon", accent: "#06b6d4" },
                { id: "emerald", label: "Forest Emerald", icon: "moon", accent: "#10b981" },
                { id: "dracula", label: "Dracula Violet", icon: "moon", accent: "#a855f7" },
                { id: "matrix", label: "Matrix Terminal", icon: "moon", accent: "#22c55e" },
                { id: "sunset", label: "Sunset Amber", icon: "moon", accent: "#f59e0b" },
                { id: "light", label: "Light Elegance", icon: "sun", accent: "#2563eb" }
              ].map((preset) => {
                const selected = theme === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onThemeChange(preset.id as any)}
                    className={`p-3 rounded-xl border flex items-center justify-between text-xs font-bold transition-all cursor-pointer ${
                      selected
                        ? isDark
                          ? "border-indigo-500 bg-indigo-950/40 text-white shadow-xs"
                          : "border-indigo-500 bg-indigo-50 text-indigo-900 shadow-xs"
                        : isDark
                        ? "border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {preset.icon === "moon" ? (
                        <Moon className="w-3.5 h-3.5 shrink-0" style={{ color: preset.accent }} />
                      ) : (
                        <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                      <span className="truncate">{preset.label}</span>
                    </span>
                    {selected && <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* SECTION 2: DATA REGULATIONS & CONTENT USAGE PERMISSIONS */}
        <div className={`p-6 rounded-2xl border shadow-sm space-y-5 ${
          isDark ? "bg-zinc-900/90 border-zinc-800" : "bg-white border-slate-200"
        }`}>
          <div className="flex items-center justify-between border-b pb-3 border-slate-200 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <div>
                <h3 className="text-sm font-bold tracking-tight">Content Usage Regulations & User Data Permissions</h3>
                <p className="text-[11px] text-slate-400">Control how code snippets and telemetry are processed by connected AI models</p>
              </div>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
              dataAccessMode === "full" ? "bg-amber-500/10 text-amber-500 border border-amber-500/20" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
            }`}>
              {dataAccessMode === "full" ? "Full Access Mode" : "Permission-Based Zero Retention"}
            </span>
          </div>

          {/* Mode Selector Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              aria-pressed={dataAccessMode === "permission"}
              onClick={() => setDataAccessMode("permission")}
              className={`w-full text-left p-4 rounded-xl border cursor-pointer transition-all ${
                dataAccessMode === "permission"
                  ? (isDark ? "border-emerald-500 bg-emerald-950/30 shadow-xs" : "border-emerald-500 bg-emerald-50 shadow-xs")
                  : (isDark ? "border-zinc-800 hover:border-zinc-700" : "border-slate-200 hover:border-slate-300")
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`flex items-center gap-2 font-bold text-xs ${isDark ? "text-emerald-400" : "text-emerald-700"}`}>
                  <Lock className="w-4 h-4" /> Strict Permission-Based (Recommended)
                </span>
                {dataAccessMode === "permission" && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              </div>
              <p className={`text-xs leading-relaxed ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                Code files are processed in isolated memory. AI models do NOT store, index, or train on your workspace data.
              </p>
            </button>

            <button
              type="button"
              aria-pressed={dataAccessMode === "full"}
              onClick={() => setDataAccessMode("full")}
              className={`w-full text-left p-4 rounded-xl border cursor-pointer transition-all ${
                dataAccessMode === "full"
                  ? (isDark ? "border-amber-500 bg-amber-950/30 shadow-xs" : "border-amber-500 bg-amber-50 shadow-xs")
                  : (isDark ? "border-zinc-800 hover:border-zinc-700" : "border-slate-200 hover:border-slate-300")
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`flex items-center gap-2 font-bold text-xs ${isDark ? "text-amber-400" : "text-amber-700"}`}>
                  <Zap className="w-4 h-4" /> Full Access & Context Optimization
                </span>
                {dataAccessMode === "full" && <CheckCircle2 className="w-4 h-4 text-amber-500" />}
              </div>
              <p className={`text-xs leading-relaxed ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                Allows AI models full access to cross-file analysis and telemetry to provide higher quality contextual completions.
              </p>
            </button>
          </div>

          {/* Granular Privacy Toggles */}
          <div className="space-y-3 pt-2 divide-y divide-slate-100 dark:divide-zinc-800/60">
            
            <div className="flex items-center justify-between pt-3">
              <div>
                <h4 className="text-xs font-bold">Include Full Code Base Context in AI Prompts</h4>
                <p className="text-[11px] text-slate-400">Pass active files to OpenRouter models for accurate multi-file edits.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enableContextSharing}
                aria-label="Include Full Code Base Context in AI Prompts"
                onClick={() => setEnableContextSharing(!enableContextSharing)}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                  enableContextSharing ? "bg-indigo-600" : "bg-slate-300 dark:bg-zinc-700"
                }`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                  enableContextSharing ? "left-6" : "left-1"
                }`} />
              </button>
            </div>

            <div className="flex items-center justify-between pt-3">
              <div>
                <h4 className="text-xs font-bold">Local Workspace Persistence Cache</h4>
                <p className="text-[11px] text-slate-400">Save workspace tabs, open files, and search history in browser localStorage.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enableLocalCache}
                aria-label="Local Workspace Persistence Cache"
                onClick={() => setEnableLocalCache(!enableLocalCache)}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                  enableLocalCache ? "bg-indigo-600" : "bg-slate-300 dark:bg-zinc-700"
                }`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                  enableLocalCache ? "left-6" : "left-1"
                }`} />
              </button>
            </div>

            <div className="flex items-center justify-between pt-3">
              <div>
                <h4 className="text-xs font-bold">Anonymous Performance Diagnostics</h4>
                <p className="text-[11px] text-slate-400">Send error call stacks to improve model execution speed.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enableTelemetry}
                aria-label="Anonymous Performance Diagnostics"
                onClick={() => setEnableTelemetry(!enableTelemetry)}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                  enableTelemetry ? "bg-indigo-600" : "bg-slate-300 dark:bg-zinc-700"
                }`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                  enableTelemetry ? "left-6" : "left-1"
                }`} />
              </button>
            </div>

          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleClearCache}
              className="text-xs text-rose-500 hover:text-rose-400 font-semibold flex items-center gap-1.5 border border-rose-500/20 bg-rose-500/10 px-3 py-1.5 rounded-lg cursor-pointer transition-all hover:bg-rose-500/20"
            >
              <Trash2 className="w-3.5 h-3.5" /> {confirmClearCache ? "Click Again to Confirm Clear" : "Clear Local Workspace Cache"}
            </button>
          </div>
        </div>

        {/* SECTION 3: CONNECTORS & API PIPELINES */}
        <div className={`p-6 rounded-2xl border shadow-sm space-y-5 ${
          isDark ? "bg-zinc-900/90 border-zinc-800" : "bg-white border-slate-200"
        }`}>
          <div className="flex items-center gap-2.5 border-b pb-3 border-slate-200 dark:border-zinc-800">
            <Link className="w-5 h-5 text-indigo-500" />
            <h3 className="text-sm font-bold tracking-tight">Integrations & Model Connectors</h3>
          </div>

          <div className="space-y-4">
            
            {/* Setup Guide Checklist Box */}
            <div className={`p-4 rounded-xl border text-xs space-y-2 ${
              isDark ? "border-indigo-500/30 bg-indigo-500/10" : "border-indigo-200 bg-indigo-50/70"
            }`}>
              <span className={`font-bold flex items-center gap-1.5 ${isDark ? "text-indigo-400" : "text-indigo-700"}`}>
                <Zap className="w-4 h-4 text-amber-500" /> Complete Setup Guide for Full Workspace Features:
              </span>
              <ul className={`space-y-1.5 font-mono text-[11px] ${isDark ? "text-zinc-300" : "text-slate-700"}`}>
                <li className="flex items-start gap-1.5">
                  <span className={`font-bold shrink-0 ${isDark ? "text-amber-400" : "text-amber-700"}`}>1. OpenRouter Key:</span>
                  <span>Get your key from <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer" className="text-indigo-500 hover:underline font-bold">openrouter.ai/keys</a> and paste below.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className={`font-bold shrink-0 ${isDark ? "text-amber-400" : "text-amber-700"}`}>2. GitHub Integration:</span>
                  <span>Create a Personal Access Token at <a href="https://github.com/settings/tokens" target="_blank" rel="noreferrer" className="text-indigo-500 hover:underline font-bold">github.com/settings/tokens</a> with <code className={`font-bold ${isDark ? "text-emerald-400" : "text-emerald-700"}`}>repo</code> scope for pushing code.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className={`font-bold shrink-0 ${isDark ? "text-amber-400" : "text-amber-700"}`}>3. Supabase Cloud DB:</span>
                  <span>Retrieve Project URL and Anon Key from <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer" className="text-indigo-500 hover:underline font-bold">supabase.com/dashboard</a> settings.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className={`font-bold shrink-0 ${isDark ? "text-amber-400" : "text-amber-700"}`}>4. Google & Gmail:</span>
                  <span>Click "Connect Google Account" in the top bar to enable Gmail & Drive exports.</span>
                </li>
              </ul>
            </div>

            {/* Network Speed Test Banner Card */}
            <div className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
              isDark ? "border-zinc-800 bg-zinc-950/60" : "border-slate-200 bg-slate-50"
            }`}>
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl border ${
                  isDark ? "bg-sky-500/10 text-sky-400 border-sky-500/20" : "bg-sky-50 text-sky-600 border-sky-200"
                }`}>
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h4 className={`text-xs font-bold flex items-center gap-2 ${isDark ? "text-white" : "text-slate-900"}`}>
                    Network Speed & Bandwidth Diagnostic Tool
                  </h4>
                  <p className={`text-[11px] ${isDark ? "text-zinc-400" : "text-slate-600"}`}>Test download/upload speeds, latency ping (ms), and connection stability.</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsSpeedTestOpen(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Wifi className="w-4 h-4" /> Run Network Speed Test
              </button>
            </div>

            {/* Comprehensive API Keys Management Section */}
            <div className={`p-4 rounded-xl border space-y-4 ${
              isDark ? "border-indigo-500/30 bg-indigo-950/20" : "border-indigo-200 bg-slate-50"
            }`}>
              <div className={`flex flex-wrap items-center justify-between border-b pb-2 gap-2 ${
                isDark ? "border-zinc-800" : "border-slate-200"
              }`}>
                <span className={`font-extrabold text-xs flex items-center gap-2 ${isDark ? "text-indigo-400" : "text-indigo-700"}`}>
                  <Key className="w-4 h-4 text-amber-500" /> Comprehensive API Keys & Credentials Manager
                </span>
                
                <button
                  onClick={handleTestAllKeys}
                  disabled={isTestingKeys}
                  className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${isTestingKeys ? "animate-spin" : ""}`} />
                  {isTestingKeys ? "Testing Connections..." : "Test All API Key Connections"}
                </button>
              </div>

              {/* Key Test Results Display */}
              {Object.keys(keyTestResults).length > 0 && (
                <div className={`grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 rounded-xl border text-[11px] font-mono ${
                  isDark ? "bg-zinc-950 border-zinc-800" : "bg-white border-slate-200"
                }`}>
                  {Object.entries(keyTestResults).map(([keyName, res]) => (
                    <div key={keyName} className={`p-2 rounded-lg border flex items-center justify-between ${
                      isDark ? "bg-zinc-900 border-zinc-800" : "bg-slate-50 border-slate-200"
                    }`}>
                      <span className={`font-bold uppercase ${isDark ? "text-zinc-300" : "text-slate-700"}`}>{keyName}:</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        res.status === "ok"
                          ? "bg-emerald-500/10 text-emerald-500"
                          : res.status === "error"
                          ? "bg-rose-500/10 text-rose-500"
                          : (isDark ? "bg-zinc-800 text-zinc-400" : "bg-slate-200 text-slate-600")
                      }`}>
                        {res.msg} {res.latency > 0 && `(${res.latency}ms)`}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {/* Gemini API Key */}
                <div className="space-y-1">
                  <label className={`text-[10px] font-bold uppercase block ${isDark ? "text-zinc-300" : "text-slate-700"}`}>Google Gemini API Key</label>
                  <input
                    type="password"
                    value={geminiKey}
                    onChange={(e) => setGeminiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className={`w-full p-2 rounded-lg border font-mono text-xs outline-none focus:border-indigo-500 ${
                      isDark ? "bg-zinc-900 border-zinc-700 text-white" : "bg-white border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                {/* YouTube Data API Key */}
                <div className="space-y-1">
                  <label className={`text-[10px] font-bold uppercase block ${isDark ? "text-zinc-300" : "text-slate-700"}`}>YouTube Data API Key</label>
                  <input
                    type="password"
                    value={ytKey}
                    onChange={(e) => setYtKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className={`w-full p-2 rounded-lg border font-mono text-xs outline-none focus:border-indigo-500 ${
                      isDark ? "bg-zinc-900 border-zinc-700 text-white" : "bg-white border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                {/* Unsplash API Key */}
                <div className="space-y-1">
                  <label className={`text-[10px] font-bold uppercase block ${isDark ? "text-zinc-300" : "text-slate-700"}`}>Unsplash Stock Photos API Key</label>
                  <input
                    type="password"
                    value={unsplashKey}
                    onChange={(e) => setUnsplashKey(e.target.value)}
                    placeholder="Client-ID..."
                    className={`w-full p-2 rounded-lg border font-mono text-xs outline-none focus:border-indigo-500 ${
                      isDark ? "bg-zinc-900 border-zinc-700 text-white" : "bg-white border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                {/* OpenWeather / Air Quality Key */}
                <div className="space-y-1">
                  <label className={`text-[10px] font-bold uppercase block ${isDark ? "text-zinc-300" : "text-slate-700"}`}>OpenWeather / AQI Key</label>
                  <input
                    type="password"
                    value={weatherKey}
                    onChange={(e) => setWeatherKey(e.target.value)}
                    placeholder="ow_..."
                    className={`w-full p-2 rounded-lg border font-mono text-xs outline-none focus:border-indigo-500 ${
                      isDark ? "bg-zinc-900 border-zinc-700 text-white" : "bg-white border-slate-300 text-slate-900"
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* OpenRouter API Key */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-bold text-xs">
                  <Key className="w-4 h-4 text-indigo-500" /> OpenRouter API Connector
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  apiKey ? "bg-emerald-500/10 text-emerald-400" : "bg-amber-500/10 text-amber-500"
                }`}>
                  {apiKey ? "Connected" : "Key Not Set"}
                </span>
              </div>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => onApiKeyChange(e.target.value)}
                placeholder="sk-or-v1-..."
                className={`w-full bg-white dark:bg-zinc-900 border ${
                  apiKey && !isValidOpenRouterKey(apiKey) 
                    ? "border-rose-500 focus:border-rose-500" 
                    : "border-slate-200 dark:border-zinc-700 focus:border-indigo-500"
                } rounded-lg px-3 py-1.5 text-xs text-mono focus:outline-none`}
              />
              {apiKey && !isValidOpenRouterKey(apiKey) && (
                <p className="text-[10px] text-rose-500 dark:text-rose-400 font-medium flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  OpenRouter keys usually begin with "sk-or-". Please verify your key.
                </p>
              )}
              <p className="text-[10px] text-slate-400">Used to route prompts directly to your chosen Target AI Brain model. Stored locally in reversible browser-side protection. Any code executing under this origin may access the key.</p>
            </div>

            {/* HuggingFace Connector */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-bold text-xs">
                  <Globe2 className="w-4 h-4 text-amber-500" /> Hugging Face Model Hub Connector
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  hfToken ? "bg-emerald-500/10 text-emerald-400" : "bg-slate-500/10 text-slate-400"
                }`}>
                  {hfToken ? "Connected" : "Optional"}
                </span>
              </div>
              <input
                type="password"
                value={hfToken}
                onChange={(e) => setHfToken(e.target.value)}
                placeholder="hf_..."
                className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-mono focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Custom Webhook Connector */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-bold text-xs">
                  <Radio className="w-4 h-4 text-emerald-500" /> Webhook Output Dispatcher
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  webhookUrl ? "bg-emerald-500/10 text-emerald-400" : "bg-slate-500/10 text-slate-400"
                }`}>
                  {webhookUrl ? "Active" : "Disabled"}
                </span>
              </div>
              <input
                type="text"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://your-server.com/api/agent-events"
                className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-mono focus:outline-none focus:border-indigo-500"
              />
            </div>

          </div>
        </div>

      </div>

      <NetworkSpeedTestModal
        isOpen={isSpeedTestOpen}
        onClose={() => setIsSpeedTestOpen(false)}
        theme={theme}
      />
    </div>
  );
};
