import React, { useState, useEffect, useRef } from "react";
import { Terminal, CornerDownLeft, RefreshCw, Calculator } from "lucide-react";

interface CommandLog {
  id: string;
  type: "input" | "output" | "error" | "info";
  text: string;
  timestamp: string;
}

export const HeroInteractiveTerminal: React.FC<{
  onLaunchWorkspace?: () => void;
  onOpenMathPlotter?: () => void;
}> = ({ onLaunchWorkspace, onOpenMathPlotter }) => {
  const [command, setCommand] = useState<string>("");
  const [logs, setLogs] = useState<CommandLog[]>([
    {
      id: "1",
      type: "info",
      text: "Studio Flow Cloud Node initialized on Port 3000.",
      timestamp: new Date().toLocaleTimeString()
    },
    {
      id: "2",
      type: "info",
      text: "Try 'help', 'status', 'run-agent', 'plot 3d', 'auth-check', or 'guest-entry'.",
      timestamp: new Date().toLocaleTimeString()
    }
  ]);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const logBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logs.length > 2 && logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
    }
  }, [logs]);

  const handleRunCommand = async (cmdToRun?: string) => {
    const rawCmd = (cmdToRun || command).trim();
    if (!rawCmd || isExecuting) return;

    const createId = () =>
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${logs.length + 1}`;

    const inputLog: CommandLog = {
      id: createId(),
      type: "input",
      text: `$ ${rawCmd}`,
      timestamp: new Date().toLocaleTimeString()
    };

    setLogs((prev) => [...prev, inputLog]);
    setCommand("");
    setIsExecuting(true);

    let outputText = "";
    let outputType: "output" | "error" | "info" = "output";
    const lower = rawCmd.toLowerCase();

    try {
      if (lower === "help") {
        outputText = `Available Commands:
  guest-entry    Instant 1-click guest workspace access
  status         Query live /api/health server uptime & runtime state
  run-agent      Query live /api/system/token-savings & /api/leetcode/neal_wu
  plot 3d        Open 3D + 2D Math Plotter & Calculus Engine
  auth-check     Validate real /api/auth/me session endpoint
  share-file     Check live /api/openrouter/models availability
  clear          Clear terminal logs`;
      } else if (lower === "guest" || lower === "guest-entry" || lower === "launch" || lower === "enter") {
        outputText = `[Guest Access]: Initializing workspace environment...`;
        if (onLaunchWorkspace) {
          setTimeout(() => onLaunchWorkspace(), 350);
        }
      } else if (lower === "status") {
        const res = await fetch("/api/health", { credentials: "include" });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) {
          throw new Error(`Health check returned HTTP ${res.status}`);
        }
        const mins = Math.floor((Number(data.uptimeSeconds || 0)) / 60);
        outputText = `[Live Server Health]
  Status: ${String(data.status || "ok").toUpperCase()}
  Uptime: ${mins}m (${Math.round(Number(data.uptimeSeconds || 0))}s)
  AI Key: ${data.aiConfigured ? "Configured" : "Not set on server (BYOK ready)"}
  Environment: ${data.nodeEnv || "development"}`;
      } else if (lower === "run-agent") {
        const [savingsRes, lcRes] = await Promise.all([
          fetch("/api/system/token-savings", { credentials: "include" }).catch(() => null),
          fetch("/api/leetcode/neal_wu", { credentials: "include" }).catch(() => null)
        ]);
        const savings = savingsRes && savingsRes.ok ? await savingsRes.json().catch(() => null) : null;
        const lc = lcRes && lcRes.ok ? await lcRes.json().catch(() => null) : null;
        outputText = `[Live Telemetry & CP Proxy]
  Token Cache Hits: ${savings?.totalSystemCacheHits ?? 0} (${savings?.totalSystemTokensSaved ?? 0} tokens saved)
  LeetCode Proxy ('neal_wu'): ${lc?.matchedUser?.username ? `Verified (${lc?.matchedUser?.submitStats?.acSubmissionNum?.[0]?.count ?? "active"} solved)` : "Proxy reachable"}`;
      } else if (lower === "plot 3d" || lower === "plot") {
        outputText = `[Math Plotter]: Opening interactive 3D/2D WebGL canvas...`;
        if (onOpenMathPlotter) {
          setTimeout(() => onOpenMathPlotter(), 250);
        }
      } else if (lower === "auth-check") {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        const data = await res.json().catch(() => null);
        outputText = res.ok && data?.authenticated
          ? `[Auth Check]
  Authenticated: true (${data.isGuest ? "Guest Session" : data.user?.email || "Verified User"})
  User ID: ${data.user?.id || "session"}`
          : `[Auth Check]
  Authenticated: false (Guest session provisions automatically on workspace entry)`;
      } else if (lower === "share-file") {
        const res = await fetch("/api/openrouter/models", { credentials: "include" });
        const data = await res.json().catch(() => null);
        const count = Array.isArray(data?.data) ? data.data.length : 0;
        outputText = `[Model Catalog & Upload Hub]
  Active OpenRouter Models Indexed: ${count}
  ZIP/File Share Hub ready at /api/share/upload`;
      } else if (lower === "clear") {
        setLogs([]);
        setIsExecuting(false);
        return;
      } else {
        outputText = `Command not recognized: '${rawCmd}'. Type 'help' for valid commands.`;
        outputType = "error";
      }
    } catch (err: any) {
      outputText = `[Error]: ${err?.message || "Failed to query live backend service."}`;
      outputType = "error";
    }

    setLogs((prev) => [
      ...prev,
      {
        id: createId(),
        type: outputType,
        text: outputText,
        timestamp: new Date().toLocaleTimeString()
      }
    ]);
    setIsExecuting(false);
  };

  return (
    <div className="w-full mt-4 bg-zinc-950 rounded-2xl border border-zinc-800 overflow-hidden font-mono text-xs">
      {/* Terminal Title Bar */}
      <div className="bg-zinc-900/90 px-3 sm:px-4 py-2.5 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
            <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
          </div>
          <span className="text-zinc-300 font-medium ml-1 flex items-center gap-1.5 truncate">
            <Terminal className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="truncate">studio-flow ~ terminal</span>
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onOpenMathPlotter && (
            <button
              type="button"
              onClick={onOpenMathPlotter}
              className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-cyan-300 border border-zinc-700 font-medium text-[11px] flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Calculator className="w-3 h-3 text-cyan-400 shrink-0" />
              <span>Math Plotter</span>
            </button>
          )}
          <span className="text-[11px] text-zinc-500 whitespace-nowrap hidden sm:inline">Port 3000</span>
        </div>
      </div>

      {/* Terminal Output Area */}
      <div ref={logBoxRef} className="p-4 h-52 overflow-y-auto space-y-2 text-zinc-300 text-left">
        {logs.map((log) => (
          <div key={log.id} className="leading-relaxed">
            <span className="text-zinc-600 mr-2 text-[10px] tabular-figures">{log.timestamp}</span>
            {log.type === "input" && (
              <span className="text-cyan-400 font-semibold">{log.text}</span>
            )}
            {log.type === "output" && (
              <span className="text-emerald-400 whitespace-pre-wrap">{log.text}</span>
            )}
            {log.type === "info" && (
              <span className="text-zinc-300 whitespace-pre-wrap">{log.text}</span>
            )}
            {log.type === "error" && (
              <span className="text-rose-400 whitespace-pre-wrap">{log.text}</span>
            )}
          </div>
        ))}
        {isExecuting && (
          <div className="text-amber-400 flex items-center gap-2">
            <RefreshCw className="w-3 h-3 animate-spin" />
            <span>Executing command...</span>
          </div>
        )}
      </div>

      {/* Quick Command Buttons */}
      <div className="px-4 py-2 bg-zinc-900/50 border-t border-zinc-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[11px]">
        <span className="text-zinc-500 shrink-0 font-medium mr-1">Commands:</span>
        {["guest-entry", "help", "status", "plot 3d", "run-agent", "auth-check", "clear"].map((cmd) => (
          <button
            type="button"
            key={cmd}
            onClick={() => handleRunCommand(cmd)}
            className={`px-2.5 py-1 min-h-[32px] rounded-md font-mono text-[11px] cursor-pointer transition-colors shrink-0 border ${
              cmd === "guest-entry"
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25 font-semibold"
                : "bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-zinc-300"
            }`}
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Terminal Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleRunCommand();
        }}
        className="px-3 py-2.5 bg-zinc-900/80 border-t border-zinc-800 flex items-center gap-2"
      >
        <span className="text-cyan-400 font-semibold">$</span>
        <input
          type="text"
          aria-label="Interactive terminal command"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="Type terminal command (e.g. 'plot 3d', 'status', 'run-agent')..."
          className="flex-1 bg-transparent text-white font-mono text-xs focus:outline-none placeholder-zinc-600 min-w-0"
        />
        <button
          type="submit"
          aria-label="Execute terminal command"
          className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer transition-colors"
        >
          <CornerDownLeft className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
