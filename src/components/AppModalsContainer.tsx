import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Code2,
  FileText,
  Globe,
  Check,
  RefreshCw,
  AlertTriangle,
  Edit3,
  Music,
  SkipBack,
  SkipForward,
  Pause,
  Play,
  StopCircle,
  Lock,
  ShieldCheck
} from "lucide-react";
import { VirtualFile } from "../types";
import { TouchFXOverlay } from "./TouchFXOverlay";
import { ErrorNotificationToast } from "./ErrorNotificationToast";
import { safeLazy } from "../utils/lazyRetry";
import { SystemErrorLogCenterModal } from "./SystemErrorLogCenterModal";
import { SystemSecurityShieldModal } from "./SystemSecurityShieldModal";

const MathPlotterModal = safeLazy(() => import("./MathPlotterModal"), "MathPlotterModal");
const RunnerModulesModal = safeLazy(() => import("./RunnerModulesModal"), "RunnerModulesModal");
const CodeRunnerModal = safeLazy(() => import("./CodeRunnerModal"), "CodeRunnerModal");
const KeyboardShortcutsModal = safeLazy(() => import("./KeyboardShortcutsModal"), "KeyboardShortcutsModal");
const ApiHealthDashboardModal = safeLazy(() => import("./ApiHealthDashboardModal"), "ApiHealthDashboardModal");
const ThemeSelectorModal = safeLazy(() => import("./ThemeSelectorModal"), "ThemeSelectorModal");
const GoogleWorkspaceModal = safeLazy(() => import("./GoogleWorkspaceModal"), "GoogleWorkspaceModal");

interface AppModalsContainerProps {
  theme: "light" | "dark" | string;
  themePreset?: string;
  currentUserId?: string;
  showGoogleServicesModal?: boolean;
  setShowGoogleServicesModal?: (show: boolean) => void;
  handleCreateFile?: (filePath: string, content: string) => void;
  showGoToLineModal: boolean;
  setShowGoToLineModal: (show: boolean) => void;
  gotoLineInput: string;
  setGotoLineInput: (val: string) => void;
  jumpToLine: (line: number) => void;
  activeFile: VirtualFile | undefined;
  showLanguagePickerModal: boolean;
  setShowLanguagePickerModal: (show: boolean) => void;
  selectedFilePath: string;
  handleChangeFileLanguage: (lang: string) => void;
  showVSCodeProModal: boolean;
  setShowVSCodeProModal: (show: boolean) => void;
  files: VirtualFile[];
  handleFormatCode: () => void;
  showDocStatsModal: boolean;
  setShowDocStatsModal: (show: boolean) => void;
  fileEncoding: string;
  indentType: string;
  indentSize: number;
  showEncodingPickerModal: boolean;
  setShowEncodingPickerModal: (show: boolean) => void;
  setFileEncoding: (enc: string) => void;
  addAgentAction: (type: any, message: string, path?: string) => void;
  showDriveModal: boolean;
  setShowDriveModal: (show: boolean) => void;
  isDriveUploading: boolean;
  driveUploadProgress: string;
  driveUploadLink: string | null;
  deleteConfirmTarget: { type: "file" | "folder"; path: string } | null;
  setDeleteConfirmTarget: (target: { type: "file" | "folder"; path: string } | null) => void;
  handleDeleteFile: (path: string) => void;
  handleDeleteFolder: (path: string) => void;
  renamingPath: { type: "file" | "folder"; path: string } | null;
  setRenamingPath: (target: { type: "file" | "folder"; path: string } | null) => void;
  renameInputValue: string;
  setRenameInputValue: (val: string) => void;
  handleRenameFile: (oldPath: string, newPath: string) => void;
  handleRenameFolder: (oldPath: string, newPath: string) => void;
  isMathPlotterOpen: boolean;
  setIsMathPlotterOpen: (open: boolean) => void;
  isMusicPlaying: boolean;
  activeTab: string;
  currentTrackIndex: number | null;
  musicTracks: any[];
  handlePrevTrack: () => void;
  handleTogglePlay: () => void;
  handleNextTrack: () => void;
  setActiveTab: (tab: string) => void;
  handleForceStopMusic: () => void;
  isRunnerModalOpen: boolean;
  setIsRunnerModalOpen: (open: boolean) => void;
  isCodeRunnerOpen: boolean;
  setIsCodeRunnerOpen: (open: boolean) => void;
  apiKey: string;
  selectedModel: string;
  setSelectedModel: (model: string) => void;
  setSelectedFilePath: (path: string) => void;
  setShowSlidersBar: React.Dispatch<React.SetStateAction<boolean>>;
  setShowTerminal: React.Dispatch<React.SetStateAction<boolean>>;
  handleDownloadZip: () => void;
  isShortcutsHelpOpen: boolean;
  setIsShortcutsHelpOpen: (open: boolean) => void;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (open: boolean) => void;
  setTheme: React.Dispatch<React.SetStateAction<any>>;
  rightClickToast: boolean;
  setRightClickToast: (show: boolean) => void;
  isSecurityShieldOpen: boolean;
  setIsSecurityShieldOpen: (open: boolean) => void;
  isErrorLogCenterOpen: boolean;
  setIsErrorLogCenterOpen: (open: boolean) => void;
  isApiDashboardOpen: boolean;
  setIsApiDashboardOpen: (open: boolean) => void;
  isThemeSelectorOpen: boolean;
  setIsThemeSelectorOpen: (open: boolean) => void;
}

