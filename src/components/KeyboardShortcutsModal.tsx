import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Search,
  Command,
  FileCode,
  FileText,
  FileSpreadsheet,
  FileJson,
  Code,
  Check,
  Zap,
  Play,
  Download,
  Terminal,
  Sliders,
  Sun,
  Moon,
  X,
  Keyboard,
  ArrowRight,
  Folder,
  Layers,
  Eye,
  Settings,
  Shield,
  HelpCircle
} from "lucide-react";
import { ALL_CATALOG_METADATA } from "../utils/workspaceTabCatalog";

export interface ShortcutItem {
  id: string;
  category: "Files & Navigation" | "Editor & Workspace" | "Tools & Actions" | "Theme & View" | "Dev Tools";
  title: string;
  description: string;
  keys: string[];
  action?: () => void;
}

interface KeyboardShortcutsModalProps {
  files: Array<{ path: string; content: string; language?: string }>;
  selectedFilePath: string;
  onSelectFile: (path: string) => void;
  onSaveActiveFile?: () => void;
  activeTab: string;
  onSelectTab: (tab: any) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onToggleTerminal: () => void;
  onToggleSlidersBar: () => void;
  onRunCode: () => void;
  onDownloadZip: () => void;
  isOpenHelpModal: boolean;
  onCloseHelpModal: () => void;
  isOpenCommandPalette: boolean;
  onCloseCommandPalette: () => void;
  onOpenCommandPalette: () => void;
  onOpenHelpModal: () => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  files,
  selectedFilePath,
  onSelectFile,
  onSaveActiveFile,
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  onToggleTerminal,
  onToggleSlidersBar,
  onRunCode,
  onDownloadZip,
  isOpenHelpModal,
  onCloseHelpModal,
  isOpenCommandPalette,
  onCloseCommandPalette,
  onOpenCommandPalette,
  onOpenHelpModal
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeFilterTab, setActiveFilterTab] = useState<"all" | "files" | "actions">("all");
  const [toastNotification, setToastNotification] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Helper to show a sleek HUD toast notification
  const triggerHudToast = (msg: string) => {
    setToastNotification(msg);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToastNotification(null);
    }, 2200);
  };

  // Define All Global Keyboard Commands
  const shortcutList = useMemo<ShortcutItem[]>(() => [
    {
      id: "quick-open",
      category: "Files & Navigation",
      title: "Quick Open File / Command Palette",
      description: "Search and open any file or execute studio actions instantly",
      keys: ["Ctrl", "P"],
      action: onOpenCommandPalette
    },
    {
      id: "command-palette",
      category: "Files & Navigation",
      title: "Open Command Palette",
      description: "Alternative shortcut to launch command palette",
      keys: ["Ctrl", "K"],
      action: onOpenCommandPalette
    },
    {
      id: "save-file",
      category: "Editor & Workspace",
      title: "Save Active File",
      description: "Save changes to active workspace file & trigger instant build sync",
      keys: ["Ctrl", "S"],
      action: () => {
        if (onSaveActiveFile) onSaveActiveFile();
        triggerHudToast(`⚡ Ctrl+S: Saved file "${selectedFilePath}"`);
      }
    },
    {
      id: "toggle-help",
      category: "Tools & Actions",
      title: "Keyboard Shortcuts Cheat Sheet",
      description: "Toggle this global shortcuts cheat sheet overlay",
      keys: ["Ctrl", "/"],
      action: () => {
        if (isOpenHelpModal) onCloseHelpModal();
        else onOpenHelpModal();
      }
    },
    {
      id: "toggle-terminal",
      category: "Tools & Actions",
      title: "Toggle Terminal Panel",
      description: "Show or hide bottom execution terminal",
      keys: ["Ctrl", "`"],
      action: () => {
        onToggleTerminal();
        triggerHudToast("⚡ Ctrl+`: Toggled Terminal Panel");
      }
    },
    {
      id: "toggle-sliders",
      category: "Theme & View",
      title: "Toggle Border & Layout Sliders",
      description: "Open fine-tuning sliders bar for custom widths & borders",
      keys: ["Ctrl", "B"],
      action: () => {
        onToggleSlidersBar();
        triggerHudToast("⚡ Ctrl+B: Toggled Layout & Border Sliders");
      }
    },
    {
      id: "run-code",
      category: "Tools & Actions",
      title: "Run Active File",
      description: "Execute current file inside sandbox runner console",
      keys: ["Ctrl", "Shift", "R"],
      action: () => {
        onRunCode();
        triggerHudToast(`⚡ Ctrl+Shift+R: Executing ${selectedFilePath}...`);
      }
    },
    {
      id: "toggle-theme",
      category: "Theme & View",
      title: "Toggle Light / Dark Mode",
      description: "Switch application theme aesthetic",
      keys: ["Alt", "T"],
      action: () => {
        onToggleTheme();
        triggerHudToast(`⚡ Alt+T: Theme switched to ${theme === "dark" ? "Light" : "Dark"} Mode`);
      }
    },
    {
      id: "tab-editor",
      category: "Files & Navigation",
      title: "Switch to Code Editor",
      description: "Jump to main IDE code editor tab",
      keys: ["Ctrl", "Shift", "E"],
      action: () => {
        onSelectTab("editor");
        triggerHudToast("⚡ Jumped to Code Editor");
      }
    },
    {
      id: "tab-preview",
      category: "Files & Navigation",
      title: "Switch to Live Preview",
      description: "Jump to browser preview iframe tab",
      keys: ["Ctrl", "Shift", "V"],
      action: () => {
        onSelectTab("preview");
        triggerHudToast("⚡ Jumped to Live Preview");
      }
    },
    {
      id: "tab-docker-studio",
      category: "Dev Tools",
      title: "Open Docker & Dev Container Studio",
      description: "Generate multi-stage Dockerfile, compose & devcontainer specs",
      keys: ["Ctrl", "Alt", "D"],
      action: () => {
        onSelectTab("docker-studio");
        triggerHudToast("🐳 Opened Docker & Dev Container Studio");
      }
    },
    {
      id: "tab-load-benchmark",
      category: "Dev Tools",
      title: "Open Load & Stress Testing Benchmark",
      description: "Real-time API load & stress testing, concurrency runner & k6/autocannon exporter",
      keys: ["Ctrl", "Alt", "L"],
      action: () => {
        onSelectTab("load-benchmark");
        triggerHudToast("🔥 Opened Load & Stress Benchmark");
      }
    },
    {
      id: "tab-seo-studio",
      category: "Dev Tools",
      title: "Open SEO & Social Previews Studio",
      description: "Interactive Google SERP, Twitter Cards & OpenGraph live feed simulator & sitemaps",
      keys: ["Ctrl", "Alt", "U"],
      action: () => {
        onSelectTab("seo-studio");
        triggerHudToast("🌐 Opened SEO & Social Previews Studio");
      }
    },
    {
      id: "tab-git-graph-studio",
      category: "Dev Tools",
      title: "Open Git Graph & Commits Studio",
      description: "Visual branch commit graph tree, conventional commit builder & changelog exporter",
      keys: ["Ctrl", "Alt", "G"],
      action: () => {
        onSelectTab("git-graph-studio");
        triggerHudToast("🌳 Opened Git Graph & Commits Studio");
      }
    },
    {
      id: "tab-json-schema-studio",
      category: "Dev Tools",
      title: "Open JSON Schema & Validator Studio",
      description: "JSON Schema Draft 2020-12 validator, automatic schema inference & mock generator",
      keys: ["Ctrl", "Alt", "K"],
      action: () => {
        onSelectTab("json-schema-studio");
        triggerHudToast("📋 Opened JSON Schema & Validator Studio");
      }
    },
    {
      id: "tab-network-har-studio",
      category: "Dev Tools",
      title: "Open Network HAR & Waterfall Studio",
      description: "HTTP Archive inspector, timing waterfalls, cURL-to-Fetch converter & mock injector",
      keys: ["Ctrl", "Alt", "N"],
      action: () => {
        onSelectTab("network-har-studio");
        triggerHudToast("🌐 Opened Network HAR & Traffic Studio");
      }
    },
    {
      id: "tab-tailwind-tokens-studio",
      category: "Dev Tools",
      title: "Open Tailwind Design Tokens Studio",
      description: "Design system architect, 50-950 shade generator, WCAG contrast auditor & UI sandbox",
      keys: ["Ctrl", "Alt", "T"],
      action: () => {
        onSelectTab("tailwind-tokens-studio");
        triggerHudToast("🎨 Opened Tailwind Design Tokens Studio");
      }
    },
    {
      id: "tab-cicd-architect",
      category: "Dev Tools",
      title: "Open CI/CD & GitHub Actions Architect",
      description: "Pipeline architect, Docker build & Cloud Run deploy with dry-run simulator",
      keys: ["Ctrl", "Alt", "I"],
      action: () => {
        onSelectTab("cicd-architect");
        triggerHudToast("🚀 Opened CI/CD & GitHub Actions Architect");
      }
    },
    {
      id: "tab-jwt-lab",
      category: "Dev Tools",
      title: "Open JWT & Crypto Laboratory",
      description: "JSON Web Token debugger, WebCrypto SHA/HMAC hash suite & AES-GCM cipher",
      keys: ["Ctrl", "Alt", "J"],
      action: () => {
        onSelectTab("jwt-lab");
        triggerHudToast("🔐 Opened JWT & Crypto Lab");
      }
    },
    {
      id: "tab-erd-studio",
      category: "Dev Tools",
      title: "Open Database ERD Architect",
      description: "Entity Relationship Diagram visual modeler, schema scanner & Drizzle ORM generator",
      keys: ["Ctrl", "Alt", "E"],
      action: () => {
        onSelectTab("erd-studio");
        triggerHudToast("🗄️ Opened Database ERD Architect");
      }
    },
    {
      id: "tab-cron-studio",
      category: "Dev Tools",
      title: "Open Cron & Task Scheduler Studio",
      description: "Visual cron expression builder, English translation engine & runner sandbox",
      keys: ["Ctrl", "Alt", "C"],
      action: () => {
        onSelectTab("cron-studio");
        triggerHudToast("⏰ Opened Cron & Task Scheduler Studio");
      }
    },
    {
      id: "tab-openapi-studio",
      category: "Dev Tools",
      title: "Open OpenAPI & Swagger Studio",
      description: "Visual OpenAPI 3.1 architect, endpoint scanner & interactive Swagger test bench",
      keys: ["Ctrl", "Alt", "O"],
      action: () => {
        onSelectTab("openapi-studio");
        triggerHudToast("📄 Opened OpenAPI & Swagger Studio");
      }
    },
    {
      id: "tab-stream-tester",
      category: "Dev Tools",
      title: "Open WebSocket & SSE Stream Studio",
      description: "Live WebSocket and SSE stream inspector, message ledger & mock generator",
      keys: ["Ctrl", "Alt", "W"],
      action: () => {
        onSelectTab("stream-tester");
        triggerHudToast("📡 Opened WebSocket & SSE Stream Studio");
      }
    },
    {
      id: "tab-graphql-studio",
      category: "Dev Tools",
      title: "Open GraphQL Explorer & Playground",
      description: "Test GraphQL queries, mutations, variables & schema introspection",
      keys: ["Ctrl", "Alt", "Q"],
      action: () => {
        onSelectTab("graphql-studio");
        triggerHudToast("🚀 Opened GraphQL Explorer");
      }
    },
    {
      id: "tab-mock-server",
      category: "Dev Tools",
      title: "Open Mock API Server & Webhooks",
      description: "Configure simulated REST endpoints with custom latency & catch webhooks",
      keys: ["Ctrl", "Alt", "M"],
      action: () => {
        onSelectTab("mock-server");
        triggerHudToast("⚡ Opened Mock API Server & Webhook Inspector");
      }
    },
    {
      id: "tab-perf-auditor",
      category: "Dev Tools",
      title: "Open Code & Performance Auditor",
      description: "Run Lighthouse-style performance, security, and quality analysis",
      keys: ["Ctrl", "Alt", "P"],
      action: () => {
        onSelectTab("perf-auditor");
        triggerHudToast("⚡ Opened Performance & Code Auditor");
      }
    },
    {
      id: "tab-api-client",
      category: "Dev Tools",
      title: "Open REST API Client Studio",
      description: "Test HTTP requests with SSRF protection & header presets",
      keys: ["Ctrl", "Alt", "R"],
      action: () => {
        onSelectTab("api-client");
        triggerHudToast("⚡ Opened REST Client Studio");
      }
    },
    {
      id: "tab-sql-studio",
      category: "Dev Tools",
      title: "Open Relational SQL Studio",
      description: "Interactive SQLite & PostgreSQL query sandbox with table visualizer",
      keys: ["Ctrl", "Alt", "S"],
      action: () => {
        onSelectTab("sql-studio");
        triggerHudToast("⚡ Opened Relational SQL Studio");
      }
    },
    {
      id: "tab-code-doctor",
      category: "Dev Tools",
      title: "Open Code Doctor AI",
      description: "Automated codebase scanner & 1-click refactoring engine",
      keys: ["Ctrl", "Alt", "H"],
      action: () => {
        onSelectTab("code-doctor");
        triggerHudToast("🩺 Opened Code Doctor AI");
      }
    },
    {
      id: "tab-diff-inspector",
      category: "Dev Tools",
      title: "Open Git Diff Inspector",
      description: "Side-by-side split visual diff inspector with patch applier",
      keys: ["Ctrl", "Alt", "F"],
      action: () => {
        onSelectTab("diff-inspector");
        triggerHudToast("🔍 Opened Git Diff Inspector");
      }
    },
    {
      id: "tab-regex-playground",
      category: "Dev Tools",
      title: "Open Regex Playground",
      description: "Interactive regular expression tester with capture groups & explanation",
      keys: ["Ctrl", "Alt", "X"],
      action: () => {
        onSelectTab("regex-playground");
        triggerHudToast("⚡ Opened Regex Playground");
      }
    },
    {
      id: "download-zip",
      category: "Tools & Actions",
      title: "Download Project ZIP",
      description: "Export entire project files into a downloadable archive",
      keys: ["Ctrl", "Shift", "D"],
      action: () => {
        onDownloadZip();
        triggerHudToast("⚡ Exporting Project ZIP...");
      }
    }
  ], [
    selectedFilePath,
    theme,
    isOpenHelpModal,
    onOpenCommandPalette,
    onSaveActiveFile,
    onCloseHelpModal,
    onOpenHelpModal,
    onToggleTerminal,
    onToggleSlidersBar,
    onRunCode,
    onToggleTheme,
    onSelectTab,
    onDownloadZip
  ]);

  // Global Keyboard Event Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;

      // 1. Ctrl+S or Cmd+S -> Save File
      if (isCmdOrCtrl && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        const item = shortcutList.find((s) => s.id === "save-file");
        if (item?.action) item.action();
        return;
      }

      // 2. Ctrl+P or Cmd+P or Ctrl+K or Cmd+K -> Command Palette
      if (isCmdOrCtrl && (e.key === "p" || e.key === "P" || e.key === "k" || e.key === "K")) {
        e.preventDefault();
        onOpenCommandPalette();
        return;
      }

      // 3. Ctrl+/ -> Toggle Keyboard Shortcuts Cheat Sheet Modal
      if (isCmdOrCtrl && e.key === "/") {
        e.preventDefault();
        if (isOpenHelpModal) onCloseHelpModal();
        else onOpenHelpModal();
        return;
      }

      // 4. Ctrl+` or Ctrl+~ -> Toggle Terminal
      if (isCmdOrCtrl && (e.key === "`" || e.key === "~")) {
        e.preventDefault();
        onToggleTerminal();
        triggerHudToast("⚡ Ctrl+`: Toggled Terminal Panel");
        return;
      }

      // 5. Ctrl+Shift+L or Cmd+Shift+L -> Toggle Layout Sliders Bar
      if (isCmdOrCtrl && e.shiftKey && (e.key === "l" || e.key === "L")) {
        e.preventDefault();
        onToggleSlidersBar();
        triggerHudToast("⚡ Ctrl+Shift+L: Toggled Layout & Border Sliders");
        return;
      }

      // 6. Ctrl+Shift+R -> Run Active Code
      if (isCmdOrCtrl && e.shiftKey && (e.key === "r" || e.key === "R")) {
        e.preventDefault();
        onRunCode();
        triggerHudToast(`⚡ Ctrl+Shift+R: Executing ${selectedFilePath}...`);
        return;
      }

      // 7. Alt+T -> Toggle Theme
      if (e.altKey && !isCmdOrCtrl && !e.shiftKey && (e.key === "t" || e.key === "T")) {
        e.preventDefault();
        onToggleTheme();
        triggerHudToast(`⚡ Alt+T: Theme switched to ${theme === "dark" ? "Light" : "Dark"} Mode`);
        return;
      }

      // 8. Ctrl+Shift+E -> Code Editor
      if (isCmdOrCtrl && e.shiftKey && (e.key === "e" || e.key === "E")) {
        e.preventDefault();
        onSelectTab("editor");
        triggerHudToast("⚡ Jumped to Code Editor");
        return;
      }

      // 9. Ctrl+Shift+V -> Preview Tab
      if (isCmdOrCtrl && e.shiftKey && (e.key === "v" || e.key === "V")) {
        e.preventDefault();
        onSelectTab("preview");
        triggerHudToast("⚡ Jumped to Live Preview");
        return;
      }

      // 10. Ctrl+Shift+D -> Download Zip
      if (isCmdOrCtrl && e.shiftKey && (e.key === "d" || e.key === "D")) {
        e.preventDefault();
        onDownloadZip();
        triggerHudToast("⚡ Exporting Project ZIP...");
        return;
      }

      // 11. Ctrl+Alt+<key> -> Launch wired Dev Tool
      if (isCmdOrCtrl && e.altKey && !e.shiftKey && e.key.length === 1) {
        const upperKey = e.key.toUpperCase();
        const match = shortcutList.find(
          (s) => s.keys.length === 3 && s.keys[0] === "Ctrl" && s.keys[1] === "Alt" && s.keys[2].toUpperCase() === upperKey
        );
        if (match?.action) {
          e.preventDefault();
          match.action();
          return;
        }
      }

      // 12. Esc -> Close Modals
      if (e.key === "Escape") {
        if (isOpenCommandPalette) onCloseCommandPalette();
        if (isOpenHelpModal) onCloseHelpModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isOpenCommandPalette,
    isOpenHelpModal,
    onCloseCommandPalette,
    onCloseHelpModal,
    onOpenCommandPalette,
    onOpenHelpModal,
    onToggleTerminal,
    onToggleSlidersBar,
    onRunCode,
    onToggleTheme,
    onSelectTab,
    onDownloadZip,
    selectedFilePath,
    theme,
    shortcutList
  ]);

  // Focus input when Command Palette opens
  useEffect(() => {
    if (isOpenCommandPalette) {
      setSearchQuery("");
      setSelectedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpenCommandPalette]);

  // Combined Results for Command Palette (Files + Actions)
  const paletteResults = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();

    // 1. Filtered Files
    const fileItems = files
      .filter((f) => {
        if (activeFilterTab === "actions") return false;
        if (!query) return true;
        return f.path.toLowerCase().includes(query);
      })
      .map((f) => ({
        type: "file" as const,
        id: `file-${f.path}`,
        title: f.path,
        subtitle: `${f.content.split("\n").length} lines • ${f.content.length} chars`,
        icon: getFileIcon(f.path),
        action: () => {
          onSelectFile(f.path);
          onCloseCommandPalette();
          triggerHudToast(`Opened file: ${f.path}`);
        }
      }));

    // 2. Filtered Actions & Workspace Tools
    const actionItems = shortcutList
      .filter((s) => {
        if (activeFilterTab === "files") return false;
        if (!query) return true;
        return (
          s.title.toLowerCase().includes(query) ||
          s.description.toLowerCase().includes(query) ||
          s.category.toLowerCase().includes(query)
        );
      })
      .map((s) => ({
        type: "action" as const,
        id: s.id,
        title: s.title,
        subtitle: `${s.category} — ${s.description}`,
        keys: s.keys,
        icon: <Zap className="w-4 h-4 text-amber-400" />,
        action: () => {
          if (s.action) s.action();
          onCloseCommandPalette();
        }
      }));

    const coveredTabIds = new Set(
      shortcutList
        .filter((s) => s.id.startsWith("tab-"))
        .map((s) => s.id.replace(/^tab-/, ""))
    );

    const catalogItems = ALL_CATALOG_METADATA
      .filter((t) => {
        if (activeFilterTab === "files") return false;
        if (coveredTabIds.has(t.id)) return false;
        if (!query) return t.tier === "featured";
        return (
          t.label.toLowerCase().includes(query) ||
          t.description.toLowerCase().includes(query) ||
          t.id.toLowerCase().includes(query)
        );
      })
      .map((t) => ({
        type: "action" as const,
        id: `catalog-${t.id}`,
        title: `Open ${t.label}`,
        subtitle: `${t.tier === "featured" ? "Featured" : t.tier === "lab" ? "Dev Lab" : "Tool"} — ${t.description}`,
        keys: [] as string[],
        icon: <Layers className="w-4 h-4 text-sky-400" />,
        action: () => {
          onSelectTab(t.id);
          triggerHudToast(`Opened ${t.label}`);
          onCloseCommandPalette();
        }
      }));

    return [...fileItems, ...actionItems, ...catalogItems];
  }, [files, searchQuery, activeFilterTab, shortcutList, onSelectFile, onCloseCommandPalette, onSelectTab]);

  // Handle Keyboard Navigation inside Command Palette (ArrowUp, ArrowDown, Enter)
  const handlePaletteKeyDown = (e: React.KeyboardEvent) => {
    if (paletteResults.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % paletteResults.length);
      scrollItemIntoView(selectedIndex + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + paletteResults.length) % paletteResults.length);
      scrollItemIntoView(selectedIndex - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = paletteResults[selectedIndex];
      if (target) {
        target.action();
      }
    }
  };

  const scrollItemIntoView = (index: number) => {
    if (!listRef.current) return;
    const children = listRef.current.querySelectorAll(".palette-item");
    if (children[index]) {
      children[index].scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  };

  function getFileIcon(filename: string) {
    const ext = filename.split(".").pop()?.toLowerCase();
    if (ext === "tsx" || ext === "ts" || ext === "jsx" || ext === "js") {
      return <FileCode className="w-4 h-4 text-sky-400" />;
    }
    if (ext === "json") {
      return <FileJson className="w-4 h-4 text-amber-400" />;
    }
    if (ext === "html") {
      return <Code className="w-4 h-4 text-rose-400" />;
    }
    if (ext === "css") {
      return <FileSpreadsheet className="w-4 h-4 text-cyan-400" />;
    }
    return <FileText className="w-4 h-4 text-slate-400" />;
  }

  return (
    <>
      {/* 1. Sleek HUD Toast Notification Banner */}
      {toastNotification && (
        <div className="fixed top-16 right-6 z-50 transition-all">
          <div className="px-4 py-2.5 rounded-xl bg-zinc-900/95 backdrop-blur-md border border-zinc-700 text-white shadow-xl flex items-center gap-2.5 text-xs font-semibold font-mono">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{toastNotification}</span>
          </div>
        </div>
      )}

      {/* 2. Command Palette (Ctrl+P / Ctrl+K) Modal */}
      {isOpenCommandPalette && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Developer Command Palette"
          onClick={onCloseCommandPalette}
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/70 backdrop-blur-md animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden transition-all ${
              theme === "dark"
                ? "bg-[#121216] border-zinc-800 text-white"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            {/* Search Input Box */}
            <div className={`p-4 border-b flex items-center gap-3 ${theme === "dark" ? "border-zinc-800/70" : "border-slate-200"}`}>
              <Search className="w-5 h-5 text-blue-500 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={handlePaletteKeyDown}
                placeholder="Search files or run developer actions (e.g. App.tsx, Run, Save)..."
                className={`w-full bg-transparent border-none text-sm focus:outline-none font-mono ${
                  theme === "dark" ? "text-white placeholder-zinc-500" : "text-slate-900 placeholder-slate-400"
                }`}
              />
              <button
                onClick={onCloseCommandPalette}
                aria-label="Close Command Palette"
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  theme === "dark" ? "hover:bg-zinc-800 text-zinc-400 hover:text-white" : "hover:bg-slate-100 text-slate-500 hover:text-slate-900"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Filter Tabs */}
            <div className={`px-4 py-2 border-b flex items-center justify-between text-xs ${
              theme === "dark" ? "border-zinc-800/50 bg-zinc-900/40" : "border-slate-200 bg-slate-50"
            }`}>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveFilterTab("all")}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    activeFilterTab === "all"
                      ? (theme === "dark" ? "bg-zinc-100 text-zinc-950" : "bg-slate-900 text-white")
                      : (theme === "dark" ? "text-zinc-400 hover:text-white" : "text-slate-600 hover:text-slate-900")
                  }`}
                >
                  All ({paletteResults.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilterTab("files")}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    activeFilterTab === "files"
                      ? (theme === "dark" ? "bg-zinc-100 text-zinc-950" : "bg-slate-900 text-white")
                      : (theme === "dark" ? "text-zinc-400 hover:text-white" : "text-slate-600 hover:text-slate-900")
                  }`}
                >
                  Files ({files.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilterTab("actions")}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    activeFilterTab === "actions"
                      ? (theme === "dark" ? "bg-zinc-100 text-zinc-950" : "bg-slate-900 text-white")
                      : (theme === "dark" ? "text-zinc-400 hover:text-white" : "text-slate-600 hover:text-slate-900")
                  }`}
                >
                  Actions ({shortcutList.length})
                </button>
              </div>

              <div className={`hidden sm:flex items-center gap-2 text-[10px] font-mono ${
                theme === "dark" ? "text-zinc-400" : "text-slate-500"
              }`}>
                <span>↑↓ navigate</span>
                <span>↵ select</span>
                <span>esc close</span>
              </div>
            </div>

            {/* Results List */}
            <div ref={listRef} className="max-h-96 overflow-y-auto p-2 space-y-1">
              {paletteResults.length === 0 ? (
                <div className={`p-8 text-center text-xs font-mono ${
                  theme === "dark" ? "text-zinc-400" : "text-slate-500"
                }`}>
                  No files or actions match "{searchQuery}"
                </div>
              ) : (
                paletteResults.map((item, idx) => {
                  const isSelected = idx === selectedIndex;
                  return (
                    <div
                      key={item.id}
                      onClick={() => item.action()}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`palette-item p-3 rounded-lg flex items-center justify-between cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-blue-600 text-white"
                          : theme === "dark"
                          ? "hover:bg-zinc-800/80 text-zinc-200"
                          : "hover:bg-slate-100 text-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`p-2 rounded-lg shrink-0 ${
                            isSelected
                              ? "bg-white/20 text-white"
                              : theme === "dark"
                              ? "bg-zinc-800 text-sky-400"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {item.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold font-mono flex items-center gap-2 truncate">
                            {item.title}
                            {item.type === "file" && item.title === selectedFilePath && (
                              <span className={`px-1.5 py-0.2 text-[9px] rounded font-bold ${
                                isSelected
                                  ? "bg-white/20 text-white"
                                  : theme === "dark"
                                  ? "bg-emerald-500/20 text-emerald-300"
                                  : "bg-emerald-100 text-emerald-700"
                              }`}>
                                ACTIVE
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-[11px] truncate ${
                              isSelected ? "text-blue-100" : (theme === "dark" ? "text-zinc-400" : "text-slate-600")
                            }`}
                          >
                            {item.subtitle}
                          </div>
                        </div>
                      </div>

                      {item.type === "action" && item.keys && (
                        <div className="hidden sm:flex items-center gap-1 shrink-0 ml-2">
                          {item.keys.map((k) => (
                            <kbd
                              key={k}
                              className={`px-2 py-0.5 text-[10px] font-mono rounded font-bold border ${
                                isSelected
                                  ? "bg-blue-700 border-blue-500 text-white"
                                  : theme === "dark"
                                  ? "bg-zinc-800 border-zinc-700 text-zinc-300"
                                  : "bg-slate-100 border-slate-300 text-slate-700"
                              }`}
                            >
                              {k}
                            </kbd>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Tip */}
            <div className={`px-4 py-2.5 border-t flex items-center justify-between text-[11px] font-mono ${
              theme === "dark"
                ? "bg-zinc-900/60 border-zinc-800/60 text-zinc-400"
                : "bg-slate-50 border-slate-200 text-slate-600"
            }`}>
              <span className="flex items-center gap-1.5">
                <Command className="w-3.5 h-3.5 text-blue-500" /> Quick Developer Command Palette
              </span>
              <button
                type="button"
                onClick={() => {
                  onCloseCommandPalette();
                  onOpenHelpModal();
                }}
                className={`underline cursor-pointer flex items-center gap-1 ${
                  theme === "dark" ? "hover:text-white" : "hover:text-slate-900"
                }`}
              >
                View Cheat Sheet (Ctrl+/)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Keyboard Shortcuts Cheat Sheet Overlay Modal (Ctrl+/) */}
      {isOpenHelpModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Developer Keyboard Shortcuts"
          onClick={onCloseHelpModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-3xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[85vh] transition-all ${
              theme === "dark"
                ? "bg-[#141418] border-zinc-800 text-white"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            {/* Modal Header */}
            <div className={`p-5 border-b flex items-center justify-between gap-3 ${
              theme === "dark" ? "border-zinc-800/70 bg-zinc-900/50" : "border-slate-200 bg-slate-50"
            }`}>
              <div className="flex items-center gap-3 min-w-0">
                <div className={`p-2 rounded-lg border shrink-0 ${
                  theme === "dark" ? "bg-zinc-800 border-zinc-700 text-zinc-100" : "bg-slate-900 border-slate-900 text-white"
                }`}>
                  <Keyboard className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold tracking-tight flex flex-wrap items-center gap-2">
                    <span>Developer Keyboard Shortcuts</span>
                    <span className={`px-2 py-0.5 text-[10px] rounded border font-semibold font-mono ${
                      theme === "dark"
                        ? "bg-zinc-800 text-zinc-300 border-zinc-700"
                        : "bg-slate-100 text-slate-700 border-slate-200"
                    }`}>
                      {shortcutList.length} Shortcuts Wired
                    </span>
                  </h2>
                  <p className={`text-xs ${theme === "dark" ? "text-zinc-400" : "text-slate-600"}`}>
                    Keyboard navigation, command palette & save triggers.
                  </p>
                </div>
              </div>

              <button
                onClick={onCloseHelpModal}
                aria-label="Close Keyboard Shortcuts Modal"
                className={`p-2 rounded-lg cursor-pointer transition-colors shrink-0 ${
                  theme === "dark"
                    ? "bg-zinc-800/80 hover:bg-zinc-700 text-zinc-400 hover:text-white"
                    : "bg-slate-200/70 hover:bg-slate-300 text-slate-600 hover:text-slate-900"
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Categorized List */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              {(
                [
                  "Files & Navigation",
                  "Dev Tools",
                  "Editor & Workspace",
                  "Tools & Actions",
                  "Theme & View"
                ] as const
              ).map((category) => {
                const categoryShortcuts = shortcutList.filter((s) => s.category === category);
                if (categoryShortcuts.length === 0) return null;

                return (
                  <div key={category} className="space-y-3">
                    <h3 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b pb-1.5 ${
                      theme === "dark" ? "text-sky-400 border-zinc-800/50" : "text-slate-800 border-slate-200"
                    }`}>
                      <Zap className="w-3.5 h-3.5" /> {category}
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {categoryShortcuts.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => {
                            if (item.action) {
                              onCloseHelpModal();
                              item.action();
                            }
                          }}
                          className={`p-3 rounded-xl border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            theme === "dark"
                              ? "bg-zinc-900/60 border-zinc-800/70 hover:border-blue-500/40"
                              : "bg-slate-50 border-slate-200 hover:border-blue-400"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className={`text-xs font-bold font-mono truncate ${
                              theme === "dark" ? "text-zinc-200" : "text-slate-900"
                            }`}>
                              {item.title}
                            </div>
                            <div className={`text-[11px] line-clamp-2 ${
                              theme === "dark" ? "text-zinc-400" : "text-slate-600"
                            }`}>
                              {item.description}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 ml-2">
                            {item.keys.map((k) => (
                              <kbd
                                key={k}
                                className={`px-2 py-1 text-[11px] font-mono font-bold rounded-lg border ${
                                  theme === "dark"
                                    ? "bg-zinc-800 border-zinc-700 text-sky-300"
                                    : "bg-white border-slate-300 text-slate-800"
                                }`}
                              >
                                {k}
                              </kbd>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer with Quick Button to Launch Command Palette */}
            <div className={`p-4 border-t flex flex-wrap items-center justify-between gap-3 text-xs ${
              theme === "dark" ? "border-zinc-800/60 bg-zinc-900/40" : "border-slate-200 bg-slate-50"
            }`}>
              <span className={`font-mono ${theme === "dark" ? "text-zinc-400" : "text-slate-600"}`}>
                Press <kbd className={`px-2 py-0.5 border rounded font-bold ${
                  theme === "dark" ? "bg-zinc-800 border-zinc-700 text-sky-400" : "bg-white border-slate-300 text-slate-800"
                }`}>Esc</kbd> anytime to dismiss overlays.
              </span>

              <button
                type="button"
                onClick={() => {
                  onCloseHelpModal();
                  onOpenCommandPalette();
                }}
                className={`px-4 py-2 rounded-lg font-semibold text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                  theme === "dark" ? "bg-zinc-100 hover:bg-white text-zinc-950" : "bg-slate-900 hover:bg-slate-800 text-white"
                }`}
              >
                <Command className="w-4 h-4" /> Open Command Palette (Ctrl+P)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
