import React, { useState, useEffect, useRef } from "react";
import { CornerDownLeft, RefreshCw, Calculator } from "lucide-react";

interface CommandLog {
  id: string;
  type: "input" | "output" | "error" | "info";
  text: string;
  timestamp: string;
}

export const HeroInteractiveTerminal: React.FC<{
  onLaunchWorkspace?: () => void;
  onOpenMathPlotter?: () => void;
  theme?: "light" | "dark";
}> = ({ onLaunchWorkspace, onOpenMathPlotter, theme = "dark" }) => {
  const isLight = theme === "light";
  const [command, setCommand] = useState<string>("");
  const [logs, setLogs] = useState<CommandLog[]>([
    {
      id: "1",
      type: "info",
      text: "Studio Flow interactive console ready.",
      timestamp: new Date().toLocaleTimeString()
    },
    {
      id: "2",
      type: "info",
      text: "Run 'status', 'run-agent', 'auth-check', 'share-file', 'plot 3d', or 'help'.",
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
        outputText = `Commands:
  guest-entry    Open guest workspace immediately
  status         Check /api/health server uptime and runtime state
  run-agent      Fetch live /api/system/token-savings and /api/leetcode/neal_wu
  plot 3d        Launch interactive 2D/3D Math Plotter
  auth-check     Inspect current /api/auth/me session state
  share-file     Check live /api/openrouter/models index
  clear          Clear output`;
      } else if (lower === "guest" || lower === "guest-entry" || lower === "launch" || lower === "enter") {
        outputText = "Opening guest workspace...";
        if (onLaunchWorkspace) {
          setTimeout(() => onLaunchWorkspace(), 250);
        }
      } else if (lower === "status") {
        const res = await fetch("/api/health", { credentials: "include" });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) {
          throw new Error(`Health check returned HTTP ${res.status}`);
        }
        const mins = Math.floor(Number(data.uptimeSeconds || 0) / 60);
        outputText = `Status: ${String(data.status || "ok")}
Uptime: ${mins}m (${Math.round(Number(data.uptimeSeconds || 0))}s)
Server AI Key: ${data.aiConfigured ? "Configured" : "Not configured (BYOK enabled)"}
Environment: ${data.nodeEnv || "development"}`;
      } else if (lower === "run-agent") {
        const [savingsRes, lcRes] = await Promise.all([
          fetch("/api/system/token-savings", { credentials: "include" }).catch(() => null),
          fetch("/api/leetcode/neal_wu", { credentials: "include" }).catch(() => null)
        ]);
        const savings = savingsRes && savingsRes.ok ? await savingsRes.json().catch(() => null) : null;
        const lc = lcRes && lcRes.ok ? await lcRes.json().catch(() => null) : null;
        outputText = `Token Cache Hits: ${savings?.totalSystemCacheHits ?? 0} (${savings?.totalSystemTokensSaved ?? 0} tokens saved)
LeetCode Proxy ('neal_wu'): ${
          lc?.matchedUser?.username
            ? `Verified (${lc?.matchedUser?.submitStats?.acSubmissionNum?.[0]?.count ?? "active"} solved)`
            : "Proxy reachable"
        }`;
      } else if (lower === "plot 3d" || lower === "plot") {
        outputText = "Opening Math Plotter...";
        if (onOpenMathPlotter) {
          setTimeout(() => onOpenMathPlotter(), 200);
        }
      } else if (lower === "auth-check") {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        const data = await res.json().catch(() => null);
        outputText = res.ok && data?.authenticated
          ? `Authenticated: true (${data.isGuest ? "Guest Session" : data.user?.email || "Verified User"})
User ID: ${data.user?.id || "session"}`
          : "Authenticated: false (Guest session starts on workspace entry)";
      } else if (lower === "share-file") {
        const res = await fetch("/api/openrouter/models", { credentials: "include" });
        const data = await res.json().catch(() => null);
        const count = Array.isArray(data?.data) ? data.data.length : 0;
        outputText = `OpenRouter Models Indexed: ${count}
Upload endpoint ready at /api/share/upload`;
      } else if (lower === "clear") {
        setLogs([]);
        setIsExecuting(false);
        return;
      } else {
        outputText = `Unknown command '${rawCmd}'. Type 'help' for valid commands.`;
        outputType = "error";
      }
    } catch (err: any) {
      outputText = `Error: ${err?.message || "Failed to reach backend service."}`;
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
    <div
      className={`w-full rounded-xl border overflow-hidden font-mono text-xs ${
        isLight ? "bg-white border-zinc-200 text-zinc-900 shadow-sm" : "bg-[#101115] border-zinc-800 text-zinc-100"
      }`}
    >
      {/* Minimal Console Header */}
      <div
        className={`px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
          isLight ? "border-zinc-200 bg-zinc-50 text-zinc-600" : "border-zinc-800 bg-[#14161b] text-zinc-400"
        }`}
      >
        <span className={`text-[11px] font-medium ${isLight ? "text-zinc-700" : "text-zinc-300"}`}>studio-flow ~ console</span>
        <div className="flex items-center gap-3 shrink-0">
          {onOpenMathPlotter && (
            <button
              type="button"
              onClick={onOpenMathPlotter}
              className={`text-[11px] flex items-center gap-1 cursor-pointer transition-colors ${
                isLight ? "text-blue-600 hover:text-blue-700" : "text-sky-400 hover:text-sky-300"
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Open Math Plotter</span>
            </button>
          )}
        </div>
      </div>

      {/* Console Output */}
      <div ref={logBoxRef} className={`p-4 sm:p-5 h-60 overflow-y-auto space-y-2 text-left ${isLight ? "text-zinc-700" : "text-zinc-300"}`}>
        {logs.map((log) => (
          <div key={log.id} className="leading-relaxed">
            <span className={`mr-2.5 text-[10px] tabular-figures ${isLight ? "text-zinc-400" : "text-zinc-600"}`}>{log.timestamp}</span>
            {log.type === "input" && <span className={`font-medium ${isLight ? "text-blue-700" : "text-sky-300"}`}>{log.text}</span>}
            {log.type === "output" && <span className={`whitespace-pre-wrap ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>{log.text}</span>}
            {log.type === "info" && <span className="text-zinc-500 whitespace-pre-wrap">{log.text}</span>}
            {log.type === "error" && <span className={`whitespace-pre-wrap ${isLight ? "text-rose-700" : "text-rose-400"}`}>{log.text}</span>}
          </div>
        ))}
        {isExecuting && (
          <div className="text-zinc-500 flex items-center gap-2">
            <RefreshCw className="w-3 h-3 animate-spin" />
            <span>Running...</span>
          </div>
        )}
      </div>

      {/* Quick Command Strip */}
      <div className={`px-4 py-2 border-t flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] ${isLight ? "border-zinc-200" : "border-zinc-800"}`}>
        <span className="text-zinc-500 shrink-0">Try:</span>
        {["status", "run-agent", "auth-check", "plot 3d", "guest-entry", "clear"].map((cmd) => (
          <button
            type="button"
            key={cmd}
            onClick={() => handleRunCommand(cmd)}
            className={`transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
              isLight ? "text-zinc-600 hover:text-zinc-900" : "text-zinc-400 hover:text-white"
            }`}
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Input Row */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleRunCommand();
        }}
        className={`px-4 py-2.5 border-t flex items-center gap-2.5 ${
          isLight ? "border-zinc-200 bg-zinc-50" : "border-zinc-800 bg-[#0d0e12]"
        }`}
      >
        <span className={`font-medium ${isLight ? "text-blue-600" : "text-sky-400"}`}>$</span>
        <input
          type="text"
          aria-label="Interactive terminal command"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="Type a command (e.g. status, run-agent, plot 3d)..."
          className={`flex-1 bg-transparent font-mono text-xs focus:outline-none min-w-0 ${
            isLight ? "text-zinc-900 placeholder-zinc-400" : "text-white placeholder-zinc-600"
          }`}
        />
        <button
          type="submit"
          aria-label="Execute terminal command"
          className={`p-1.5 rounded-md cursor-pointer transition-colors ${
            isLight ? "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200" : "text-zinc-300 hover:text-white hover:bg-zinc-800"
          }`}
        >
          <CornerDownLeft className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
