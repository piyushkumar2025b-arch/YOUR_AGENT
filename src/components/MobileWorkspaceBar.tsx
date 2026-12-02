import React from "react";
import { Bot, FolderTree, Code2, Globe, Sparkles, SlidersHorizontal } from "lucide-react";

interface MobileWorkspaceBarProps {
  theme: "light" | "dark" | string;
  activeTab: string;
  isSidebarOpen: boolean;
  isMobileFilesOpen: boolean;
  onToggleSidebar: () => void;
  onToggleFilesDrawer: () => void;
  onSelectTab: (tab: string) => void;
}

export const MobileWorkspaceBar: React.FC<MobileWorkspaceBarProps> = ({
  theme,
  activeTab,
  isSidebarOpen,
  isMobileFilesOpen,
  onToggleSidebar,
  onToggleFilesDrawer,
  onSelectTab
}) => {
  const isDark = theme !== "light";

  const btnBase =
    "flex-1 min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer select-none";

  const activeStyle = isDark
    ? "bg-indigo-600/20 text-indigo-300"
    : "bg-indigo-50 text-indigo-700";

  const idleStyle = isDark
    ? "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60"
    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100";

  return (
    <nav
      aria-label="Mobile Workspace Navigation"
      className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 px-2 border-t flex items-center gap-1 backdrop-blur-md ${
        isDark
          ? "bg-[#101014]/95 border-zinc-800 text-zinc-200"
          : "bg-white/95 border-slate-200 text-slate-800 shadow-lg"
      }`}
    >
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label="Toggle AI Chat"
        className={`${btnBase} ${isSidebarOpen ? activeStyle : idleStyle}`}
      >
        <Bot className="w-4 h-4" />
        <span>AI Chat</span>
      </button>

      <button
        type="button"
        onClick={onToggleFilesDrawer}
        aria-label="Toggle Files Drawer"
        className={`${btnBase} ${isMobileFilesOpen ? activeStyle : idleStyle}`}
      >
        <FolderTree className="w-4 h-4" />
        <span>Files</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("editor")}
        aria-label="Open Code Editor"
        className={`${btnBase} ${activeTab === "editor" && !isMobileFilesOpen && !isSidebarOpen ? activeStyle : idleStyle}`}
      >
        <Code2 className="w-4 h-4" />
        <span>Editor</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("preview")}
        aria-label="Open Live Preview"
        className={`${btnBase} ${activeTab === "preview" ? activeStyle : idleStyle}`}
      >
        <Globe className="w-4 h-4" />
        <span>Preview</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("skills")}
        aria-label="Open Skills & Tools"
        className={`${btnBase} ${activeTab === "skills" ? activeStyle : idleStyle}`}
      >
        <Sparkles className="w-4 h-4" />
        <span>Skills</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("settings")}
        aria-label="Open Studio Settings"
        className={`${btnBase} ${activeTab === "settings" ? activeStyle : idleStyle}`}
      >
        <SlidersHorizontal className="w-4 h-4" />
        <span>Settings</span>
      </button>
    </nav>
  );
};
