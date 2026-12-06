import React from "react";
import {
  Key,
  RefreshCw,
  Check,
  AlertCircle,
  Trash2,
  Send,
  Square,
  Paperclip,
  PanelLeftClose,
  ArrowUpRight
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Message, Model, VirtualFile } from "../types";
import { ChatMessageItem } from "./ChatMessageItem";

interface AiBrainSidebarPanelProps {
  onClose?: () => void;
  theme: "light" | "dark" | string;
  sidebarWidth: number;
  showKey: boolean;
  setShowKey: React.Dispatch<React.SetStateAction<boolean>>;
  apiKey: string;
  setApiKey: React.Dispatch<React.SetStateAction<string>>;
  apiConnectionStatus: "idle" | "testing" | "success" | "error";
  apiErrorMessage: string;
  handleTestKeyConnection: () => void;
  selectedModel: string;
  setSelectedModel: React.Dispatch<React.SetStateAction<string>>;
  modelSearch: string;
  setModelSearch: React.Dispatch<React.SetStateAction<string>>;
  filteredModels: Model[];
  messages: Message[];
  isAgentProcessing: boolean;
  chatEndRef: React.RefObject<HTMLDivElement>;
  inputPrompt: string;
  setInputPrompt: React.Dispatch<React.SetStateAction<string>>;
  handleSendPrompt: (e?: React.FormEvent) => void;
  handleStopPrompt?: () => void;
  attachedFileForChat: string;
  setAttachedFileForChat: React.Dispatch<React.SetStateAction<string>>;
  selectedAgentForChat: string;
  setSelectedAgentForChat: React.Dispatch<React.SetStateAction<string>>;
  files: VirtualFile[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  addAgentAction: (type: any, message: string, path?: string) => void;
  setActiveTab: (tab: any) => void;
}

export const AiBrainSidebarPanel: React.FC<AiBrainSidebarPanelProps> = React.memo(({
  onClose,
  theme,
  sidebarWidth,
  showKey,
  setShowKey,
  apiKey,
  setApiKey,
  apiConnectionStatus,
  apiErrorMessage,
  handleTestKeyConnection,
  selectedModel,
  setSelectedModel,
  filteredModels,
  messages,
  isAgentProcessing,
  chatEndRef,
  inputPrompt,
  setInputPrompt,
  handleSendPrompt,
  handleStopPrompt,
  attachedFileForChat,
  setAttachedFileForChat,
  files,
  setMessages,
  addAgentAction,
  setActiveTab
}) => {
  const isDark = theme !== "light";

  const quickPresets = [
    { id: "google/gemini-2.5-flash", label: "Gemini Flash" },
    { id: "anthropic/claude-3.5-sonnet", label: "Claude Sonnet" },
    { id: "deepseek/deepseek-reasoner", label: "DeepSeek R1" }
  ];

  return (
    <aside
      className={`fixed top-[44px] bottom-11 left-0 z-40 shadow-2xl md:static md:top-auto md:bottom-auto md:z-auto md:shadow-none border-r flex flex-col md:h-full min-h-0 overflow-hidden shrink-0 select-none w-[85vw] sm:w-auto max-w-[85vw] md:max-w-[650px] ${
        isDark ? "border-zinc-800 bg-[#141416] text-white" : "border-slate-200 bg-slate-50 text-slate-900"
      }`}
      style={{ width: `min(85vw, ${sidebarWidth}px)`, minWidth: "240px" }}
    >
      {/* CLEAN ASSISTANT HEADER */}
      <div className={`px-3 py-2.5 border-b space-y-2 shrink-0 ${
        isDark ? "border-zinc-800 bg-[#121214]" : "border-slate-200/80 bg-white"
      }`}>
        <div className="flex items-center gap-1.5 min-w-0">
          <select
            aria-label="Select AI Model"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className={`flex-1 min-w-0 rounded-md px-2 py-1 text-xs font-medium focus:outline-none cursor-pointer truncate bg-transparent ${
              isDark ? "text-zinc-200 hover:bg-zinc-800/80" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            {Array.from(new Map((filteredModels || []).map(m => [m.id, m])).values()).map(m => (
              <option key={m.id} value={m.id} className={isDark ? "bg-zinc-900 text-white" : "bg-white text-slate-700"}>
                {m.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowKey(!showKey)}
            aria-label="Configure Custom OpenRouter API Key"
            className={`p-1.5 rounded-md text-xs transition-colors cursor-pointer shrink-0 ${
              showKey
                ? "bg-indigo-600 text-white"
                : isDark
                ? "text-zinc-400 hover:text-white hover:bg-zinc-800"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
            title="Configure Custom OpenRouter API Key"
          >
            <Key className="w-3.5 h-3.5" />
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Collapse AI Sidebar"
              className={`p-1.5 rounded-md text-xs transition-colors cursor-pointer shrink-0 ${
                isDark
                  ? "text-zinc-400 hover:text-white hover:bg-zinc-800"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
              title="Collapse Assistant Sidebar (Ctrl+B)"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Unboxed quick model selector strip */}
        <div className="flex flex-wrap items-center gap-1">
          {quickPresets.map((preset) => {
            const isSelected = selectedModel === preset.id;
            return (
              <button
                type="button"
                key={preset.id}
                onClick={() => setSelectedModel(preset.id)}
                className={`text-[11px] px-2 py-0.5 rounded transition-colors cursor-pointer ${
                  isSelected
                    ? isDark
                      ? "bg-indigo-500/15 text-indigo-300 font-medium"
                      : "bg-indigo-50 text-indigo-700 font-medium"
                    : isDark
                    ? "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/70"
                    : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {showKey && (
          <div className={`pt-2 border-t space-y-2 ${isDark ? "border-zinc-800/60" : "border-slate-200"}`}>
            <div className="flex items-center justify-between text-[11px]">
              <span className={`font-medium ${isDark ? "text-zinc-400" : "text-slate-600"}`}>OpenRouter key</span>
              <button
                type="button"
                onClick={handleTestKeyConnection}
                className="text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer flex items-center gap-1"
              >
                {apiConnectionStatus === "testing" ? <RefreshCw className="w-3 h-3 animate-spin" /> : "Test link"}
              </button>
            </div>
            <div className="relative">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-or-v1-..."
                className={`w-full border rounded-lg px-2.5 py-1.5 text-xs font-mono pr-8 focus:outline-none ${
                  isDark
                    ? "bg-zinc-900 border-zinc-800 text-indigo-400 placeholder-zinc-600 focus:border-indigo-500"
                    : "bg-slate-50 border-slate-200 text-indigo-600 placeholder-slate-400 focus:border-indigo-500"
                }`}
              />
              <div className="absolute right-2 top-2">
                {apiConnectionStatus === "success" && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                {apiConnectionStatus === "error" && <AlertCircle className="w-3.5 h-3.5 text-rose-400" />}
              </div>
            </div>
            {apiErrorMessage && (
              <p className="text-[10px] text-rose-400 font-medium">{apiErrorMessage}</p>
            )}
          </div>
        )}
      </div>

      {/* DIALOGUE STREAM */}
      <div className={`flex-1 overflow-y-auto p-4 space-y-4 min-h-0 ${
        isDark ? "bg-[#0c0c0e]" : "bg-slate-50/40"
      }`}>
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <ChatMessageItem
              key={msg.id}
              msg={msg}
              theme={theme}
              isDark={isDark}
              onOpenPreview={() => setActiveTab("preview")}
            />
          ))}
        </AnimatePresence>

        {/* Clean Unboxed Suggestions */}
        {messages.length <= 1 && !isAgentProcessing && (
          <div className={`pt-2 border-t space-y-1.5 ${isDark ? "border-zinc-800/70" : "border-slate-200/80"}`}>
            <span className={`text-[11px] font-medium block pb-0.5 ${
              isDark ? "text-zinc-500" : "text-slate-400"
            }`}>
              Suggestions
            </span>
            <div className="space-y-0.5">
              {[
                "Refactor preview into a clean responsive layout",
                "Add interactive state management and form validation",
                "Create a modern hero visual with dark/light theme support"
              ].map((suggestion, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setInputPrompt(suggestion)}
                  className={`w-full text-left text-xs px-2 py-1.5 rounded-md transition-colors cursor-pointer flex items-center justify-between gap-2 group ${
                    isDark
                      ? "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <span className="truncate">{suggestion}</span>
                  <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-70 shrink-0 transition-opacity" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Active Processing Indicator */}
        {isAgentProcessing && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-start w-full"
          >
            <div className={`rounded-lg p-3 w-full space-y-2 border ${
              isDark ? "bg-zinc-900/60 border-zinc-800 text-zinc-300" : "bg-white border-slate-200 text-slate-700"
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs font-medium text-indigo-400">Drafting response...</span>
                </div>
                {handleStopPrompt && (
                  <button
                    type="button"
                    onClick={handleStopPrompt}
                    className="px-2 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-[10px] font-medium flex items-center gap-1 cursor-pointer transition-colors"
                    title="Stop generation"
                  >
                    <Square className="w-2.5 h-2.5 fill-current" />
                    Stop
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* PROMPT COMPOSER */}
      <div className={`p-3.5 border-t shrink-0 ${
        isDark ? "border-zinc-800 bg-[#121214]" : "border-slate-200 bg-white"
      }`}>
        <form onSubmit={handleSendPrompt} className="relative flex items-center">
          <textarea
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendPrompt();
              }
            }}
            placeholder="Describe a file edit, component, or fix..."
            className={`w-full rounded-xl border pl-3.5 pr-11 py-2.5 text-xs leading-relaxed resize-none h-16 transition-colors focus:outline-none ${
              isDark
                ? "bg-[#1a1a1f] border-zinc-800 text-zinc-100 placeholder-zinc-500 focus:border-indigo-500"
                : "bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:border-indigo-500"
            }`}
          />
          {isAgentProcessing ? (
            <button
              type="button"
              onClick={handleStopPrompt}
              className="absolute right-2.5 p-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition-colors cursor-pointer flex items-center justify-center"
              title="Stop generation"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!inputPrompt.trim()}
              className="absolute right-2.5 p-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-lg transition-colors cursor-pointer"
              title="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        <div className="mt-2 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-1 overflow-x-auto max-w-[72%] scrollbar-none">
            <Paperclip className={`w-3 h-3 shrink-0 ${isDark ? "text-zinc-500" : "text-slate-400"}`} />
            <select
              aria-label="Attach file context"
              value={attachedFileForChat}
              onChange={(e) => setAttachedFileForChat(e.target.value)}
              className={`rounded px-1.5 py-0.5 text-[11px] font-mono focus:outline-none cursor-pointer bg-transparent ${
                isDark ? "text-zinc-300 hover:bg-zinc-800" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <option value="" className={isDark ? "bg-zinc-900" : "bg-white"}>Attach file (optional)</option>
              {files.map(f => (
                <option key={f.path} value={f.path} className={isDark ? "bg-zinc-900" : "bg-white"}>{f.path}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setMessages([{
                id: "1",
                role: "assistant",
                content: "Workspace history cleared. What would you like to work on next?",
                timestamp: new Date().toLocaleTimeString()
              }]);
              addAgentAction("info", "Cleared chat history.");
            }}
            className={`flex items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
              isDark ? "text-zinc-500 hover:text-zinc-200" : "text-slate-400 hover:text-slate-800"
            }`}
            title="Clear chat history"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>
    </aside>
  );
});
