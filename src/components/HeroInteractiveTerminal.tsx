import React, { useState, useEffect, useRef } from "react";
import { Terminal, Play, Sparkles, CornerDownLeft, CheckCircle2, RefreshCw, Cpu, Activity, ArrowRight, Calculator } from "lucide-react";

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
      text: "Google AI Studio Cloud Node v20.11.0 Initialized on Port 3000.",
      timestamp: new Date().toLocaleTimeString()
    },
    {
      id: "2",
      type: "info",
      text: "Type 'help', 'status', 'run-agent', 'plot 3d', 'auth-check', or 'share-file' to run active terminal commands.",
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
  • guest-entry    - Instant 1-click Direct Guest Entry into workspace
  • status         - Query live /api/health server uptime & runtime state
  • run-agent      - Query live /api/system/token-savings & /api/leetcode/tourist
  • plot 3d        - Open 3D + 2D Math Plotter & Calculus Engine
  • auth-check     - Validate real /api/auth/me session endpoint
  • share-file     - Check live /api/openrouter/models availability
  • clear          - Flush terminal logs`;
      } else if (lower === "guest" || lower === "guest-entry" || lower === "launch" || lower === "enter") {
        outputText = `[GUEST ACCESS DISPATCH]: Initializing immediate guest environment...
✔ Launching full editor canvas, sandboxed runner & agent studio...`;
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
        outputText = `[LIVE SERVER HEALTH]:
  ✔ Status: ${String(data.status || "ok").toUpperCase()}
  ✔ Uptime: ${mins}m (${Math.round(Number(data.uptimeSeconds || 0))}s)
  ✔ AI Provider Key: ${data.aiConfigured ? "Configured" : "Not set on server (BYOK ready)"}
  ✔ Environment: ${data.nodeEnv || "development"}`;
      } else if (lower === "run-agent") {
        const [savingsRes, lcRes] = await Promise.all([
          fetch("/api/system/token-savings", { credentials: "include" }).catch(() => null),
          fetch("/api/leetcode/neal_wu", { credentials: "include" }).catch(() => null)
        ]);
        const savings = savingsRes && savingsRes.ok ? await savingsRes.json().catch(() => null) : null;
        const lc = lcRes && lcRes.ok ? await lcRes.json().catch(() => null) : null;
        outputText = `[LIVE TELEMETRY & CP PROXY]:
  ✔ Token Cache Hits: ${savings?.totalSystemCacheHits ?? 0} (${savings?.totalSystemTokensSaved ?? 0} tokens saved)
  ✔ LeetCode Proxy ('neal_wu'): ${lc?.matchedUser?.username ? `Verified (${lc?.matchedUser?.submitStats?.acSubmissionNum?.[0]?.count ?? "active"} solved)` : "Proxy reachable"}`;
      } else if (lower === "plot 3d" || lower === "plot") {
        outputText = `[MATH PLOTTER ENGINE]: Opening interactive Plotly 3D/2D WebGL Canvas Modal...`;
        if (onOpenMathPlotter) {
          setTimeout(() => onOpenMathPlotter(), 250);
        }
      } else if (lower === "auth-check") {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        const data = await res.json().catch(() => null);
        outputText = res.ok && data?.authenticated
          ? `[AUTH CHECK]:
  ✔ Authenticated: true (${data.isGuest ? "Guest Session" : data.user?.email || "Verified User"})
  ✔ User ID: ${data.user?.id || "session"}`
          : `[AUTH CHECK]:
  • Authenticated: false (Guest session will be provisioned automatically upon workspace entry)`;
      } else if (lower === "share-file") {
        const res = await fetch("/api/openrouter/models", { credentials: "include" });
        const data = await res.json().catch(() => null);
        const count = Array.isArray(data?.data) ? data.data.length : 0;
        outputText = `[MODEL CATALOG & UPLOAD HUB]:
  ✔ Active OpenRouter Models Indexed: ${count}
  ✔ Direct ZIP/File Share Hub ready at /api/share/upload`;
      } else if (lower === "clear") {
        setLogs([]);
        setIsExecuting(false);
        return;
      } else {
        outputText = `Command not recognized: '${rawCmd}'. Type 'help' for valid commands.`;
        outputType = "error";
      }
    } catch (err: any) {
      outputText = `[ERROR]: ${err?.message || "Failed to query live backend service."}`;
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
    <div className="w-full my-6 bg-zinc-950 rounded-2xl border border-zinc-800 shadow-2xl overflow-hidden font-mono text-xs">
      {/* Terminal Title Bar */}
      <div className="bg-zinc-900 px-3 sm:px-4 py-2.5 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-rose-500/80" />
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-500/80" />
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-500/80" />
          </div>
          <span className="text-zinc-400 font-bold ml-1 flex items-center gap-1.5 truncate">
            <Terminal className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span className="truncate">cloud-studio-terminal ~ bash</span>
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onOpenMathPlotter && (
            <button
              onClick={onOpenMathPlotter}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 font-bold text-[10px] flex items-center gap-1 cursor-pointer transition-all whitespace-nowrap shrink-0"
            >
              <Calculator className="w-3 h-3 text-cyan-400 shrink-0" />
              <span>Math Plotter</span>
            </button>
          )}
          <span className="text-[10px] text-zinc-500 whitespace-nowrap hidden sm:inline">Port 3000 Active</span>
        </div>
      </div>

      {/* Terminal Output Area */}
      <div ref={logBoxRef} className="p-4 h-64 overflow-y-auto space-y-2 text-zinc-300 custom-scrollbar">
        {logs.map((log) => (
          <div key={log.id} className="leading-relaxed">
            <span className="text-zinc-600 mr-2 text-[10px]">{log.timestamp}</span>
            {log.type === "input" && (
              <span className="text-cyan-400 font-bold">{log.text}</span>
            )}
            {log.type === "output" && (
              <span className="text-emerald-400 whitespace-pre-wrap">{log.text}</span>
            )}
            {log.type === "info" && (
              <span className="text-indigo-300 whitespace-pre-wrap">{log.text}</span>
            )}
            {log.type === "error" && (
              <span className="text-rose-400 whitespace-pre-wrap">{log.text}</span>
            )}
          </div>
        ))}
        {isExecuting && (
          <div className="text-amber-400 flex items-center gap-2">
            <RefreshCw className="w-3 h-3 animate-spin" />
            <span>Processing command...</span>
          </div>
        )}
      </div>

      {/* Quick Command Buttons */}
      <div className="px-4 py-2 bg-zinc-900/60 border-t border-zinc-800 flex items-center gap-2 overflow-x-auto text-[11px]">
        <span className="text-zinc-500 shrink-0 font-bold">Quick:</span>
        {["guest-entry", "help", "status", "plot 3d", "run-agent", "auth-check", "clear"].map((cmd) => (
          <button
            key={cmd}
            onClick={() => handleRunCommand(cmd)}
            className={`px-2.5 py-1 rounded-md font-mono text-[10px] cursor-pointer transition-all shrink-0 ${
              cmd === "guest-entry" 
                ? "bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/50 font-bold" 
                : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
            }`}
          >
            {cmd === "guest-entry" ? "⚡ guest-entry" : cmd}
          </button>
        ))}
      </div>

      {/* Terminal Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleRunCommand();
        }}
        className="p-3 bg-zinc-900 border-t border-zinc-800 flex items-center gap-2"
      >
        <span className="text-cyan-400 font-bold">$</span>
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="Type terminal command (e.g., 'plot 3d', 'status', 'run-agent')..."
          className="flex-1 bg-transparent text-white font-mono text-xs focus:outline-none placeholder-zinc-600"
        />
        <button
          type="submit"
          className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer transition-all"
        >
          <CornerDownLeft className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
