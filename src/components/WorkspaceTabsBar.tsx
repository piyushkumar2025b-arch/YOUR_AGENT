import React, { memo, useRef, useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Code2,
  Globe,
  Cpu,
  Sparkles,
  Terminal,
  Github,
  Flame,
  Database,
  ShieldAlert,
  Stethoscope,
  GitCompare,
  Binary,
  Send,
  Server,
  Calculator,
  Settings,
  Search,
  Mail,
  Calendar,
  Youtube,
  Wind,
  Compass,
  MapPin,
  Globe2,
  Rocket,
  Brain,
  Bot,
  GraduationCap,
  BookOpen,
  Book,
  BookMarked,
  Languages,
  Wand2,
  HelpCircle,
  Quote,
  Dog,
  Building2,
  Newspaper,
  Palette,
  Camera,
  ImageIcon,
  Download,
  FileText,
  Volume2,
  Music,
  Laugh,
  Gamepad2,
  Trophy,
  Share2,
  TrendingUp,
  DollarSign,
  Coins,
  QrCode,
  FileCode2,
  Sun,
  X,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Check,
  Key,
  Box,
  Orbit,
  Gauge,
  Clock,
  GitBranch,
  FileJson,
  Radio,
  GitFork,
  Layers
} from "lucide-react";
import {
  ToolCategory,
  TabMetadata,
  CatalogFilter,
  FEATURED_TAB_METADATA,
  SECONDARY_TOOL_METADATA,
  EXTENDED_LAB_METADATA,
  FEATURED_TAB_ID_SET,
  FEATURED_CATEGORY_FILTERS,
  filterFeaturedTabs,
  resolveActiveSecondaryTab,
  filterCatalogTabs
} from "../utils/workspaceTabCatalog";

export type { ToolCategory };

export interface TabItem extends TabMetadata {
  icon: React.ComponentType<{ className?: string }>;
}

const TAB_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  editor: Code2,
  preview: Globe,
  agents: Cpu,
  skills: Sparkles,
  actions: Terminal,
  github: Github,
  firebase: Flame,
  supabase: Database,
  "code-analyzer": ShieldAlert,
  "code-doctor": Stethoscope,
  "diff-inspector": GitCompare,
  "regex-playground": Binary,
  "api-client": Send,
  "sql-studio": Server,
  calculator: Calculator,
  search: Search,
  gmail: Mail,
  "calendar-agent": Calendar,
  youtube: Youtube,
  weather: Wind,
  map: Compass,
  "ipgeo-agent": MapPin,
  "earth-space-agent": Globe2,
  "nasa-agent": Rocket,
  "embedding-studio": Layers,
  chat: Brain,
  "deep-research": Bot,
  study: GraduationCap,
  story: BookOpen,
  dictionary: Book,
  "english-agent": BookMarked,
  "wiki-agent": Globe,
  translator: Languages,
  "content-creator": Wand2,
  "live-quiz": HelpCircle,
  "opentrivia-agent": HelpCircle,
  "advice-agent": Quote,
  "animal-agent": Dog,
  "universities-agent": Building2,
  "countries-agent": Globe,
  "news-agent": Newspaper,
  photos: Palette,
  "photo-editor": Camera,
  "picsum-agent": ImageIcon,
  "media-downloader": Download,
  "doc-previewer": FileText,
  "voice-synth": Volume2,
  music: Music,
  jokes: Laugh,
  gaming: Gamepad2,
  cp: Trophy,
  share: Share2,
  "trending-repos": TrendingUp,
  "currency-agent": DollarSign,
  "crypto-agent": Coins,
  "qrcode-agent": QrCode,
  "mockdata-agent": FileCode2,
  "airquality-agent": Sun,
  settings: Settings,
  "load-benchmark": Flame,
  "seo-studio": Share2,
  "git-graph-studio": GitBranch,
  "json-schema-studio": FileJson,
  "network-har-studio": Globe,
  "tailwind-tokens-studio": Palette,
  "cicd-architect": GitFork,
  "jwt-lab": Key,
  "erd-studio": Database,
  "cron-studio": Clock,
  "openapi-studio": FileCode2,
  "stream-tester": Radio,
  "mock-server": Server,
  "perf-auditor": Gauge,
  "docker-studio": Box,
  "graphql-studio": Orbit,
  "music-studio": Music,
  piano: Music,
  drums: Sparkles
};

