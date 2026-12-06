import React from "react";
import { MessageSquare, FolderTree, Code2, Globe, LayoutGrid, SlidersHorizontal } from "lucide-react";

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
    "relative flex-1 min-h-[44px] h-11 flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-medium transition-colors cursor-pointer select-none";

  const activeStyle = isDark
    ? "text-white font-semibold"
    : "text-slate-950 font-semibold";

  const idleStyle = isDark
    ? "text-zinc-400 hover:text-zinc-100"
    : "text-slate-500 hover:text-slate-900";

  const activeIndicator = (isActive: boolean) =>
    isActive ? (
      <span className={`absolute top-0 left-3 right-3 h-0.5 rounded-b ${isDark ? "bg-zinc-100" : "bg-slate-900"}`} aria-hidden="true" />
    ) : null;

  const isEditorActive = activeTab === "editor" && !isMobileFilesOpen && !isSidebarOpen;

  return (
    <nav
      aria-label="Mobile Workspace Navigation"
      className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-11 px-1 border-t flex items-center justify-between backdrop-blur-md ${
        isDark
          ? "bg-[#101014]/95 border-zinc-800 text-zinc-200"
          : "bg-white/95 border-slate-200 text-slate-800"
      }`}
    >
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label="Toggle Assistant Sidebar"
        className={`${btnBase} ${isSidebarOpen ? activeStyle : idleStyle}`}
      >
        {activeIndicator(isSidebarOpen)}
        <MessageSquare className="w-4 h-4" />
        <span>Chat</span>
      </button>

      <button
        type="button"
        onClick={onToggleFilesDrawer}
        aria-label="Toggle Files Drawer"
        className={`${btnBase} ${isMobileFilesOpen ? activeStyle : idleStyle}`}
      >
        {activeIndicator(isMobileFilesOpen)}
        <FolderTree className="w-4 h-4" />
        <span>Files</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("editor")}
        aria-label="Open Code Editor"
        className={`${btnBase} ${isEditorActive ? activeStyle : idleStyle}`}
      >
        {activeIndicator(isEditorActive)}
        <Code2 className="w-4 h-4" />
        <span>Editor</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("preview")}
        aria-label="Open Live Preview"
        className={`${btnBase} ${activeTab === "preview" ? activeStyle : idleStyle}`}
      >
        {activeIndicator(activeTab === "preview")}
        <Globe className="w-4 h-4" />
        <span>Preview</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("skills")}
        aria-label="Open Skills & Tools"
        className={`${btnBase} ${activeTab === "skills" ? activeStyle : idleStyle}`}
      >
        {activeIndicator(activeTab === "skills")}
        <LayoutGrid className="w-4 h-4" />
        <span>Skills</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab("settings")}
        aria-label="Open Studio Settings"
        className={`${btnBase} ${activeTab === "settings" ? activeStyle : idleStyle}`}
      >
        {activeIndicator(activeTab === "settings")}
        <SlidersHorizontal className="w-4 h-4" />
        <span>Settings</span>
      </button>
    </nav>
  );
};
