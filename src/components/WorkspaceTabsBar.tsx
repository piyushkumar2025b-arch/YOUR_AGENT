import React, { memo, useRef, useEffect, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Code2,
  Globe,
  Cpu,
  Sliders,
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
  Wrench,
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
  skills: Sliders,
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
  "deep-research": Compass,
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
  drums: Layers
};

function attachIcons(list: TabMetadata[]): TabItem[] {
  return list.map((item) => ({
    ...item,
    icon: TAB_ICON_MAP[item.id] || Wrench
  }));
}

export const REAL_WORKSPACE_TABS: TabItem[] = attachIcons(FEATURED_TAB_METADATA);
export const SECONDARY_TOOLS_TABS: TabItem[] = attachIcons(SECONDARY_TOOL_METADATA);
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
      const scrollOffset = direction === "left" ? -260 : 260;
      scrollContainerRef.current.scrollBy({ left: scrollOffset, behavior: "smooth" });
    }
  };

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const activeEl = container.querySelector('[data-active="true"]') as HTMLElement | null;
    if (!activeEl) return;
    const elLeft = activeEl.offsetLeft;
    const elRight = elLeft + activeEl.offsetWidth;
    const viewLeft = container.scrollLeft;
    const viewRight = viewLeft + container.clientWidth;
    if (elLeft < viewLeft) {
      container.scrollLeft = Math.max(0, elLeft - 12);
    } else if (elRight > viewRight) {
      container.scrollLeft = elRight - container.clientWidth + 12;
    }
  }, [activeTab, activeCategoryFilter]);

  const displayedBarTabs = useMemo(
    () => filterFeaturedTabs(REAL_WORKSPACE_TABS, activeCategoryFilter),
    [activeCategoryFilter]
  );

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
      {/* SINGLE-ROW WORKSPACE TOOLBAR (36px height on both mobile & desktop) */}
      <div
        data-testid="workspace-tabs-bar"
        className={`h-9 border-b px-2 flex flex-row items-center justify-between gap-1.5 shrink-0 z-20 transition-colors w-full relative select-none ${
          isDark ? "border-zinc-800 bg-[#121214] text-white" : "border-slate-200 bg-white text-slate-900"
        }`}
      >
        {/* Left & Center: Scroll Controls, Filter, Featured Tabs */}
        <div className="flex-1 min-w-0 flex items-center relative overflow-hidden">
          <button
            type="button"
            onClick={() => handleScroll("left")}
            className={`hidden sm:inline-flex p-1 mr-1 rounded-md shrink-0 transition-colors cursor-pointer ${
              isDark
                ? "text-zinc-400 hover:text-white hover:bg-zinc-800"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            }`}
            title="Scroll Tabs Left"
            aria-label="Scroll Tabs Left"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div className={`hidden sm:flex items-center shrink-0 mr-1.5 border-r pr-1.5 ${
            isDark ? "border-zinc-800" : "border-slate-200"
          }`}>
            <select
              aria-label="Filter Featured Tabs"
              value={activeCategoryFilter}
              onChange={(e) => setActiveCategoryFilter(e.target.value as any)}
              className={`text-[11px] font-medium px-2 py-0.5 rounded-md focus:outline-none cursor-pointer transition-colors bg-transparent ${
                isDark
                  ? "text-zinc-300 hover:bg-zinc-800"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
              title="Filter Workspace Tabs"
            >
              {FEATURED_CATEGORY_FILTERS.map((cat) => (
                <option key={cat.id} value={cat.id} className={isDark ? "bg-zinc-900 text-white" : "bg-white text-slate-800"}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex-1 min-w-0 flex items-center">
            <div
              ref={scrollContainerRef}
              className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto no-scrollbar pr-4 sm:pr-1 scroll-smooth"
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
                    className={`h-9 flex items-center gap-1.5 px-2.5 text-xs font-medium transition-colors cursor-pointer shrink-0 border-b-2 ${
                      isActive
                        ? isDark
                          ? "border-zinc-100 text-white font-semibold"
                          : "border-slate-900 text-slate-950 font-semibold"
                        : isDark
                        ? "border-transparent text-zinc-400 hover:text-zinc-100"
                        : "border-transparent text-slate-500 hover:text-slate-900"
                    }`}
                    title={`${tab.label}: ${tab.description}`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${
                      isActive
                        ? isDark ? "text-zinc-100" : "text-slate-900"
                        : isDark ? "text-zinc-500" : "text-slate-400"
                    }`} />
                    <span className="whitespace-nowrap">{tab.label}</span>
                  </button>
                );
              })}

              {activeSecondaryTab && (
                <div
                  data-active="true"
                  className={`h-9 flex items-center text-xs font-semibold shrink-0 ml-1 border-b-2 border-blue-500 ${
                    isDark ? "text-zinc-100 bg-zinc-800/40" : "text-slate-900 bg-slate-100/80"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveTab(activeSecondaryTab.id)}
                    className="flex items-center gap-1.5 px-2.5 h-full cursor-pointer transition-colors"
                    title={`${activeSecondaryTab.label}: ${activeSecondaryTab.description}`}
                  >
                    <activeSecondaryTab.icon className="w-3.5 h-3.5 shrink-0 text-blue-500" />
                    <span className="whitespace-nowrap">{activeSecondaryTab.label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("editor")}
                    aria-label={`Close ${activeSecondaryTab.label}`}
                    className={`px-1.5 h-full cursor-pointer transition-colors ${
                      isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-700/60" : "text-slate-500 hover:text-slate-900 hover:bg-slate-200/70"
                    }`}
                    title={`Close ${activeSecondaryTab.label}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
            <div
              aria-hidden="true"
              className={`pointer-events-none sm:hidden absolute right-0 top-0 bottom-0 w-5 bg-gradient-to-l to-transparent ${
                isDark ? "from-[#121214]" : "from-white"
              }`}
            />
          </div>

          <button
            type="button"
            onClick={() => handleScroll("right")}
            className={`hidden sm:inline-flex p-1 ml-1 rounded-md shrink-0 transition-colors cursor-pointer ${
              isDark
                ? "text-zinc-400 hover:text-white hover:bg-zinc-800"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            }`}
            title="Scroll Tabs Right"
            aria-label="Scroll Tabs Right"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Single-Row Catalog, Modules & Stats */}
        <div className={`shrink-0 flex items-center gap-1 pl-1.5 border-l ${
          isDark ? "border-zinc-800" : "border-slate-200"
        }`}>
          <button
            type="button"
            onClick={openToolsModal}
            aria-label={`All Tools (${ADDITIONAL_CATALOG_TABS.length})`}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer shrink-0 ${
              isDark
                ? "text-zinc-200 hover:bg-zinc-800"
                : "text-slate-800 hover:bg-slate-100"
            }`}
            title="Browse All Secondary Tools & Developer Labs"
          >
            <LayoutGrid className={`w-3.5 h-3.5 shrink-0 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
            <span className="hidden sm:inline whitespace-nowrap">All Tools</span>
            <span className="sm:hidden whitespace-nowrap">Tools</span>
            <span className={`text-[10px] font-mono tabular-figures px-1 rounded font-semibold shrink-0 ${
              isDark ? "bg-zinc-800 text-zinc-400" : "bg-slate-200 text-slate-700"
            }`}>
              {ADDITIONAL_CATALOG_TABS.length}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenRunnerModal}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer shrink-0 ${
              isDark
                ? "text-zinc-300 hover:text-white hover:bg-zinc-800"
                : "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
            }`}
            title="Open Module Compilers & Code Runners"
          >
            <Cpu className={`w-3.5 h-3.5 shrink-0 ${isDark ? "text-zinc-400" : "text-slate-500"}`} />
            <span className="hidden md:inline whitespace-nowrap">Modules</span>
          </button>

          <div className={`text-[11px] font-mono tabular-figures shrink-0 hidden 2xl:flex items-center gap-2 pl-1 ${
            isDark ? "text-zinc-500" : "text-slate-500"
          }`}>
            <span>{filesCount} {filesCount === 1 ? "File" : "Files"}</span>
            <span>•</span>
            <span>{agentActionsCount} {agentActionsCount === 1 ? "Log" : "Logs"}</span>
          </div>
        </div>
      </div>

      {/* ALL SECONDARY TOOLS & DEVELOPER LABS CATALOG MODAL */}
      {isFullMenuOpen && createPortal(
        <div
          className="fixed inset-0 z-[95] bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setIsFullMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tools-catalog-title"
        >
          <div
            className={`w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl shadow-2xl border overflow-hidden ${
              isDark ? "bg-[#16161a] border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
              isDark ? "border-zinc-800 bg-[#121214]" : "border-slate-200 bg-slate-50"
            }`}>
              <div className="flex items-center gap-3 min-w-0">
                <div className={`p-2 rounded-xl shrink-0 ${
                  isDark ? "bg-zinc-800 border border-zinc-700 text-zinc-100" : "bg-slate-900 text-white"
                }`}>
                  <LayoutGrid className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 id="tools-catalog-title" className="text-sm sm:text-base font-bold tracking-tight">
                      Tools & Developer Labs
                    </h2>
                    <span className={`text-[11px] px-2 py-0.5 rounded-md font-mono font-medium tabular-figures border ${
                      isDark ? "bg-zinc-900 text-zinc-300 border-zinc-800" : "bg-white text-slate-700 border-slate-200"
                    }`}>
                      {ADDITIONAL_CATALOG_TABS.length} modules
                    </span>
                  </div>
                  <p className={`text-xs mt-0.5 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                    Your {REAL_WORKSPACE_TABS.length} primary tabs remain pinned above. Launch specialized utilities here.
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
                title="Close (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`p-4 border-b space-y-3 shrink-0 ${
              isDark ? "border-zinc-800 bg-[#16161a]" : "border-slate-100 bg-white"
            }`}>
              <div className="relative">
                <Search className={`w-4 h-4 absolute left-3.5 top-3 ${isDark ? "text-zinc-400" : "text-slate-400"}`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search all ${WORKSPACE_TABS.length} workspace tools & developer labs...`}
                  aria-label="Search workspace tools and developer labs"
                  className={`w-full text-xs pl-10 pr-9 py-2.5 rounded-xl border focus:outline-none transition-colors ${
                    isDark
                      ? "bg-zinc-900 border-zinc-800 text-zinc-100 placeholder-zinc-500 focus:border-blue-500"
                      : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500"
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

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {MODAL_FILTER_TABS.map((cat) => {
                  const isSelected = modalFilter === cat.id;
                  return (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => setModalFilter(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                        isSelected
                          ? isDark
                            ? "bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold"
                            : "bg-slate-900 text-white border-slate-900 font-semibold"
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

            <div className={`p-4 overflow-y-auto flex-1 ${isDark ? "bg-[#121215]" : "bg-slate-50"}`}>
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
                        className={`p-3.5 rounded-xl border flex flex-col justify-between transition-colors cursor-pointer text-left group min-h-[104px] ${
                          isActive
                            ? isDark
                              ? "bg-blue-950/25 border-blue-500"
                              : "bg-blue-50 border-blue-600"
                            : isDark
                            ? "bg-zinc-900/70 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900"
                            : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
                        }`}
                      >
                        <div className="flex items-start gap-2.5 w-full">
                          <div className={`p-2 rounded-lg shrink-0 transition-colors ${
                            isActive
                              ? "bg-blue-600 text-white"
                              : isDark
                              ? "bg-zinc-800 text-zinc-300 group-hover:bg-zinc-700 group-hover:text-white"
                              : "bg-slate-100 text-slate-700 group-hover:bg-slate-900 group-hover:text-white"
                          }`}>
                            <TabIcon className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1.5">
                              <span className={`font-semibold text-xs truncate ${
                                isDark ? "text-zinc-100" : "text-slate-900"
                              }`}>
                                {tab.label}
                              </span>
                              {isActive && (
                                <Check className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                              )}
                            </div>
                            <span className={`text-[11px] block mt-0.5 ${
                              tab.tier === "lab"
                                ? isDark ? "text-amber-400" : "text-amber-700"
                                : tab.tier === "featured"
                                ? isDark ? "text-emerald-400" : "text-emerald-700"
                                : isDark ? "text-zinc-500" : "text-slate-500"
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

            <div className={`px-5 py-3 border-t flex items-center justify-between text-xs shrink-0 ${
              isDark ? "border-zinc-800 bg-[#121214] text-zinc-400" : "border-slate-200 bg-slate-50 text-slate-600"
            }`}>
              <div className="flex items-center gap-2 min-w-0">
                <span>Active:</span>
                <span className={`font-semibold truncate ${isDark ? "text-zinc-200" : "text-slate-900"}`}>
                  {WORKSPACE_TABS.find((t) => t.id === activeTab)?.label || activeTab}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="hidden sm:inline text-[11px] font-mono tabular-figures">
                  {modalFilteredTabs.length} items • Esc to close
                </span>
                <button
                  type="button"
                  onClick={() => setIsFullMenuOpen(false)}
                  className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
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