function attachIcons(list: TabMetadata[]): TabItem[] {
  return list.map((item) => ({
    ...item,
    icon: TAB_ICON_MAP[item.id] || Sparkles
  }));
}

// Strictly the curated most-used core developer features pinned to the main toolbar.
export const REAL_WORKSPACE_TABS: TabItem[] = attachIcons(FEATURED_TAB_METADATA);

// Specialized utilities & public API agents accessible via the All Tools modal & Command Palette.
export const SECONDARY_TOOLS_TABS: TabItem[] = attachIcons(SECONDARY_TOOL_METADATA);

// Developer labs isolated from the main toolbar.
export const EXTENDED_LABS_TABS: TabItem[] = attachIcons(EXTENDED_LAB_METADATA);

export const ADDITIONAL_CATALOG_TABS: TabItem[] = [
  ...SECONDARY_TOOLS_TABS,
  ...EXTENDED_LABS_TABS
];

export const WORKSPACE_TABS: TabItem[] = [
  ...REAL_WORKSPACE_TABS,
  ...ADDITIONAL_CATALOG_TABS
];

export const REAL_TAB_IDS = FEATURED_TAB_ID_SET;

const MODAL_FILTER_TABS: { id: CatalogFilter; label: string }[] = [
  { id: "all", label: "All Catalog" },
  { id: "dev", label: "Dev & APIs" },
  { id: "ai", label: "AI & Knowledge" },
  { id: "web", label: "Web & Cloud" },
  { id: "media-fun", label: "Media & Audio" },
  { id: "lab", label: "Dev Labs" }
];

interface WorkspaceTabsBarProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  theme: "light" | "dark" | string;
  filesCount: number;
  agentActionsCount: number;
  onOpenRunnerModal: () => void;
}

