import React, { useState, useEffect, useRef } from "react";
import {
  Activity,
  Zap,
  ArrowDownCircle,
  ArrowUpCircle,
  Gauge,
  Wifi,
  RefreshCw,
  X,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Globe2,
  Clock,
  ShieldAlert
} from "lucide-react";

interface NetworkSpeedTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme?: "light" | "dark" | string;
}

interface SpeedHistory {
  timestamp: string;
  ping: number;
  download: number;
  upload: number;
  jitter: number;
}

export const NetworkSpeedTestModal: React.FC<NetworkSpeedTestModalProps> = ({
  isOpen,
  onClose,
  theme = "dark"
}) => {
  const isDark = theme !== "light";
  const [testingState, setTestingState] = useState<"idle" | "ping" | "download" | "upload" | "complete" | "error">("idle");
  const [pingMs, setPingMs] = useState<number>(0);
  const [jitterMs, setJitterMs] = useState<number>(0);
  const [downloadMbps, setDownloadMbps] = useState<number>(0);
  const [uploadMbps, setUploadMbps] = useState<number>(0);
  const [progress, setProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<SpeedHistory[]>(() => {
    try {
      const saved = localStorage.getItem("network_speed_history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const runSpeedTest = async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const { signal } = controller;

    setTestingState("ping");
    setErrorMsg(null);
    setProgress(10);
    setPingMs(0);
    setJitterMs(0);
    setDownloadMbps(0);
    setUploadMbps(0);

    try {
      // 1. Measure Ping & Jitter via backend health telemetry
      const pings: number[] = [];
      for (let i = 0; i < 5; i++) {
        if (signal.aborted) return;
        const start = performance.now();
        const healthRes = await fetch(`/api/health?t=${Date.now()}_${i}`, {
          cache: "no-store",
          signal
        });
        if (!healthRes.ok) {
          throw new Error(`Health ping failed with HTTP ${healthRes.status}`);
        }
        const duration = Math.max(1, Math.round(performance.now() - start));
        pings.push(duration);
        await new Promise((res) => setTimeout(res, 60));
      }

      if (signal.aborted) return;

      const avgPing = Math.round(pings.reduce((a, b) => a + b, 0) / pings.length);
      const avgJitter = Math.round(
        pings.reduce((acc, val) => acc + Math.abs(val - avgPing), 0) / pings.length
      );
      setPingMs(avgPing);
      setJitterMs(avgJitter);
      setProgress(30);

      // 2. Measure Real Download Speed using backend streaming chunk telemetry
      setTestingState("download");
      const downloadSizes = [1048576, 2097152, 3145728]; // ~1MB, 2MB, 3MB test payloads
      let totalDownloaded = 0;
      const dlStartTime = performance.now();

      for (let idx = 0; idx < downloadSizes.length; idx++) {
        if (signal.aborted) return;
        const targetBytes = downloadSizes[idx];
        const localUrl = `/api/speedtest/download?bytes=${targetBytes}`;

        const response = await fetch(localUrl, { cache: "no-store", signal });
        if (!response.ok) {
          throw new Error(`Download probe failed (HTTP ${response.status})`);
        }

        if (response.body) {
          const reader = response.body.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (signal.aborted) {
              reader.cancel().catch(() => {});
              return;
            }
            if (done) break;
            if (value) {
              totalDownloaded += value.length;
              const elapsed = Math.max(0.05, (performance.now() - dlStartTime) / 1000);
              const liveMbps = Number(((totalDownloaded * 8) / (elapsed * 1000000)).toFixed(1));
              setDownloadMbps(liveMbps);
              setProgress(30 + Math.min(35, (totalDownloaded / 6291456) * 35));
            }
          }
        } else {
          const buf = await response.arrayBuffer();
          totalDownloaded += buf.byteLength;
        }
      }

      if (totalDownloaded <= 0) {
        throw new Error("Download test transferred 0 bytes from server.");
      }

      const totalDlSeconds = Math.max(0.05, (performance.now() - dlStartTime) / 1000);
      const finalDownload = Number(((totalDownloaded * 8) / (totalDlSeconds * 1000000)).toFixed(1));
      setDownloadMbps(finalDownload);
      setProgress(65);

      // 3. Measure Real Upload Speed with backend upload endpoint
      setTestingState("upload");
      const ulStartTime = performance.now();
      let totalUploaded = 0;
      const uploadChunkSize = 1048576; // 1MB payload
      const uploadPayload = new Uint8Array(uploadChunkSize);
      for (let b = 0; b < uploadPayload.length; b += 1024) {
        uploadPayload[b] = b % 256;
      }

      for (let step = 0; step < 2; step++) {
        if (signal.aborted) return;
        const localUlRes = await fetch("/api/speedtest/upload", {
          method: "POST",
          body: uploadPayload,
          headers: { "Content-Type": "application/octet-stream" },
          signal
        });
        if (!localUlRes.ok) {
          throw new Error(`Upload probe failed (HTTP ${localUlRes.status})`);
        }
        const ulJson = await localUlRes.json().catch(() => null);
        totalUploaded += Number(ulJson?.bytesReceived) || uploadChunkSize;
        const elapsed = Math.max(0.05, (performance.now() - ulStartTime) / 1000);
        const liveMbps = Number(((totalUploaded * 8) / (elapsed * 1000000)).toFixed(1));
        setUploadMbps(liveMbps);
        setProgress(65 + (step + 1) * 16);
      }

      if (totalUploaded <= 0) {
        throw new Error("Upload test confirmed 0 bytes received by server.");
      }

      const totalUlSeconds = Math.max(0.05, (performance.now() - ulStartTime) / 1000);
      const finalUpload = Number(((totalUploaded * 8) / (totalUlSeconds * 1000000)).toFixed(1));
      setUploadMbps(finalUpload);
      setProgress(100);
      setTestingState("complete");

      const newRecord: SpeedHistory = {
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        ping: avgPing,
        download: finalDownload,
        upload: finalUpload,
        jitter: avgJitter
      };

      setHistory((prev) => {
        const updated = [newRecord, ...prev].slice(0, 5);
        try {
          localStorage.setItem("network_speed_history", JSON.stringify(updated));
        } catch {}
        return updated;
      });
    } catch (err: any) {
      if (signal.aborted || err?.name === "AbortError") return;
      setTestingState("error");
      setProgress(0);
      setErrorMsg(err?.message || "Unable to complete live bandwidth probe against the backend.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Real-Time Network Speed and Latency Diagnostic"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[130] p-4"
    >
      <div
        className={`w-full max-w-xl max-h-[90vh] rounded-2xl border shadow-2xl overflow-hidden flex flex-col ${
          isDark ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        {/* Header */}
        <div
          className={`p-4 px-6 border-b flex items-center justify-between ${
            isDark ? "border-zinc-800/80 bg-zinc-950/50" : "border-slate-200 bg-slate-50"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold flex items-center gap-1.5 truncate">
                Real-Time Network Speed & Latency Diagnostic
              </h3>
              <p className={`text-[11px] truncate ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                Measure real bandwidth, ping response times, and upload throughput
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Network Speed Test"
            className={`p-1.5 rounded-lg cursor-pointer transition-colors shrink-0 ${
              isDark ? "hover:bg-zinc-800 text-zinc-400 hover:text-white" : "hover:bg-slate-200 text-slate-500 hover:text-slate-900"
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Speedometer Gauge Visualizer */}
        <div className="p-5 sm:p-6 space-y-5 flex-1 overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div
            className={`relative p-6 rounded-2xl border text-center flex flex-col items-center justify-center space-y-4 ${
              isDark ? "bg-zinc-950 border-zinc-800/80" : "bg-slate-50 border-slate-200"
            }`}
          >
            {/* Circular Gauge / Status Display */}
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  className={isDark ? "text-zinc-800" : "text-slate-200"}
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeDasharray={251.2}
                  strokeDashoffset={251.2 - (251.2 * progress) / 100}
                  strokeLinecap="round"
                  className={`transition-all duration-300 ${
                    testingState === "download"
                      ? "text-sky-500"
                      : testingState === "upload"
                      ? "text-blue-500"
                      : testingState === "complete"
                      ? "text-emerald-500"
                      : testingState === "error"
                      ? "text-rose-500"
                      : "text-amber-500"
                  }`}
                  fill="transparent"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                {(testingState === "idle" || testingState === "error") && (
                  <button
                    type="button"
                    onClick={runSpeedTest}
                    className={`p-4 rounded-full font-extrabold text-sm shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                      isDark ? "bg-zinc-100 hover:bg-white text-zinc-950" : "bg-slate-900 hover:bg-slate-800 text-white"
                    }`}
                  >
                    <Zap className="w-6 h-6" />
                    <span>{testingState === "error" ? "RETRY TEST" : "START TEST"}</span>
                  </button>
                )}

                {testingState !== "idle" && testingState !== "error" && (
                  <div className="space-y-0.5">
                    <span className={`text-3xl font-black font-mono tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                      {testingState === "download"
                        ? downloadMbps
                        : testingState === "upload"
                        ? uploadMbps
                        : testingState === "ping"
                        ? pingMs
                        : downloadMbps}
                    </span>
                    <span className={`text-[10px] font-bold block uppercase ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                      {testingState === "ping" ? "ms Ping" : "Mbps"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Test Stage Progress Label */}
            <div className="flex items-center gap-2">
              {testingState !== "idle" && testingState !== "complete" && testingState !== "error" && (
                <RefreshCw className="w-4 h-4 text-sky-400 animate-spin" />
              )}
              <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? "text-zinc-300" : "text-slate-700"}`}>
                {testingState === "idle" && "Ready to Test Connection Speed"}
                {testingState === "ping" && "Pinging Cloud Edge Servers..."}
                {testingState === "download" && "Testing Download Bandwidth..."}
                {testingState === "upload" && "Testing Upload Bandwidth..."}
                {testingState === "complete" && "Speed Diagnostic Complete!"}
                {testingState === "error" && "Diagnostic Probe Interrupted"}
              </span>
            </div>
          </div>

          {/* Metric Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className={`p-3 rounded-xl border space-y-1 ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
              <span className={`text-[10px] font-bold uppercase flex items-center gap-1 ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                <Clock className="w-3 h-3 text-sky-400" /> Ping
              </span>
              <p className="text-base font-bold font-mono text-sky-500">{pingMs} <span className="text-xs">ms</span></p>
            </div>

            <div className={`p-3 rounded-xl border space-y-1 ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
              <span className={`text-[10px] font-bold uppercase flex items-center gap-1 ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                <Activity className="w-3 h-3 text-amber-400" /> Jitter
              </span>
              <p className="text-base font-bold font-mono text-amber-500">{jitterMs} <span className="text-xs">ms</span></p>
            </div>

            <div className={`p-3 rounded-xl border space-y-1 ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
              <span className={`text-[10px] font-bold uppercase flex items-center gap-1 ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                <ArrowDownCircle className="w-3 h-3 text-emerald-400" /> Download
              </span>
              <p className="text-base font-bold font-mono text-emerald-500">{downloadMbps} <span className="text-xs">Mbps</span></p>
            </div>

            <div className={`p-3 rounded-xl border space-y-1 ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
              <span className={`text-[10px] font-bold uppercase flex items-center gap-1 ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                <ArrowUpCircle className="w-3 h-3 text-blue-400" /> Upload
              </span>
              <p className="text-base font-bold font-mono text-blue-500">{uploadMbps} <span className="text-xs">Mbps</span></p>
            </div>
          </div>

          {/* Speed Test History Log */}
          {history.length > 0 && (
            <div className={`space-y-2 pt-2 border-t ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
              <h4 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
                <BarChart3 className="w-3.5 h-3.5 text-sky-400" /> Recent Diagnostic Logs
              </h4>
              <div className="space-y-1.5 font-mono text-[11px]">
                {history.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg border flex flex-wrap items-center justify-between gap-2 ${
                      isDark ? "bg-zinc-950 border-zinc-800/60 text-zinc-300" : "bg-slate-50 border-slate-200 text-slate-700"
                    }`}
                  >
                    <span className="text-zinc-500 font-sans text-[10px]">{item.timestamp}</span>
                    <span className="text-sky-500">Ping: {item.ping}ms</span>
                    <span className="text-emerald-500">DL: {item.download}Mbps</span>
                    <span className="text-blue-500">UL: {item.upload}Mbps</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div
          className={`p-4 border-t flex justify-between items-center gap-2 ${
            isDark ? "border-zinc-800 bg-zinc-950/60" : "border-slate-200 bg-slate-50"
          }`}
        >
          <span className={`text-[11px] flex items-center gap-1 ${isDark ? "text-zinc-400" : "text-slate-500"}`}>
            <Globe2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> Real Streaming Probe (/api/speedtest)
          </span>
          <button
            type="button"
            onClick={runSpeedTest}
            disabled={testingState !== "idle" && testingState !== "complete" && testingState !== "error"}
            className={`px-4 py-2 rounded-xl disabled:opacity-50 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              isDark ? "bg-zinc-100 hover:bg-white text-zinc-950" : "bg-slate-900 hover:bg-slate-800 text-white"
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testingState !== "idle" && testingState !== "complete" && testingState !== "error" ? "animate-spin" : ""}`} />
            {testingState === "idle" ? "Start Diagnostic" : "Re-Test Connection"}
          </button>
        </div>
      </div>
    </div>
  );
};
