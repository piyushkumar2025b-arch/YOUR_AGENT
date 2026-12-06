import React, { useState, useRef, useEffect } from "react";
import {
  Terminal,
  Sun,
  Moon,
  Calculator,
  Calendar,
  HelpCircle,
  Sliders,
  Download,
  Upload,
  AlertCircle,
  Camera,
  Layers,
  Activity,
  Palette,
  LogOut,
  ShieldCheck,
  ChevronDown,
  Wrench,
  Music,
  PanelLeft,
  PanelLeftClose,
  Globe
} from "lucide-react";
import { WorkspaceTemplate } from "../types";
import { BorderSettings } from "./BorderLayoutSliders";

export interface HeaderBarProps {
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  workspaceTitle?: string;
  studioLogoPhoto?: string | null;
  setStudioLogoPhoto?: (photo: string | null) => void;
  handleStudioLogoUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  studioLogoInputRef?: React.RefObject<HTMLInputElement>;
  theme: "light" | "dark" | string;
  setTheme: React.Dispatch<React.SetStateAction<any>>;
  templates?: WorkspaceTemplate[];
  handleTemplateLoad?: (templateId: string) => void;
  setIsCommandPaletteOpen?: (open: boolean) => void;
  setIsErrorLogCenterOpen?: (open: boolean) => void;
  unresolvedErrorCount?: number;
  setIsShortcutsHelpOpen?: (open: boolean) => void;
  setIsMathPlotterOpen?: (open: boolean) => void;
  onOpenCodeRunner?: () => void;
  onOpenMusicStudio?: () => void;
  onOpenCalendar?: () => void;
  onOpenSecurityShield?: () => void;
  onOpenApiDashboard?: () => void;
  onOpenGoogleServices?: () => void;
  onOpenThemeSelector?: () => void;
  showSlidersBar?: boolean;
  setShowSlidersBar?: React.Dispatch<React.SetStateAction<boolean>>;
  handleDownloadZip?: () => void;
  handleUploadToDrive?: () => void;
  borderSettings?: BorderSettings;
  isGuest?: boolean;
  onExitWorkspace?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  isSidebarOpen = true,
  onToggleSidebar,
  workspaceTitle = "Studio Flow",
  studioLogoPhoto,
  handleStudioLogoUpload,
  studioLogoInputRef,
  theme,
  setTheme,
  templates = [],
  handleTemplateLoad,
  setIsCommandPaletteOpen,
  setIsErrorLogCenterOpen,
  unresolvedErrorCount = 0,
  setIsShortcutsHelpOpen,
  setIsMathPlotterOpen,
  onOpenCodeRunner,
  onOpenMusicStudio,
  onOpenCalendar,
  onOpenSecurityShield,
  onOpenApiDashboard,
  onOpenGoogleServices,
  onOpenThemeSelector,
  showSlidersBar,
  setShowSlidersBar,
  handleDownloadZip,
  handleUploadToDrive,
  isGuest,
  onExitWorkspace
}) => {
  const isDark = theme !== "light";
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const toolsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setIsToolsMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsToolsMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const hasSecondaryTools = Boolean(
    onOpenCalendar ||
      setIsMathPlotterOpen ||
      setShowSlidersBar ||
      onOpenThemeSelector ||
      handleUploadToDrive ||
      onOpenGoogleServices ||
      onOpenSecurityShield ||
      onOpenApiDashboard ||
      handleDownloadZip ||
      onOpenMusicStudio
  );

  const ghostBtn = isDark
    ? "text-zinc-300 hover:text-white hover:bg-zinc-800/80"
    : "text-slate-600 hover:text-slate-950 hover:bg-slate-100";

  const dividerClass = `hidden md:block h-4 w-px mx-0.5 ${isDark ? "bg-zinc-800" : "bg-slate-200"}`;

  const menuItemClass = `w-full px-2.5 py-2 rounded-lg text-left text-xs flex items-center gap-2 cursor-pointer transition-colors ${
    isDark ? "hover:bg-zinc-800 text-zinc-200" : "hover:bg-slate-100 text-slate-800"
  }`;

  return (
    <header
      className={`w-full h-11 px-2.5 sm:px-4 border-b flex items-center justify-between gap-2 shrink-0 font-sans text-xs transition-colors duration-200 z-40 relative select-none ${
        isDark
          ? "bg-[#101014] text-zinc-100 border-zinc-800/80"
          : "bg-white text-slate-900 border-slate-200"
      }`}
    >
      {/* Left: Sidebar Toggle, Brand Mark, Template Picker */}
      <div className="flex items-center gap-2 min-w-0 shrink">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={isSidebarOpen ? "Hide AI Sidebar" : "Show AI Sidebar"}
            className={`w-8 h-8 md:w-7 md:h-7 rounded-md transition-colors cursor-pointer flex items-center justify-center shrink-0 ${ghostBtn}`}
            title={isSidebarOpen ? "Hide Assistant Sidebar (Ctrl+B)" : "Show Assistant Sidebar (Ctrl+B)"}
          >
            {isSidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
          </button>
        )}

        <div className="relative group shrink-0">
          <button
            type="button"
            onClick={() => studioLogoInputRef?.current?.click()}
            aria-label="Change Studio Avatar"
            title="Change Studio Avatar"
            className="relative block rounded-md cursor-pointer focus-visible:outline-2"
          >
            {studioLogoPhoto ? (
              <img
                src={studioLogoPhoto}
                alt="Studio Avatar"
                className="w-6 h-6 rounded-md object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className={`w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center tracking-tight ${
                isDark ? "bg-zinc-800 border border-zinc-700 text-zinc-100" : "bg-slate-900 text-white"
              }`}>
                SF
              </div>
            )}
            <div className="absolute inset-0 bg-black/50 rounded-md opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity pointer-events-none">
              <Camera className="w-3 h-3 text-white" />
            </div>
          </button>
          <input
            ref={studioLogoInputRef}
            type="file"
            accept="image/*"
            onChange={handleStudioLogoUpload}
            className="hidden"
          />
        </div>

        <span className={`font-semibold tracking-tight text-xs leading-tight truncate ${
          isDark ? "text-zinc-100" : "text-slate-900"
        }`}>
          {workspaceTitle}
        </span>

        {templates.length > 0 && handleTemplateLoad && (
          <div className={`relative ml-1 hidden xl:flex items-center gap-1.5 pl-2.5 border-l shrink-0 ${
            isDark ? "border-zinc-800" : "border-slate-200"
          }`}>
            <Layers className={`w-3.5 h-3.5 ${isDark ? "text-zinc-500" : "text-slate-400"}`} />
            <select
              aria-label="Load Template"
              onChange={(e) => handleTemplateLoad(e.target.value)}
              defaultValue=""
              className={`text-xs px-1.5 py-1 rounded-md font-medium cursor-pointer focus:outline-none transition-colors max-w-[165px] bg-transparent ${
                isDark
                  ? "text-zinc-300 hover:bg-zinc-800/80"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <option value="" disabled className={isDark ? "bg-zinc-900 text-zinc-400" : "bg-white text-slate-500"}>
                Templates...
              </option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id} className={isDark ? "bg-zinc-900 text-zinc-200" : "bg-white text-slate-800"}>
                  {tpl.name} ({tpl.category || "App"})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Right: Streamlined Ghost Controls + Single Runner CTA */}
      <div className="flex items-center gap-1 shrink-0">
        {setIsCommandPaletteOpen && (
          <button
            type="button"
            onClick={() => setIsCommandPaletteOpen(true)}
            className={`hidden md:flex px-2 py-1 rounded-md font-medium items-center gap-1.5 transition-colors cursor-pointer text-xs shrink-0 ${ghostBtn}`}
            title="Open Command Palette (Ctrl+K)"
          >
            <Terminal className="w-3.5 h-3.5 opacity-75" />
            <span className="hidden xl:inline">Palette</span>
            <kbd className={`text-[10px] font-mono px-1 rounded ${
              isDark ? "bg-zinc-800/90 text-zinc-400" : "bg-slate-100 text-slate-600"
            }`}>
              ⌘K
            </kbd>
          </button>
        )}

        {/* Consolidated Tools Menu */}
        {hasSecondaryTools && (
          <div className="relative shrink-0" ref={toolsMenuRef}>
            <button
              type="button"
              onClick={() => setIsToolsMenuOpen((prev) => !prev)}
              aria-expanded={isToolsMenuOpen}
              aria-haspopup="menu"
              className={`px-2 py-1 min-h-[32px] md:min-h-0 rounded-md font-medium flex items-center gap-1 transition-colors cursor-pointer text-xs shrink-0 ${
                isToolsMenuOpen
                  ? (isDark ? "bg-zinc-800 text-white" : "bg-slate-200 text-slate-900")
                  : ghostBtn
              }`}
              title="Workspace Tools, Exports & Diagnostics"
            >
              <Wrench className="w-3.5 h-3.5 opacity-80" />
              <span className="hidden sm:inline">Tools</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {isToolsMenuOpen && (
              <div
                role="menu"
                className={`absolute right-0 top-full mt-1.5 w-56 rounded-xl border shadow-xl p-1.5 z-50 space-y-0.5 ${
                  isDark
                    ? "bg-[#16161b] border-zinc-800 text-zinc-200"
                    : "bg-white border-slate-200 text-slate-800"
                }`}
              >
                {onOpenGoogleServices && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); onOpenGoogleServices(); }} className={menuItemClass}>
                    <Globe className={`w-3.5 h-3.5 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
                    <span>Google Studio &amp; Vision</span>
                  </button>
                )}
                {onOpenCalendar && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); onOpenCalendar(); }} className={menuItemClass}>
                    <Calendar className={`w-3.5 h-3.5 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
                    <span>Google Calendar</span>
                  </button>
                )}
                {setIsMathPlotterOpen && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); setIsMathPlotterOpen(true); }} className={menuItemClass}>
                    <Calculator className={`w-3.5 h-3.5 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
                    <span>2D Math Plotter</span>
                  </button>
                )}
                {onOpenMusicStudio && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); onOpenMusicStudio(); }} className={menuItemClass}>
                    <Music className={`w-3.5 h-3.5 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
                    <span>Music Studio</span>
                  </button>
                )}
                {onOpenSecurityShield && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); onOpenSecurityShield(); }} className={menuItemClass}>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Security Lab</span>
                  </button>
                )}
                {onOpenApiDashboard && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); onOpenApiDashboard(); }} className={menuItemClass}>
                    <Activity className={`w-3.5 h-3.5 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
                    <span>API Status Monitor</span>
                  </button>
                )}
                {handleDownloadZip && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); handleDownloadZip(); }} className={menuItemClass}>
                    <Download className={`w-3.5 h-3.5 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
                    <span>Export Workspace ZIP</span>
                  </button>
                )}
                {handleUploadToDrive && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); handleUploadToDrive(); }} className={menuItemClass}>
                    <Upload className={`w-3.5 h-3.5 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
                    <span>Upload to Google Drive</span>
                  </button>
                )}
                {onOpenThemeSelector && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); onOpenThemeSelector(); }} className={menuItemClass}>
                    <Palette className={`w-3.5 h-3.5 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
                    <span>Theme Customizer</span>
                  </button>
                )}
                {setShowSlidersBar && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); setShowSlidersBar((prev) => !prev); }} className={menuItemClass}>
                    <Sliders className={`w-3.5 h-3.5 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
                    <span>{showSlidersBar ? "Hide Layout Sliders" : "Show Layout Sliders"}</span>
                  </button>
                )}
                {setIsCommandPaletteOpen && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); setIsCommandPaletteOpen(true); }} className={`md:hidden ${menuItemClass}`}>
                    <Terminal className={`w-3.5 h-3.5 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
                    <span>Command Palette</span>
                  </button>
                )}
                {onOpenCodeRunner && (
                  <button type="button" role="menuitem" onClick={() => { setIsToolsMenuOpen(false); onOpenCodeRunner(); }} className={`md:hidden ${menuItemClass}`}>
                    <Terminal className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Code Runner Sandbox</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {onOpenCodeRunner && (
          <button
            type="button"
            onClick={onOpenCodeRunner}
            className={`hidden md:flex px-2.5 py-1 rounded-md font-semibold items-center gap-1.5 transition-colors cursor-pointer text-xs shrink-0 ml-0.5 ${
              isDark ? "bg-zinc-100 hover:bg-white text-zinc-950" : "bg-slate-900 hover:bg-slate-800 text-white"
            }`}
            title="Run Code in Isolated Sandbox"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Runner</span>
          </button>
        )}

        <div className={dividerClass} aria-hidden="true" />

        {setIsShortcutsHelpOpen && (
          <button
            type="button"
            onClick={() => setIsShortcutsHelpOpen(true)}
            aria-label="Keyboard Shortcuts and Help"
            className={`hidden sm:flex w-7 h-7 rounded-md items-center justify-center transition-colors cursor-pointer shrink-0 ${ghostBtn}`}
            title="Keyboard Shortcuts & Help"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        )}

        {setIsErrorLogCenterOpen && (
          <button
            type="button"
            onClick={() => setIsErrorLogCenterOpen(true)}
            aria-label="System Health Monitor"
            className={`w-8 h-8 md:w-7 md:h-7 rounded-md relative flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              unresolvedErrorCount > 0
                ? "text-rose-400 bg-rose-500/10"
                : ghostBtn
            }`}
            title={unresolvedErrorCount > 0 ? `${unresolvedErrorCount} Unresolved Errors` : "System Healthy"}
          >
            {unresolvedErrorCount > 0 ? (
              <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            )}
            {unresolvedErrorCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-rose-600 text-white text-[8px] font-bold flex items-center justify-center tabular-figures">
                {unresolvedErrorCount}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => setTheme((prev: string) => (prev === "light" ? "dark" : "light"))}
          aria-label={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
          className={`w-8 h-8 md:w-7 md:h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer shrink-0 ${ghostBtn}`}
          title={`Switch to ${isDark ? "Light" : "Dark"} Mode`}
        >
          {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
        </button>

        {isGuest && (
          <span
            className={`text-[11px] font-mono hidden sm:inline px-1 ${
              isDark ? "text-zinc-500" : "text-slate-500"
            }`}
            title="Guest Session Active"
          >
            Guest
          </span>
        )}

        {onExitWorkspace && (
          <button
            type="button"
            onClick={onExitWorkspace}
            className={`px-2 py-1 min-h-[32px] md:min-h-0 rounded-md font-medium flex items-center gap-1 transition-colors cursor-pointer text-xs shrink-0 ${ghostBtn}`}
            title="Exit Workspace"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exit</span>
          </button>
        )}
      </div>
    </header>
  );
};
