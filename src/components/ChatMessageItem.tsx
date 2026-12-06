import React, { useState } from "react";
import { motion } from "motion/react";
import { Copy, Check } from "lucide-react";
import { Message } from "../types";
import { ThinkingPlanCard } from "./ThinkingPlanCard";

interface ChatMessageItemProps {
  msg: Message;
  theme: "light" | "dark" | string;
  isDark: boolean;
  onOpenPreview: () => void;
}

function renderInlineFormatting(text: string, isDark: boolean): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className={`px-1 py-0.5 rounded font-mono text-[11px] ${
            isDark ? "bg-zinc-800 text-sky-300" : "bg-slate-200/80 text-slate-800"
          }`}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = React.memo(
  ({ msg, theme, isDark, onOpenPreview }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
      const cleanContent = msg.content.replace(/<thinking_plan>[\s\S]*?<\/thinking_plan>/gi, "").trim();
      navigator.clipboard.writeText(cleanContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <motion.div
        key={msg.id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
      >
        <div className="text-[11px] text-slate-400 mb-1 px-0.5 flex items-center gap-1.5 tabular-figures">
          <span
            className={
              msg.role === "assistant"
                ? isDark
                  ? "text-zinc-300 font-medium"
                  : "text-slate-800 font-medium"
                : isDark
                ? "text-zinc-400 font-medium"
                : "text-slate-600 font-medium"
            }
          >
            {msg.role === "assistant" ? "Assistant" : "You"}
          </span>
          <span className="opacity-40">&bull;</span>
          <span className="text-[10px]">{msg.timestamp}</span>
        </div>

        <div
          className={`text-xs leading-relaxed font-normal ${
            msg.role === "user"
              ? isDark
                ? "max-w-[90%] rounded-xl px-3.5 py-2.5 bg-zinc-800/85 text-zinc-100 border border-zinc-700/60"
                : "max-w-[90%] rounded-xl px-3.5 py-2.5 bg-slate-200/80 text-slate-900 border border-slate-300/60"
              : msg.id.includes("error")
              ? isDark
                ? "max-w-[96%] rounded-xl px-3.5 py-2.5 border border-rose-500/30 bg-rose-500/10 text-rose-200"
                : "max-w-[96%] rounded-xl px-3.5 py-2.5 border border-rose-300 bg-rose-50 text-rose-800"
              : isDark
              ? "w-full px-0.5 py-1 text-zinc-200"
              : "w-full px-0.5 py-1 text-slate-800"
          }`}
        >
          <div className="whitespace-pre-wrap break-words space-y-2">
            {msg.role === "assistant" && (
              <ThinkingPlanCard
                content={msg.content}
                theme={theme === "light" ? "light" : "dark"}
                onOpenPreview={onOpenPreview}
              />
            )}
            {msg.content
              .replace(/<thinking_plan>[\s\S]*?<\/thinking_plan>/gi, "")
              .split("\n\n")
              .map((para, pi) => {
                if (para.startsWith("### ")) {
                  return (
                    <h4
                      key={pi}
                      className={`text-xs font-semibold mt-2 ${isDark ? "text-zinc-100" : "text-slate-900"}`}
                    >
                      {renderInlineFormatting(para.replace("### ", ""), isDark)}
                    </h4>
                  );
                }
                if (para.startsWith("## ")) {
                  return (
                    <h3
                      key={pi}
                      className={`text-sm font-semibold mt-3 ${isDark ? "text-zinc-100" : "text-slate-900"}`}
                    >
                      {renderInlineFormatting(para.replace("## ", ""), isDark)}
                    </h3>
                  );
                }
                return <p key={pi}>{renderInlineFormatting(para, isDark)}</p>;
              })}
          </div>

          {msg.role === "assistant" && !msg.id.includes("error") && (
            <div
              className={`mt-2 pt-1.5 flex items-center justify-between text-[11px] ${
                isDark ? "text-zinc-500" : "text-slate-400"
              }`}
            >
              <span className="text-[10px] font-mono">
                {msg.stats ? `${msg.stats.durationSeconds}s` : ""}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors cursor-pointer ${
                  isDark
                    ? "hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200"
                    : "hover:bg-slate-100 text-slate-500 hover:text-slate-800"
                }`}
                title="Copy message"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400 font-medium">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </motion.div>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.msg.id === nextProps.msg.id &&
      prevProps.msg.content === nextProps.msg.content &&
      prevProps.theme === nextProps.theme &&
      prevProps.isDark === nextProps.isDark &&
      prevProps.msg.stats?.durationSeconds === nextProps.msg.stats?.durationSeconds
    );
  }
);