export const WorkspaceTabsBar: React.FC<WorkspaceTabsBarProps> = memo(({
  activeTab,
  setActiveTab,
  theme,
  filesCount,
  agentActionsCount,
  onOpenRunnerModal
}) => {
  const isDark = theme !== "light";

  const [activeCategoryFilter, setActiveCategoryFilter] = useState<"all" | "core" | "dev" | "ai">("all");
  const [isFullMenuOpen, setIsFullMenuOpen] = useState(false);
  const [modalFilter, setModalFilter] = useState<CatalogFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullMenuOpen) {
        setIsFullMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFullMenuOpen]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const handleScroll = (direction: "left" | "right") => {
    if (scrollContainerRef.current) {
      const scrollOffset = direction === "left" ? -280 : 280;
      scrollContainerRef.current.scrollBy({ left: scrollOffset, behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (scrollContainerRef.current) {
      const activeEl = scrollContainerRef.current.querySelector('[data-active="true"]');
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
      }
    }
  }, [activeTab, activeCategoryFilter]);

  const displayedBarTabs = useMemo(
    () => filterFeaturedTabs(REAL_WORKSPACE_TABS, activeCategoryFilter),
    [activeCategoryFilter]
  );

  // If the user opened any secondary tool or extended lab from the catalog/header,
  // render it as a closeable active pill in the toolbar.
  const activeSecondaryTab = useMemo(
    () => resolveActiveSecondaryTab(activeTab, REAL_TAB_IDS, ADDITIONAL_CATALOG_TABS),
    [activeTab]
  );

  const modalFilteredTabs = useMemo(
    () => filterCatalogTabs(ADDITIONAL_CATALOG_TABS, WORKSPACE_TABS, modalFilter, searchQuery),
    [modalFilter, searchQuery]
  );

  const openToolsModal = () => {
    setModalFilter("all");
    setSearchQuery("");
    setIsFullMenuOpen(true);
  };

  return (
    <>
      {/* MAIN WORKSPACE TOOLBAR — CURATED MOST-USED FEATURES ONLY */}
      <div className={`min-h-10 md:h-10 border-b px-2 py-1 md:py-0 flex flex-col md:flex-row md:items-center justify-between gap-1 md:gap-0 shrink-0 z-20 transition-colors w-full relative select-none ${
        isDark ? "border-zinc-800 bg-[#121214] text-white" : "border-slate-200 bg-white text-slate-900"
      }`}>

        {/* Scroll controls & Featured Tabs */}
        <div className="flex-1 min-w-0 flex items-center relative overflow-hidden md:pr-2">

          <button
            type="button"
            onClick={() => handleScroll("left")}
            className={`hidden sm:inline-flex p-1 mr-1 rounded-md border shrink-0 transition-colors cursor-pointer z-10 ${
              isDark ? "border-zinc-800 bg-zinc-900/90 text-zinc-400 hover:text-white" : "border-slate-200 bg-slate-100 text-slate-600 hover:text-slate-900"
            }`}
            title="Scroll Featured Tabs Left"
            aria-label="Scroll Featured Tabs Left"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {/* Featured Category Filter */}
          <div className={`flex items-center gap-1 shrink-0 mr-1.5 border-r pr-1.5 ${
            isDark ? "border-zinc-800" : "border-slate-200"
          }`}>
            <select
              aria-label="Filter Featured Features"
              value={activeCategoryFilter}
              onChange={(e) => setActiveCategoryFilter(e.target.value as any)}
              className={`text-[11px] font-semibold px-2 py-1 rounded border focus:outline-none cursor-pointer transition-colors max-w-[125px] sm:max-w-none ${
                isDark
                  ? "bg-zinc-900 border-zinc-800 text-indigo-300 hover:bg-zinc-800 hover:border-zinc-700"
                  : "bg-slate-100 border-slate-200 text-indigo-700 hover:bg-slate-200"
              }`}
              title="Filter Featured Features"
            >
              {FEATURED_CATEGORY_FILTERS.map((cat) => (
                <option key={cat.id} value={cat.id} className={isDark ? "bg-zinc-900 text-white" : "bg-white text-slate-800"}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Horizontally Scrollable Featured Tabs Row */}
          <div
            ref={scrollContainerRef}
            className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5 pr-1 scroll-smooth"
          >
            {displayedBarTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  type="button"
                  key={tab.id}
                  data-active={isActive ? "true" : "false"}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium tracking-normal transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? "bg-indigo-600 text-white font-semibold shadow-xs"
                      : (isDark
                          ? "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100")
                  }`}
                  title={`${tab.label}: ${tab.description}`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? "text-white" : (isDark ? "text-zinc-400" : "text-slate-500")
                  }`} />
                  <span className="whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}

            {/* Temporary closeable tab when a secondary utility or lab is opened */}
            {activeSecondaryTab && (
              <div className="flex items-center gap-0.5 shrink-0 ml-1 pl-1 border-l border-amber-500/40">
                <button
                  type="button"
                  data-active="true"
                  onClick={() => setActiveTab(activeSecondaryTab.id)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-l-md text-xs font-semibold tracking-normal transition-all cursor-pointer bg-amber-600 text-white shadow-xs"
                  title={`${activeSecondaryTab.label}: ${activeSecondaryTab.description}`}
                >
                  <activeSecondaryTab.icon className="w-3.5 h-3.5 shrink-0 text-white" />
                  <span className="whitespace-nowrap">{activeSecondaryTab.label}</span>
                  <span className="px-1 rounded text-[9px] bg-black/25 text-amber-100 font-bold uppercase">
                    {activeSecondaryTab.tier === "lab" ? "Lab" : "Tool"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("editor")}
                  aria-label={`Close ${activeSecondaryTab.label}`}
                  className="p-1 rounded-r-md bg-amber-700 hover:bg-amber-800 text-white/90 hover:text-white cursor-pointer transition-colors"
                  title={`Close ${activeSecondaryTab.label} (Return to Code Editor)`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleScroll("right")}
            className={`hidden sm:inline-flex p-1 ml-1.5 rounded-md border shrink-0 transition-colors cursor-pointer z-10 ${
              isDark ? "border-zinc-800 bg-zinc-900/90 text-zinc-400 hover:text-white" : "border-slate-200 bg-slate-100 text-slate-600 hover:text-slate-900"
            }`}
            title="Scroll Featured Tabs Right"
            aria-label="Scroll Featured Tabs Right"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {/* Desktop "+ All Tools" Catalog Button */}
          <button
            type="button"
            onClick={openToolsModal}
            className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer shrink-0 ml-1.5 border ${
              isDark
                ? "border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800 hover:border-indigo-500/50"
                : "border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100"
            }`}
            title="Browse All Secondary Tools & Developer Labs"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="whitespace-nowrap">All Tools</span>
            <span className={`text-[10px] font-mono tabular-nums px-1.5 rounded font-bold shrink-0 ${
              isDark ? "bg-zinc-800 text-zinc-300" : "bg-slate-200 text-slate-700"
            }`}>
              {ADDITIONAL_CATALOG_TABS.length}
            </span>
          </button>
        </div>

        {/* Right / Bottom Mobile Action Strip */}
        <div className={`shrink-0 flex items-center justify-between md:justify-end gap-2 md:pl-2 md:border-l pt-1 md:pt-0 border-t md:border-t-0 ${
          isDark ? "border-zinc-800 bg-[#121214]" : "border-slate-200 bg-white"
        }`}>
          {/* Mobile "All Tools" Button */}
          <button
            type="button"
            onClick={openToolsModal}
            className={`md:hidden flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-md text-xs font-semibold transition-all cursor-pointer shrink-0 border ${
              isDark
                ? "border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
                : "border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100"
            }`}
            title="Browse All Secondary Tools & Developer Labs"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="whitespace-nowrap">All Tools</span>
            <span className={`text-[10px] font-mono tabular-nums px-1.5 rounded font-bold shrink-0 ${
              isDark ? "bg-zinc-800 text-zinc-300" : "bg-slate-200 text-slate-700"
            }`}>
              {ADDITIONAL_CATALOG_TABS.length}
            </span>
          </button>

          {/* Runner Launcher Modal Button */}
          <button
            type="button"
            onClick={onOpenRunnerModal}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 md:py-1 min-h-[36px] md:min-h-0 rounded-md text-xs font-medium transition-colors cursor-pointer shrink-0 border ${
              isDark
                ? "text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 border-cyan-500/30"
                : "text-cyan-700 hover:text-cyan-800 hover:bg-cyan-50 border-cyan-200"
            }`}
            title="Open Module Compilers & Code Runners"
          >
            <Cpu className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
            <span className="whitespace-nowrap">Run Modules</span>
          </button>

          {/* Quick stats counter */}
          <div className={`text-[11px] font-mono tabular-nums shrink-0 hidden lg:flex items-center gap-2 ${
            isDark ? "text-zinc-400" : "text-slate-500"
          }`}>
            <span>{filesCount} Files</span>
            <span>•</span>
            <span>{agentActionsCount} Logs</span>
          </div>
        </div>
      </div>

      {/* ALL SECONDARY TOOLS & DEVELOPER LABS CATALOG MODAL */}
      {isFullMenuOpen && createPortal(
        <div
          className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setIsFullMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tools-catalog-title"
        >
          <div
            className={`w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl shadow-2xl border overflow-hidden ${
              isDark ? "bg-[#16161a] border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
              isDark ? "border-zinc-800 bg-[#121214]" : "border-slate-200 bg-slate-50"
            }`}>
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-indigo-600 text-white shrink-0">
                  <LayoutGrid className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 id="tools-catalog-title" className="text-base font-bold tracking-tight">
                      More Tools & Developer Labs
                    </h2>
                    <span className={`text-xs px-2 py-0.5 rounded-md font-mono font-semibold border ${
                      isDark ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/30" : "bg-indigo-50 text-indigo-700 border-indigo-200"
                    }`}>
                      {ADDITIONAL_CATALOG_TABS.length} Tools & Labs
                    </span>
                  </div>
                  <p className={`text-xs mt-0.5 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                    Your {REAL_WORKSPACE_TABS.length} most-used features stay pinned in the main bar. Launch any specialized utility or lab here.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsFullMenuOpen(false)}
                aria-label="Close Tools Catalog"
                className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                  isDark ? "border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white" : "border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900"
                }`}
                title="Close Menu (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input & Category Filters */}
            <div className={`p-4 border-b space-y-3 shrink-0 ${
              isDark ? "border-zinc-800 bg-[#16161a]" : "border-slate-100 bg-white"
            }`}>
              <div className="relative">
                <Search className={`w-4 h-4 absolute left-3.5 top-3 ${isDark ? "text-zinc-400" : "text-slate-400"}`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search all ${WORKSPACE_TABS.length} workspace tools, APIs & developer labs...`}
                  aria-label="Search workspace tools and developer labs"
                  className={`w-full text-xs pl-10 pr-9 py-2.5 rounded-xl border focus:outline-none transition-all ${
                    isDark
                      ? "bg-zinc-900/90 border-zinc-800 text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30"
                      : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30"
                  }`}
                  autoFocus
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search query"
                    className={`absolute right-3 top-2.5 p-0.5 rounded cursor-pointer ${
                      isDark ? "text-zinc-400 hover:text-white" : "text-slate-400 hover:text-slate-800"
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                {MODAL_FILTER_TABS.map((cat) => {
                  const isSelected = modalFilter === cat.id;
                  return (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => setModalFilter(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                        isSelected
                          ? "bg-indigo-600 text-white border-indigo-500"
                          : isDark
                          ? "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700"
                          : "bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Catalog Grid Area */}
            <div className={`p-4 overflow-y-auto flex-1 ${isDark ? "bg-[#141418]" : "bg-slate-50/70"}`}>
              {modalFilteredTabs.length === 0 ? (
                <div className={`py-12 text-center text-xs ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                  No tools match "{searchQuery}". Try clearing your search or switching categories.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {modalFilteredTabs.map((tab) => {
                    const TabIcon = tab.icon;
                    const isActive = activeTab === tab.id;
                    const tierLabel =
                      tab.tier === "featured" ? "Featured" : tab.tier === "lab" ? "Dev Lab" : "Tool";

                    return (
                      <button
                        type="button"
                        key={tab.id}
                        onClick={() => {
                          setActiveTab(tab.id);
                          setIsFullMenuOpen(false);
                        }}
                        className={`p-3 rounded-xl border flex flex-col justify-between transition-all cursor-pointer text-left group min-h-[112px] ${
                          isActive
                            ? (isDark
                                ? "bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500/30"
                                : "bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500/30")
                            : (isDark
                                ? "bg-zinc-900/70 border-zinc-800 hover:border-indigo-500/50 hover:bg-zinc-800/80"
                                : "bg-white border-slate-200 hover:border-indigo-400 hover:bg-slate-50")
                        }`}
                      >
                        <div className="flex items-start gap-2.5 w-full">
                          <div className={`p-2 rounded-lg shrink-0 transition-colors ${
                            isActive
                              ? "bg-indigo-600 text-white"
                              : isDark
                              ? "bg-zinc-800 text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white"
                              : "bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white"
                          }`}>
                            <TabIcon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className={`font-bold text-xs truncate transition-colors ${
                                isDark ? "text-zinc-100 group-hover:text-indigo-300" : "text-slate-900 group-hover:text-indigo-700"
                              }`}>
                                {tab.label}
                              </span>
                              {isActive && (
                                <span className="p-0.5 rounded-full bg-indigo-500 text-white shrink-0" title="Currently Open">
                                  <Check className="w-3 h-3" />
                                </span>
                              )}
                            </div>
                            <span className={`text-[10px] font-mono uppercase tracking-wide block mt-0.5 ${
                              tab.tier === "lab"
                                ? (isDark ? "text-amber-400" : "text-amber-700")
                                : tab.tier === "featured"
                                ? (isDark ? "text-emerald-400" : "text-emerald-700")
                                : (isDark ? "text-zinc-500" : "text-slate-500")
                            }`}>
                              {tierLabel}
                            </span>
                          </div>
                        </div>

                        <p className={`text-[11px] leading-relaxed mt-2 line-clamp-2 ${
                          isDark ? "text-zinc-400" : "text-slate-600"
                        }`}>
                          {tab.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className={`px-5 py-3 border-t flex items-center justify-between text-xs shrink-0 ${
              isDark ? "border-zinc-800 bg-[#121214] text-zinc-400" : "border-slate-200 bg-slate-50 text-slate-600"
            }`}>
              <div className="flex items-center gap-2 min-w-0">
                <span>Active:</span>
                <span className={`font-semibold truncate ${isDark ? "text-indigo-400" : "text-indigo-700"}`}>
                  {WORKSPACE_TABS.find((t) => t.id === activeTab)?.label || activeTab}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline text-[11px] font-mono">
                  Showing {modalFilteredTabs.length} items • Esc to close
                </span>
                <button
                  type="button"
                  onClick={() => setIsFullMenuOpen(false)}
                  className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                    isDark ? "bg-zinc-800 border-zinc-700 text-zinc-200 hover:bg-zinc-700" : "bg-white border-slate-300 text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
});
