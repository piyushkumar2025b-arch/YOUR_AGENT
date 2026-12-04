import React, { useState, useEffect } from "react";
import { Activity, Server, RefreshCw, Wifi } from "lucide-react";

export const LiveSystemBenchmarkConsole: React.FC = () => {
  const [latency, setLatency] = useState<number | null>(null);
  const [status, setStatus] = useState<"connecting" | "online" | "degraded">("connecting");
  const [lastCheck, setLastCheck] = useState<string>("");

  const checkHealth = async () => {
    const start = performance.now();
    try {
      const res = await fetch("/api/health");
      const elapsed = Math.round(performance.now() - start);
      if (res.ok) {
        setLatency(elapsed);
        setStatus("online");
      } else {
        setLatency(elapsed);
        setStatus("degraded");
      }
    } catch {
      setLatency(null);
      setStatus("degraded");
    } finally {
      setLastCheck(new Date().toLocaleTimeString());
    }
  };

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  const isOnline = status === "online";
  const isConnecting = status === "connecting";

  return (
    <div className="w-full bg-zinc-900/60 rounded-2xl border border-zinc-800/90 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 font-mono text-xs">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-indigo-400 shrink-0">
          <Activity className="w-4 h-4" />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-white text-sm font-sans">Runtime Health Diagnostic</span>
            <span className={`text-[11px] font-semibold ${
              isOnline
                ? "text-emerald-400"
                : isConnecting
                ? "text-amber-300"
                : "text-rose-400"
            }`}>
              {isOnline ? "Port 3000 Connected" : isConnecting ? "Checking..." : "Connection Degraded"}
            </span>
          </div>
          <div className="text-zinc-400 text-[11px] mt-0.5 flex flex-wrap items-center gap-2 tabular-figures">
            <span className="truncate">{typeof window !== "undefined" ? window.location.host : "localhost:3000"}</span>
            <span>&bull;</span>
            <span>Checked {lastCheck || "Pending"}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2 bg-zinc-950 px-3 py-2 rounded-xl border border-zinc-800">
          <Wifi className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <div>
            <div className="text-[10px] text-zinc-500 uppercase">API Latency</div>
            <div className="font-semibold text-white text-xs tabular-figures">
              {latency !== null ? `${latency} ms` : isConnecting ? "Measuring..." : "Unreachable"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-zinc-950 px-3 py-2 rounded-xl border border-zinc-800">
          <Server className={`w-3.5 h-3.5 shrink-0 ${isOnline ? "text-emerald-400" : isConnecting ? "text-amber-400" : "text-rose-400"}`} />
          <div>
            <div className="text-[10px] text-zinc-500 uppercase">Server</div>
            <div className={`font-semibold text-xs ${isOnline ? "text-emerald-400" : isConnecting ? "text-amber-300" : "text-rose-400"}`}>
              {isOnline ? "Operational" : isConnecting ? "Connecting" : "Offline"}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={checkHealth}
          aria-label="Refresh Health Check"
          className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
          title="Refresh Health Check"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