const ModalLoadingFallback: React.FC<{ label: string; onClose: () => void }> = ({ label, onClose }) => {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Loading ${label}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-2xl px-6 py-4 shadow-2xl flex items-center gap-3 text-xs font-medium">
        <RefreshCw className="w-4 h-4 text-sky-400 animate-spin" />
        <span>Loading {label}...</span>
      </div>
    </div>
  );
};

export const AppModalsContainer: React.FC<AppModalsContainerProps> = React.memo(({
  theme,
  themePreset,
  currentUserId = "guest",
  showGoToLineModal,
  setShowGoToLineModal,
  gotoLineInput,
  setGotoLineInput,
  jumpToLine,
  activeFile,
  showLanguagePickerModal,
  setShowLanguagePickerModal,
  selectedFilePath,
  handleChangeFileLanguage,
  showVSCodeProModal,
  setShowVSCodeProModal,
  files,
  handleFormatCode,
  showDocStatsModal,
  setShowDocStatsModal,
  fileEncoding,
  indentType,
  indentSize,
  showEncodingPickerModal,
  setShowEncodingPickerModal,
  setFileEncoding,
  addAgentAction,
  showDriveModal,
  setShowDriveModal,
  isDriveUploading,
  driveUploadProgress,
  driveUploadLink,
  deleteConfirmTarget,
  setDeleteConfirmTarget,
  handleDeleteFile,
  handleDeleteFolder,
  renamingPath,
  setRenamingPath,
  renameInputValue,
  setRenameInputValue,
  handleRenameFile,
  handleRenameFolder,
  isMathPlotterOpen,
  setIsMathPlotterOpen,
  isMusicPlaying,
  activeTab,
  currentTrackIndex,
  musicTracks,
  handlePrevTrack,
  handleTogglePlay,
  handleNextTrack,
  setActiveTab,
  handleForceStopMusic,
  isRunnerModalOpen,
  setIsRunnerModalOpen,
  isCodeRunnerOpen,
  setIsCodeRunnerOpen,
  apiKey,
  selectedModel,
  setSelectedModel,
  setSelectedFilePath,
  setShowSlidersBar,
  setShowTerminal,
  handleDownloadZip,
  isShortcutsHelpOpen,
  setIsShortcutsHelpOpen,
  isCommandPaletteOpen,
  setIsCommandPaletteOpen,
  setTheme,
  rightClickToast,
  setRightClickToast,
  isSecurityShieldOpen,
  setIsSecurityShieldOpen,
  isErrorLogCenterOpen,
  setIsErrorLogCenterOpen,
  isApiDashboardOpen,
  setIsApiDashboardOpen,
  isThemeSelectorOpen,
  setIsThemeSelectorOpen,
  showGoogleServicesModal,
  setShowGoogleServicesModal,
  handleCreateFile
}) => {
  const isDark = theme !== "light";

  React.useEffect(() => {
    const hasOpenInlineModal =
      showGoToLineModal ||
      showLanguagePickerModal ||
      showVSCodeProModal ||
      showDocStatsModal ||
      showEncodingPickerModal ||
      showDriveModal ||
      Boolean(deleteConfirmTarget) ||
      Boolean(renamingPath);

    if (!hasOpenInlineModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (renamingPath) {
        setRenamingPath(null);
      } else if (deleteConfirmTarget) {
        setDeleteConfirmTarget(null);
      } else if (showDriveModal && !isDriveUploading) {
        setShowDriveModal(false);
      } else if (showEncodingPickerModal) {
        setShowEncodingPickerModal(false);
      } else if (showDocStatsModal) {
        setShowDocStatsModal(false);
      } else if (showVSCodeProModal) {
        setShowVSCodeProModal(false);
      } else if (showLanguagePickerModal) {
        setShowLanguagePickerModal(false);
      } else if (showGoToLineModal) {
        setShowGoToLineModal(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    showGoToLineModal,
    showLanguagePickerModal,
    showVSCodeProModal,
    showDocStatsModal,
    showEncodingPickerModal,
    showDriveModal,
    isDriveUploading,
    deleteConfirmTarget,
    renamingPath,
    setRenamingPath,
    setDeleteConfirmTarget,
    setShowDriveModal,
    setShowEncodingPickerModal,
    setShowDocStatsModal,
    setShowVSCodeProModal,
    setShowLanguagePickerModal,
    setShowGoToLineModal
  ]);

  return (
    <>
      {/* GO TO LINE MODAL */}
      <AnimatePresence>
        {showGoToLineModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Go to Line"
            onClick={() => setShowGoToLineModal(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-[120]"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`border rounded-2xl shadow-2xl p-6 max-w-sm w-full mx-4 space-y-4 ${
                isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <div className={`flex items-center justify-between border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-sky-500" />
                  Go to Line / Position
                </h3>
                <button
                  type="button"
                  aria-label="Close Go to Line dialog"
                  onClick={() => setShowGoToLineModal(false)}
                  className={`text-xs font-bold cursor-pointer p-1 rounded-lg ${
                    isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-800" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  ✕
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const num = parseInt(gotoLineInput);
                  if (!isNaN(num) && num > 0) {
                    jumpToLine(num);
                  }
                  setShowGoToLineModal(false);
                }}
                className="space-y-3"
              >
                <div>
                  <label className={`text-xs block mb-1 ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                    Enter line number (1 - {activeFile ? (activeFile.content || "").split("\n").length : 1}):
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={activeFile ? (activeFile.content || "").split("\n").length : 9999}
                    value={gotoLineInput}
                    onChange={(e) => setGotoLineInput(e.target.value)}
                    autoFocus
                    placeholder="e.g. 42"
                    className={`w-full p-2.5 rounded-xl border text-sm outline-none focus:border-sky-500 font-mono ${
                      isDark ? "bg-zinc-950 border-zinc-700 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      jumpToLine(1);
                      setShowGoToLineModal(false);
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                      isDark ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300" : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    Top (Ln 1)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const total = activeFile ? (activeFile.content || "").split("\n").length : 1;
                      jumpToLine(Math.ceil(total / 2));
                      setShowGoToLineModal(false);
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                      isDark ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300" : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    Middle
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const total = activeFile ? (activeFile.content || "").split("\n").length : 1;
                      jumpToLine(total);
                      setShowGoToLineModal(false);
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                      isDark ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300" : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    End
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer transition-all shadow-md"
                >
                  Jump to Line
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* LANGUAGE PICKER MODAL */}
      <AnimatePresence>
        {showLanguagePickerModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Select Language Mode"
            onClick={() => setShowLanguagePickerModal(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-[120]"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`border rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4 space-y-4 max-h-[85vh] flex flex-col ${
                isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <div className={`flex items-center justify-between border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-sky-500" />
                  Select Language Mode
                </h3>
                <button
                  type="button"
                  aria-label="Close Language Picker"
                  onClick={() => setShowLanguagePickerModal(false)}
                  className={`text-xs font-bold cursor-pointer p-1 rounded-lg ${
                    isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-800" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  ✕
                </button>
              </div>

              <p className={`text-xs ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                Choose syntax highlighting and code formatting rules for{" "}
                <span className={`font-mono font-semibold ${isDark ? "text-sky-300" : "text-sky-700"}`}>{selectedFilePath}</span>:
              </p>

              <div className="grid grid-cols-2 gap-2 overflow-y-auto p-1 max-h-72">
                {[
                  { name: "TypeScript", mode: "typescript", color: isDark ? "text-blue-400" : "text-blue-600" },
                  { name: "JavaScript", mode: "javascript", color: isDark ? "text-amber-400" : "text-amber-600" },
                  { name: "Python", mode: "python", color: isDark ? "text-emerald-400" : "text-emerald-600" },
                  { name: "Java", mode: "java", color: isDark ? "text-orange-400" : "text-orange-600" },
                  { name: "HTML5", mode: "html", color: isDark ? "text-rose-400" : "text-rose-600" },
                  { name: "CSS3", mode: "css", color: isDark ? "text-cyan-400" : "text-cyan-600" },
                  { name: "JSON", mode: "json", color: isDark ? "text-amber-300" : "text-amber-700" },
                  { name: "Markdown", mode: "markdown", color: isDark ? "text-sky-400" : "text-sky-600" },
                  { name: "C++", mode: "cpp", color: isDark ? "text-teal-400" : "text-teal-600" },
                  { name: "PHP", mode: "php", color: isDark ? "text-blue-300" : "text-blue-600" },
                  { name: "Go", mode: "go", color: isDark ? "text-sky-300" : "text-sky-600" },
                  { name: "Rust", mode: "rust", color: isDark ? "text-orange-300" : "text-orange-600" },
                  { name: "SQL", mode: "sql", color: isDark ? "text-amber-300" : "text-amber-600" },
                  { name: "Shell Script", mode: "shell", color: isDark ? "text-emerald-300" : "text-emerald-600" },
                  { name: "XML", mode: "xml", color: isDark ? "text-rose-300" : "text-rose-600" },
                  { name: "Plain Text", mode: "text", color: isDark ? "text-slate-300" : "text-slate-700" }
                ].map((item) => (
                  <button
                    key={item.mode}
                    type="button"
                    onClick={() => handleChangeFileLanguage(item.mode)}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between cursor-pointer transition-all ${
                      activeFile?.language === item.mode
                        ? isDark
                          ? "bg-sky-600/20 border-sky-500 text-white"
                          : "bg-sky-50 border-sky-500 text-sky-900"
                        : isDark
                          ? "bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-700"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300"
                    }`}
                  >
                    <span className={item.color}>{item.name}</span>
                    <span className={`text-[10px] font-mono uppercase ${isDark ? "text-zinc-500" : "text-slate-500"}`}>{item.mode}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* VS CODE PRO DIAGNOSTICS MODAL */}
      <AnimatePresence>
        {showVSCodeProModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="VS Code Pro Workspace Diagnostics"
            onClick={() => setShowVSCodeProModal(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-[120]"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`border rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4 space-y-4 ${
                isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <div className={`flex items-center justify-between border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <h3 className="text-sm font-bold">VS Code Pro Workspace Diagnostics</h3>
                </div>
                <button
                  type="button"
                  aria-label="Close Workspace Diagnostics"
                  onClick={() => setShowVSCodeProModal(false)}
                  className={`text-xs font-bold cursor-pointer p-1 rounded-lg ${
                    isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-800" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className={`p-3 rounded-xl border space-y-2 ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
                  <div className={`flex justify-between ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                    <span>Environment:</span>
                    <span className="text-emerald-500 font-mono font-bold">Cloud Run Container</span>
                  </div>
                  <div className={`flex justify-between ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                    <span>Language Server:</span>
                    <span className="text-sky-500 font-mono font-bold">Active (TypeScript 5.x)</span>
                  </div>
                  <div className={`flex justify-between ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                    <span>Active File:</span>
                    <span className={`font-mono truncate max-w-[200px] ${isDark ? "text-amber-300" : "text-amber-700"}`}>{selectedFilePath}</span>
                  </div>
                  <div className={`flex justify-between ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                    <span>Total Project Files:</span>
                    <span className="text-blue-500 font-mono font-bold">{files.length}</span>
                  </div>
                </div>

                <div className={`p-3 rounded-xl border space-y-1.5 ${
                  isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"
                }`}>
                  <h4 className={`font-bold text-[11px] uppercase tracking-wider ${isDark ? "text-zinc-200" : "text-slate-800"}`}>
                    Loaded Extensions & Engines
                  </h4>
                  <ul className={`text-[11px] space-y-1 list-disc list-inside ${isDark ? "text-zinc-300" : "text-slate-700"}`}>
                    <li>VS Code Dark+ Syntax Highlighter & Bracket Colorizer</li>
                    <li>Prettier-compatible Document Formatter Engine</li>
                    <li>Google GenAI Multi-Agent Copilot</li>
                    <li>Live Virtual Sandboxed Execution Runner</li>
                  </ul>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      handleFormatCode();
                      setShowVSCodeProModal(false);
                    }}
                    className="flex-1 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer transition-all text-center"
                  >
                    Format Code
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowVSCodeProModal(false)}
                    className={`flex-1 py-2 rounded-xl font-bold cursor-pointer transition-all text-center ${
                      isDark ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300" : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                    }`}
                  >
                    Close Diagnostics
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DOCUMENT STATISTICS MODAL */}
      <AnimatePresence>
        {showDocStatsModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Document Analytics and Statistics"
            onClick={() => setShowDocStatsModal(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-[120]"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`border rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4 space-y-4 ${
                isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <div className={`flex items-center justify-between border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-500" />
                  Document Analytics & Statistics
                </h3>
                <button
                  type="button"
                  aria-label="Close Document Statistics"
                  onClick={() => setShowDocStatsModal(false)}
                  className={`text-xs font-bold cursor-pointer p-1 rounded-lg ${
                    isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-800" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  ✕
                </button>
              </div>

              {(() => {
                const text = activeFile?.content || "";
                const lines = text.split("\n");
                const words = text.trim() ? text.trim().split(/\s+/).length : 0;
                const chars = text.length;
                const charsNoSpaces = text.replace(/\s/g, "").length;
                const bytes = new Blob([text]).size;

                return (
                  <div className="space-y-3 text-xs">
                    <p className={isDark ? "text-zinc-400" : "text-slate-600"}>
                      File: <span className={`font-mono font-bold ${isDark ? "text-sky-300" : "text-sky-700"}`}>{selectedFilePath}</span>
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <div className={`p-3 rounded-xl border space-y-0.5 ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
                        <span className={`text-[10px] uppercase font-bold ${isDark ? "text-zinc-500" : "text-slate-500"}`}>Total Lines</span>
                        <p className="text-lg font-mono font-bold text-sky-500">{lines.length}</p>
                      </div>
                      <div className={`p-3 rounded-xl border space-y-0.5 ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
                        <span className={`text-[10px] uppercase font-bold ${isDark ? "text-zinc-500" : "text-slate-500"}`}>Word Count</span>
                        <p className="text-lg font-mono font-bold text-emerald-500">{words}</p>
                      </div>
                      <div className={`p-3 rounded-xl border space-y-0.5 ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
                        <span className={`text-[10px] uppercase font-bold ${isDark ? "text-zinc-500" : "text-slate-500"}`}>Characters</span>
                        <p className="text-lg font-mono font-bold text-blue-500">{chars}</p>
                      </div>
                      <div className={`p-3 rounded-xl border space-y-0.5 ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
                        <span className={`text-[10px] uppercase font-bold ${isDark ? "text-zinc-500" : "text-slate-500"}`}>Chars (no spaces)</span>
                        <p className="text-lg font-mono font-bold text-amber-500">{charsNoSpaces}</p>
                      </div>
                    </div>

                    <div className={`p-3 rounded-xl border space-y-1 font-mono text-[11px] ${
                      isDark ? "bg-zinc-950 border-zinc-800 text-zinc-300" : "bg-slate-50 border-slate-200 text-slate-700"
                    }`}>
                      <div className="flex justify-between">
                        <span>File Size:</span>
                        <span className={`font-bold ${isDark ? "text-white" : "text-slate-900"}`}>{bytes} bytes</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Encoding:</span>
                        <span className={`font-bold ${isDark ? "text-white" : "text-slate-900"}`}>{fileEncoding}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Indentation:</span>
                        <span className={`font-bold ${isDark ? "text-white" : "text-slate-900"}`}>{indentType} ({indentSize})</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowDocStatsModal(false)}
                      className={`w-full py-2.5 rounded-xl font-bold cursor-pointer transition-all ${
                        isDark ? "bg-zinc-800 hover:bg-zinc-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-slate-800"
                      }`}
                    >
                      Done
                    </button>
                  </div>
                );
              })()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ENCODING PICKER MODAL */}
      <AnimatePresence>
        {showEncodingPickerModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Select File Encoding"
            onClick={() => setShowEncodingPickerModal(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-[120]"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`border rounded-2xl shadow-2xl p-6 max-w-sm w-full mx-4 space-y-4 ${
                isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <div className={`flex items-center justify-between border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Globe className="w-4 h-4 text-amber-500" />
                  Select File Encoding
                </h3>
                <button
                  type="button"
                  aria-label="Close Encoding Picker"
                  onClick={() => setShowEncodingPickerModal(false)}
                  className={`text-xs font-bold cursor-pointer p-1 rounded-lg ${
                    isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-800" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2">
                {["UTF-8", "UTF-16 LE", "UTF-16 BE", "ASCII / US-ASCII", "ISO-8859-1 (Latin-1)"].map((enc) => (
                  <button
                    key={enc}
                    type="button"
                    onClick={() => {
                      setFileEncoding(enc);
                      addAgentAction("edit", `Configured character encoding to ${enc} for "${selectedFilePath}".`, selectedFilePath);
                      setShowEncodingPickerModal(false);
                    }}
                    className={`w-full p-2.5 rounded-xl border text-xs font-bold text-left flex items-center justify-between cursor-pointer transition-all ${
                      fileEncoding === enc
                        ? isDark
                          ? "bg-amber-500/20 border-amber-500 text-amber-200"
                          : "bg-amber-50 border-amber-500 text-amber-900"
                        : isDark
                          ? "bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span>{enc}</span>
                    {fileEncoding === enc && <Check className="w-4 h-4 text-amber-500" />}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* GOOGLE DRIVE UPLOAD MODAL */}
      <AnimatePresence>
        {showDriveModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Google Drive Export Sync"
            onClick={() => { if (!isDriveUploading) setShowDriveModal(false); }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[100]"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`rounded-2xl shadow-xl border p-6 max-w-md w-full mx-4 space-y-4 ${
                isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <div className={`flex items-center justify-between border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-100"}`}>
                <h3 className={`text-sm font-bold flex items-center gap-2 ${isDark ? "text-white" : "text-slate-800"}`}>
                  <Globe className="w-5 h-5 text-emerald-500" />
                  Google Drive Export Sync
                </h3>
                {!isDriveUploading && (
                  <button
                    type="button"
                    aria-label="Close Google Drive Sync modal"
                    onClick={() => setShowDriveModal(false)}
                    className={`font-bold text-xs cursor-pointer p-1 rounded-lg ${
                      isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-800" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    Close
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {isDriveUploading ? (
                  <div className={`flex items-center gap-3 p-4 rounded-xl border ${
                    isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-100"
                  }`}>
                    <RefreshCw className="w-5 h-5 text-emerald-500 animate-spin shrink-0" />
                    <div className={`text-xs font-mono leading-normal break-all ${isDark ? "text-zinc-300" : "text-slate-600"}`}>
                      {driveUploadProgress}
                    </div>
                  </div>
                ) : driveUploadLink ? (
                  <div className={`border p-4 rounded-xl text-xs space-y-2 ${
                    isDark ? "bg-emerald-950/40 border-emerald-500/30 text-emerald-200" : "bg-emerald-50 border-emerald-200 text-emerald-800"
                  }`}>
                    <p className="font-semibold flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-500" />
                      All files successfully synced to Google Drive!
                    </p>
                    <p className={isDark ? "text-zinc-300" : "text-slate-600"}>
                      Your full virtual directory tree was recreated, and all source codes have been saved.
                    </p>
                  </div>
                ) : (
                  <div className={`border p-4 rounded-xl text-xs ${
                    isDark ? "bg-rose-950/40 border-rose-500/30 text-rose-200" : "bg-rose-50 border-rose-100 text-rose-800"
                  }`}>
                    {driveUploadProgress}
                  </div>
                )}

                {driveUploadLink && (
                  <a
                    href={driveUploadLink}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all shadow-md"
                  >
                    <Globe className="w-4 h-4" />
                    Open Folder on Google Drive
                  </a>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FILE DELETION CONFIRMATION MODAL */}
      <AnimatePresence>
        {deleteConfirmTarget && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm Deletion"
            onClick={() => setDeleteConfirmTarget(null)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[110]"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`rounded-2xl shadow-xl border p-6 max-w-sm w-full mx-4 space-y-4 ${
                isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-800"
              }`}
            >
              <div className={`flex items-center gap-3 border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-100"}`}>
                <div className={`p-2 rounded-xl text-rose-500 border ${isDark ? "bg-rose-950/30 border-rose-900/30" : "bg-rose-50 border-rose-100"}`}>
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-800"}`}>
                  Confirm Deletion
                </h3>
              </div>

              <div className="space-y-2">
                <p className={`text-xs leading-relaxed ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                  Are you absolutely sure you want to delete this {deleteConfirmTarget?.type}?
                </p>
                <div className={`border rounded-lg p-2.5 text-[11px] font-mono break-all font-medium ${
                  isDark ? "bg-zinc-950 border-zinc-800 text-rose-400" : "bg-slate-50 border-slate-200/60 text-rose-700"
                }`}>
                  {deleteConfirmTarget?.path}
                </div>
                <p className={`text-[10px] ${isDark ? "text-zinc-500" : "text-slate-500"}`}>
                  Warning: This action is permanent and cannot be undone.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1.5">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmTarget(null)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all border ${
                    isDark
                      ? "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-zinc-300"
                      : "bg-slate-100 hover:bg-slate-200 border-slate-200/40 text-slate-600"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (deleteConfirmTarget) {
                      if (deleteConfirmTarget.type === "file") {
                        handleDeleteFile(deleteConfirmTarget.path);
                      } else {
                        handleDeleteFolder(deleteConfirmTarget.path);
                      }
                    }
                    setDeleteConfirmTarget(null);
                  }}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold cursor-pointer transition-all shadow-md"
                >
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FILE & FOLDER RENAME MODAL */}
      <AnimatePresence>
        {renamingPath && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Rename File or Folder"
            onClick={() => setRenamingPath(null)}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[110]"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`rounded-2xl shadow-xl border p-6 max-w-sm w-full mx-4 space-y-4 ${
                isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-800"
              }`}
            >
              <div className={`flex items-center gap-3 border-b pb-3 ${isDark ? "border-zinc-800" : "border-slate-100"}`}>
                <div className={`p-2 rounded-lg border ${isDark ? "bg-zinc-800 border-zinc-700 text-zinc-200" : "bg-slate-100 border-slate-200 text-slate-700"}`}>
                  <Edit3 className="w-5 h-5" />
                </div>
                <h3 className={`text-sm font-bold ${isDark ? "text-white" : "text-slate-800"}`}>
                  Rename {renamingPath?.type === "file" ? "File" : "Folder"}
                </h3>
              </div>

              <div className="space-y-3">
                <div className={`text-xs ${isDark ? "text-zinc-400" : "text-slate-600"}`}>
                  Current path: <span className="font-mono text-blue-500 font-semibold">{renamingPath?.path}</span>
                </div>
                <div>
                  <label className={`block text-[11px] font-bold uppercase mb-1 ${isDark ? "text-zinc-400" : "text-slate-500"}`}>New Name or Path</label>
                  <input
                    type="text"
                    value={renameInputValue}
                    onChange={(e) => setRenameInputValue(e.target.value)}
                    placeholder={renamingPath?.type === "file" ? "main.c" : "src/components"}
                    autoFocus
                    className={`w-full px-3 py-2 rounded-lg text-xs font-mono border focus:outline-none ${
                      isDark
                        ? "bg-zinc-950 border-zinc-700 text-white focus:border-blue-500"
                        : "bg-slate-50 border-slate-300 text-slate-900 focus:border-blue-500"
                    }`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && renamingPath) {
                        if (renamingPath.type === "file") {
                          handleRenameFile(renamingPath.path, renameInputValue);
                        } else {
                          handleRenameFolder(renamingPath.path, renameInputValue);
                        }
                      }
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1.5">
                <button
                  type="button"
                  onClick={() => setRenamingPath(null)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-all border ${
                    isDark
                      ? "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-zinc-300"
                      : "bg-slate-100 hover:bg-slate-200 border-slate-200/40 text-slate-600"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (renamingPath) {
                      if (renamingPath.type === "file") {
                        handleRenameFile(renamingPath.path, renameInputValue);
                      } else {
                        handleRenameFolder(renamingPath.path, renameInputValue);
                      }
                    }
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    isDark ? "bg-zinc-100 hover:bg-white text-zinc-950" : "bg-slate-900 hover:bg-slate-800 text-white"
                  }`}
                >
                  Save Rename
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MATH FUNCTIONS VISUALIZER & PLOTTER MODAL */}
      {isMathPlotterOpen && (
        <React.Suspense fallback={<ModalLoadingFallback label="Math Plotter" onClose={() => setIsMathPlotterOpen(false)} />}>
          <MathPlotterModal
            isOpen={isMathPlotterOpen}
            onClose={() => setIsMathPlotterOpen(false)}
            theme={theme === "light" ? "light" : "dark"}
          />
        </React.Suspense>
      )}

      {/* FLOATING PERSISTENT MINI MUSIC PLAYER BAR */}
      {isMusicPlaying && activeTab !== "music" && currentTrackIndex !== null && musicTracks[currentTrackIndex] && (
        <div className="fixed bottom-16 md:bottom-4 right-3 md:right-4 z-50 bg-[#121214]/95 text-white p-3 pr-4 rounded-xl border border-zinc-700/80 shadow-2xl backdrop-blur-md flex items-center gap-3.5 animate-in slide-in-from-bottom-5 max-w-[calc(100vw-1.5rem)] sm:max-w-md">
          <div className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-white/10">
            <img
              src={musicTracks[currentTrackIndex].imageUrl}
              alt={musicTracks[currentTrackIndex].title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover animate-spin-slow"
            />
            <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
              <Music className="w-4 h-4 text-sky-400" />
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold truncate text-zinc-100">{musicTracks[currentTrackIndex].title}</div>
            <div className="text-[10px] text-slate-400 truncate">{musicTracks[currentTrackIndex].artist}</div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handlePrevTrack}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-all cursor-pointer"
              title="Previous Track"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={handleTogglePlay}
              className="p-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 transition-colors cursor-pointer"
              title="Play / Pause"
            >
              {isMusicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            </button>

            <button
              onClick={handleNextTrack}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-all cursor-pointer"
              title="Next Track"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setActiveTab("music")}
              className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-[10px] font-bold transition-all cursor-pointer ml-1"
              title="Open Music Player Tab"
            >
              Open 🎵
            </button>

            <button
              onClick={handleForceStopMusic}
              className="p-1.5 rounded-lg bg-rose-600/30 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 transition-all cursor-pointer ml-1"
              title="Force Stop Music Playback"
            >
              <StopCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* RUNNER MODULES SETUP MODAL */}
      {isRunnerModalOpen && (
        <React.Suspense fallback={<ModalLoadingFallback label="Runner Modules" onClose={() => setIsRunnerModalOpen(false)} />}>
          <RunnerModulesModal
            isOpen={isRunnerModalOpen}
            onClose={() => setIsRunnerModalOpen(false)}
            theme={theme === "light" ? "light" : "dark"}
          />
        </React.Suspense>
      )}

      {/* UNIVERSAL CODE FILE RUNNER MODAL */}
      {isCodeRunnerOpen && (
        <React.Suspense fallback={<ModalLoadingFallback label="Code Runner" onClose={() => setIsCodeRunnerOpen(false)} />}>
          <CodeRunnerModal
            isOpen={isCodeRunnerOpen}
            onClose={() => setIsCodeRunnerOpen(false)}
            files={files}
            activeFilePath={selectedFilePath}
            theme={theme === "light" ? "light" : "dark"}
            apiKey={apiKey}
            selectedModel={selectedModel}
            onSelectModel={setSelectedModel}
          />
        </React.Suspense>
      )}

      {/* GLOBAL KEYBOARD SHORTCUTS & COMMAND PALETTE SYSTEM (Always mounted so global hotkeys work anytime) */}
      <React.Suspense fallback={null}>
        <KeyboardShortcutsModal
          files={files}
          selectedFilePath={selectedFilePath}
          onSelectFile={(path) => {
            setSelectedFilePath(path);
            setActiveTab("editor");
          }}
          onSaveActiveFile={() => {
            try {
              localStorage.setItem(`agent_workspace_files:${currentUserId}`, JSON.stringify(files));
              localStorage.removeItem("agent_workspace_files");
            } catch {}
            addAgentAction("info", `Saved workspace file ${selectedFilePath}`);
          }}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          theme={theme === "light" ? "light" : "dark"}
          onToggleTheme={() => setTheme((prev: any) => (prev === "light" ? "dark" : "light"))}
          onToggleTerminal={() => setShowTerminal((prev) => !prev)}
          onToggleSlidersBar={() => setShowSlidersBar((prev) => !prev)}
          onRunCode={() => setIsCodeRunnerOpen(true)}
          onDownloadZip={handleDownloadZip}
          isOpenHelpModal={isShortcutsHelpOpen}
          onCloseHelpModal={() => setIsShortcutsHelpOpen(false)}
          isOpenCommandPalette={isCommandPaletteOpen}
          onCloseCommandPalette={() => setIsCommandPaletteOpen(false)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenHelpModal={() => setIsShortcutsHelpOpen(true)}
        />
      </React.Suspense>

      {/* GLOBAL TOUCH & CLICK RIPPLE FX OVERLAY */}
      <TouchFXOverlay theme={theme === "light" ? "light" : "dark"} soundEnabled={false} />

      {/* SECURITY PROTECTION RIGHT-CLICK DISABLING TOAST ALERT */}
      {rightClickToast && (
        <div className="fixed bottom-16 md:bottom-6 right-4 md:right-6 z-50 bg-zinc-900/95 text-white border border-rose-500/40 p-4 rounded-2xl shadow-2xl backdrop-blur-md flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-200 max-w-[calc(100vw-2rem)] sm:max-w-md">
          <div className="p-2.5 bg-rose-500/20 text-rose-400 rounded-xl border border-rose-500/30">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
              <span>Security Protection Active</span>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            </h4>
            <p className="text-[11px] text-zinc-300">Right-click context menu is disabled to protect website content & security.</p>
          </div>
          <button
            onClick={() => setRightClickToast(false)}
            className="text-zinc-500 hover:text-white p-1 rounded-lg text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* SYSTEM SECURITY SHIELD MODAL */}
      {isSecurityShieldOpen && (
        <React.Suspense fallback={null}>
          <SystemSecurityShieldModal
            isOpen={isSecurityShieldOpen}
            onClose={() => setIsSecurityShieldOpen(false)}
          />
        </React.Suspense>
      )}

      {/* SYSTEM ERROR LOG & HEALTH MONITOR MODAL */}
      {isErrorLogCenterOpen && (
        <React.Suspense fallback={null}>
          <SystemErrorLogCenterModal
            isOpen={isErrorLogCenterOpen}
            onClose={() => setIsErrorLogCenterOpen(false)}
          />
        </React.Suspense>
      )}

      {/* FLOATING ERROR TOAST NOTIFICATION DRAWER */}
      <ErrorNotificationToast
        onOpenErrorConsole={() => setIsErrorLogCenterOpen(true)}
      />

      {/* AUTOMATED API HEALTH DASHBOARD MODAL */}
      {isApiDashboardOpen && (
        <React.Suspense fallback={<ModalLoadingFallback label="API Health Dashboard" onClose={() => setIsApiDashboardOpen(false)} />}>
          <ApiHealthDashboardModal
            isOpen={isApiDashboardOpen}
            onClose={() => setIsApiDashboardOpen(false)}
            theme={theme}
          />
        </React.Suspense>
      )}

      {/* THEME SELECTOR MODAL */}
      {isThemeSelectorOpen && (
        <React.Suspense fallback={<ModalLoadingFallback label="Theme Customizer" onClose={() => setIsThemeSelectorOpen(false)} />}>
          <ThemeSelectorModal
            isOpen={isThemeSelectorOpen}
            onClose={() => setIsThemeSelectorOpen(false)}
            currentTheme={themePreset || theme}
            onSelectTheme={(newTheme) => {
              setTheme(newTheme);
            }}
          />
        </React.Suspense>
      )}

      {/* GOOGLE SERVICES & MULTIMODAL STUDIO MODAL */}
      {!!showGoogleServicesModal && (
        <React.Suspense fallback={<ModalLoadingFallback label="Google Studio" onClose={() => setShowGoogleServicesModal?.(false)} />}>
          <GoogleWorkspaceModal
            isOpen={!!showGoogleServicesModal}
            onClose={() => setShowGoogleServicesModal?.(false)}
            theme={theme}
            files={files}
            onAddFile={handleCreateFile}
          />
        </React.Suspense>
      )}
    </>
  );
});
