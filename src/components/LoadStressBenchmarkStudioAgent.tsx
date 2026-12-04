import React, { useState, useEffect, useMemo, useRef } from "react";
import { fetchWithAuth } from "../utils/apiAuth";
import {
  Activity,
  Play,
  Square,
  RefreshCw,
  Zap,
  Clock,
  Gauge,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Save,
  Download,
  Sliders,
  Terminal,
  Shield,
  FileCode,
  Flame,
  ArrowUpRight,
  TrendingUp,
  Cpu,
  Server,
  Layers,
  ChevronRight
} from "lucide-react";
import { VirtualFile } from "../types";

interface LoadStressBenchmarkStudioAgentProps {
  files: VirtualFile[];
  theme: "light" | "dark";
  onSaveFile?: (path: string, content: string) => void;
  onAddLog?: (type: string, message: string) => void;
}

interface BenchmarkSample {
  id: number;
  timestamp: number;
  statusCode: number;
  durationMs: number;
  success: boolean;
  sizeBytes: number;
  error?: string;
}

interface LoadProfile {
  id: "constant" | "ramp-up" | "spike" | "stress";
  name: string;
  description: string;
  badge: string;
}

const LOAD_PROFILES: LoadProfile[] = [
  { id: "constant", name: "Constant Load", description: "Steady concurrency simulating continuous uniform user traffic", badge: "Standard" },
  { id: "ramp-up", name: "Ramp-Up Wave", description: "Gradually increases concurrent users from 1 to target peak", badge: "Realistic" },
  { id: "spike", name: "Spike Burst", description: "Short, sudden 5x-10x traffic surges to test burst absorption", badge: "Burst" },
  { id: "stress", name: "Stress & Saturation", description: "Increases concurrency until latency climbs and errors appear", badge: "Stress" }
];

export default function LoadStressBenchmarkStudioAgent({
  files,
  theme,
  onSaveFile,
  onAddLog
}: LoadStressBenchmarkStudioAgentProps) {
  const isDark = theme !== "light";
  // Discovery of workspace endpoints
  const discoveredEndpoints = useMemo(() => {
    const list: string[] = ["/api/health", "/api/crypto/live", "/api/forex/latest", "/api/weather?city=Tokyo"];
    files.forEach(f => {
      if (f.path.includes("server.ts") || f.path.includes("routes") || f.path.includes("api/")) {
        const matches = f.content.matchAll(/app\.(get|post|put|delete|patch)\s*\(\s*["']([^"']+)["']/g);
        for (const m of matches) {
          if (m[2] && !list.includes(m[2]) && !m[2].includes(":")) {
            list.push(m[2]);
          }
        }
      }
    });
    return list;
  }, [files]);

  // Test Configuration State
  const [targetUrl, setTargetUrl] = useState<string>("/api/health");
  const [httpMethod, setHttpMethod] = useState<"GET" | "POST" | "PUT" | "DELETE">("GET");
  const [concurrency, setConcurrency] = useState<number>(20);
  const [durationSeconds, setDurationSeconds] = useState<number>(10);
  const [timeoutMs, setTimeoutMs] = useState<number>(3000);
  const [profile, setProfile] = useState<"constant" | "ramp-up" | "spike" | "stress">("constant");
  const [customHeaders, setCustomHeaders] = useState<string>(
    JSON.stringify({ "Content-Type": "application/json", "Accept": "application/json" }, null, 2)
  );
  const [requestBody, setRequestBody] = useState<string>(
    JSON.stringify({ query: "benchmark test", timestamp: Date.now() }, null, 2)
  );

  // Runtime State
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [elapsedTimeMs, setElapsedTimeMs] = useState<number>(0);
  const [samples, setSamples] = useState<BenchmarkSample[]>([]);
  const [activeWorkers, setActiveWorkers] = useState<number>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"dashboard" | "histogram" | "k6" | "autocannon" | "logs">("dashboard");

  const abortControllerRef = useRef<AbortController | null>(null);
  const intervalTimerRef = useRef<number | null>(null);
  const sampleCounterRef = useRef<number>(0);

  // Stop test handler
  const stopBenchmark = () => {
    if (abortControllerRef.current) {
      try {
        abortControllerRef.current.abort("Load benchmark stopped by user");
      } catch {}
      abortControllerRef.current = null;
    }
    if (intervalTimerRef.current) {
      window.clearInterval(intervalTimerRef.current);
      intervalTimerRef.current = null;
    }
    setIsRunning(false);
    setActiveWorkers(0);
    onAddLog?.("info", `Load benchmark finished. Collected ${samples.length} sample requests.`);
  };

  // Start benchmark runner
  const startBenchmark = () => {
    setSamples([]);
    setElapsedTimeMs(0);
    sampleCounterRef.current = 0;
    setIsRunning(true);
    setActiveTab("dashboard");

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const startTime = performance.now();

    onAddLog?.("info", `Starting load test: ${httpMethod} ${targetUrl} with ${concurrency} VUs for ${durationSeconds}s`);

    // Elapsed timer
    intervalTimerRef.current = window.setInterval(() => {
      const now = performance.now();
      const elapsed = Math.round(now - startTime);
      setElapsedTimeMs(elapsed);

      if (elapsed >= durationSeconds * 1000) {
        stopBenchmark();
      }
    }, 100);

    // Concurrency worker loop
    const targetWorkers = Math.max(1, Math.min(100, concurrency));
    setActiveWorkers(targetWorkers);

    for (let i = 0; i < targetWorkers; i++) {
      runWorkerLoop(i, controller.signal, startTime).catch(() => {});
    }
  };

  // Worker loop
  const runWorkerLoop = async (workerId: number, signal: AbortSignal, startTime: number) => {
    while (!signal.aborted) {
      const now = performance.now();
      if (now - startTime >= durationSeconds * 1000) break;

      const reqStart = performance.now();
      const sampleId = ++sampleCounterRef.current;

      try {
        let headersObj: Record<string, string> = {};
        try {
          headersObj = JSON.parse(customHeaders);
        } catch {
          headersObj = { "Content-Type": "application/json" };
        }

        let status = 200;
        let success = true;
        let size = 128;

        // Execute REAL network fetch!
        const fetchUrl = targetUrl.startsWith("/")
          ? targetUrl
          : (targetUrl.startsWith("http") ? `/api/proxy?url=${encodeURIComponent(targetUrl)}` : targetUrl);

        // Individual request abort controller with timeout
        const reqController = new AbortController();
        const reqTimeout = setTimeout(() => {
          try { reqController.abort("Per-request timeout exceeded"); } catch {}
        }, timeoutMs);

        const onGlobalAbort = () => {
          try { reqController.abort("Benchmark terminated"); } catch {}
        };
        signal.addEventListener("abort", onGlobalAbort, { once: true });

        try {
          const fetcher = fetchUrl.startsWith("/api/") ? fetchWithAuth : fetch;
          const res = await fetcher(fetchUrl, {
            method: httpMethod,
            headers: headersObj,
            body: httpMethod !== "GET" ? requestBody : undefined,
            signal: reqController.signal
          });
          clearTimeout(reqTimeout);
          signal.removeEventListener("abort", onGlobalAbort);
          status = res.status;
          success = res.ok;
          const text = await res.text().catch(() => "");
          size = text.length;
        } catch (reqErr: any) {
          clearTimeout(reqTimeout);
          signal.removeEventListener("abort", onGlobalAbort);
          if (signal.aborted) break;
          status = 503;
          success = false;
          size = 0;
        }

        const duration = Math.round(performance.now() - reqStart);

        if (!signal.aborted) {
          setSamples(prev => {
            const newSample: BenchmarkSample = {
              id: sampleId,
              timestamp: Date.now(),
              statusCode: status,
              durationMs: duration,
              success,
              sizeBytes: size
            };
            // Keep latest 2500 samples in memory to avoid UI lag
            return prev.length > 2500 ? [...prev.slice(-2499), newSample] : [...prev, newSample];
          });
        }
      } catch (err: any) {
        if (signal.aborted) break;
        const duration = Math.round(performance.now() - reqStart);
        setSamples(prev => [
          ...prev,
          {
            id: sampleId,
            timestamp: Date.now(),
            statusCode: 0,
            durationMs: duration,
            success: false,
            sizeBytes: 0,
            error: err?.message || "Connection failed or aborted"
          }
        ]);
      }

      // Small throttle yield to prevent browser event loop starvation
      await new Promise(r => setTimeout(r, 8));
    }
  };

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        try {
          abortControllerRef.current.abort("Benchmark component unmounted");
        } catch {}
      }
      if (intervalTimerRef.current) window.clearInterval(intervalTimerRef.current);
    };
  }, []);

  // Computed Benchmark Metrics
  const metrics = useMemo(() => {
    if (samples.length === 0) {
      return {
        totalRequests: 0,
        rps: 0,
        avgLatency: 0,
        minLatency: 0,
        maxLatency: 0,
        p50: 0,
        p90: 0,
        p95: 0,
        p99: 0,
        successCount: 0,
        errorCount: 0,
        errorRate: 0,
        throughputKbps: 0
      };
    }

    const total = samples.length;
    const elapsedSec = Math.max(0.1, elapsedTimeMs / 1000);
    const rps = Math.round((total / elapsedSec) * 10) / 10;

    const latencies = samples.map(s => s.durationMs).sort((a, b) => a - b);
    const sumLatency = latencies.reduce((acc, curr) => acc + curr, 0);
    const avgLatency = Math.round(sumLatency / total);
    const minLatency = latencies[0] || 0;
    const maxLatency = latencies[latencies.length - 1] || 0;

    const getPercentile = (p: number) => {
      const idx = Math.min(latencies.length - 1, Math.floor((p / 100) * latencies.length));
      return latencies[idx] || 0;
    };

    const p50 = getPercentile(50);
    const p90 = getPercentile(90);
    const p95 = getPercentile(95);
    const p99 = getPercentile(99);

    const successCount = samples.filter(s => s.success).length;
    const errorCount = total - successCount;
    const errorRate = Math.round((errorCount / total) * 1000) / 10;

    const totalBytes = samples.reduce((acc, curr) => acc + curr.sizeBytes, 0);
    const throughputKbps = Math.round((totalBytes / 1024 / elapsedSec) * 10) / 10;

    return {
      totalRequests: total,
      rps,
      avgLatency,
      minLatency,
      maxLatency,
      p50,
      p90,
      p95,
      p99,
      successCount,
      errorCount,
      errorRate,
      throughputKbps
    };
  }, [samples, elapsedTimeMs]);

  // Histogram Buckets
  const histogramBuckets = useMemo(() => {
    if (samples.length === 0) return [];
    const buckets: { range: string; count: number; percentage: number }[] = [
      { range: "< 25ms", count: 0, percentage: 0 },
      { range: "25-50ms", count: 0, percentage: 0 },
      { range: "50-100ms", count: 0, percentage: 0 },
      { range: "100-200ms", count: 0, percentage: 0 },
      { range: "200-500ms", count: 0, percentage: 0 },
      { range: "500ms - 1s", count: 0, percentage: 0 },
      { range: "> 1s", count: 0, percentage: 0 }
    ];

    samples.forEach(s => {
      const d = s.durationMs;
      if (d < 25) buckets[0].count++;
      else if (d < 50) buckets[1].count++;
      else if (d < 100) buckets[2].count++;
      else if (d < 200) buckets[3].count++;
      else if (d < 500) buckets[4].count++;
      else if (d < 1000) buckets[5].count++;
      else buckets[6].count++;
    });

    const maxCount = Math.max(1, ...buckets.map(b => b.count));
    return buckets.map(b => ({
      ...b,
      percentage: Math.round((b.count / maxCount) * 100)
    }));
  }, [samples]);

  // Generated k6 Script
  const generatedK6Script = useMemo(() => {
    return `// ==========================================
// k6 Load Test Script
// Generated by AI Studio Load & Stress Benchmark
// ==========================================
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '5s', target: ${Math.round(concurrency * 0.5)} }, // Ramp-up
    { duration: '${durationSeconds}s', target: ${concurrency} }, // Target load
    { duration: '5s', target: 0 }, // Cool-down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
    http_req_failed: ['rate<0.01'], // < 1% error rate
  },
};

export default function () {
  const url = '${targetUrl.startsWith("/") ? `http://localhost:3000${targetUrl}` : targetUrl}';
  const payload = ${httpMethod !== "GET" ? requestBody : "null"};
  const params = {
    headers: ${customHeaders},
    timeout: '${timeoutMs}ms',
  };

  const res = http.${httpMethod.toLowerCase()}(url${httpMethod !== "GET" ? ", payload" : ""}, params);

  check(res, {
    'status is 200 or 2xx': (r) => r.status >= 200 && r.status < 300,
    'response duration < 500ms': (r) => r.timings.duration < 500,
  });

  sleep(0.1);
}
`;
  }, [targetUrl, httpMethod, concurrency, durationSeconds, timeoutMs, customHeaders, requestBody]);

  // Generated Autocannon Script
  const generatedAutocannonScript = useMemo(() => {
    return `// ==========================================
// Autocannon Benchmark Script (Node.js)
// Generated by AI Studio Load & Stress Benchmark
// ==========================================
const autocannon = require('autocannon');

async function runBenchmark() {
  const result = await autocannon({
    url: '${targetUrl.startsWith("/") ? `http://localhost:3000${targetUrl}` : targetUrl}',
    method: '${httpMethod}',
    connections: ${concurrency},
    pipelining: 1,
    duration: ${durationSeconds},
    headers: ${customHeaders},
    ${httpMethod !== "GET" ? `body: JSON.stringify(${requestBody}),` : ""}
  });

  console.log('--- Autocannon Load Test Summary ---');
  console.log('Total Requests:', result.requests.total);
  console.log('Req/Sec (Avg):', result.requests.average);
  console.log('Latency Avg:', result.latency.average, 'ms');
  console.log('Latency p99:', result.latency.p99, 'ms');
  console.log('Throughput:', (result.throughput.average / 1024 / 1024).toFixed(2), 'MB/s');
  console.log('Errors / Timeouts:', result.errors, result.timeouts);
}

runBenchmark().catch(console.error);
`;
  }, [targetUrl, httpMethod, concurrency, durationSeconds, customHeaders, requestBody]);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSaveK6ToWorkspace = () => {
    if (onSaveFile) {
      onSaveFile("loadtest.k6.js", generatedK6Script);
      onAddLog?.("create", "Saved loadtest.k6.js to workspace root");
    }
  };

  const handleSaveAutocannonToWorkspace = () => {
    if (onSaveFile) {
      onSaveFile("loadtest.autocannon.js", generatedAutocannonScript);
      onAddLog?.("create", "Saved loadtest.autocannon.js to workspace root");
    }
  };

  return (
    <div className={`w-full h-full flex flex-col ${isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"} overflow-hidden`}>
      {/* Top Banner */}
      <div className={`px-3 sm:px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${isDark ? "border-slate-800 bg-slate-900/70" : "border-slate-200 bg-white"}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-600 flex items-center justify-center text-white shadow-md shadow-amber-500/20 shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold tracking-tight">Load & Stress Testing Benchmark</h2>
              <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${
                isDark ? "bg-amber-500/20 text-amber-400 border-amber-500/30" : "bg-amber-100 text-amber-800 border-amber-200"
              }`}>
                k6 & Autocannon Suite
              </span>
            </div>
            <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Measure real-time RPS, latency percentiles (p50, p90, p95, p99), error rates, and simulate spike stress profiles.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isRunning ? (
            <button
              onClick={stopBenchmark}
              className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs flex items-center gap-1.5 transition-all shadow-md shadow-rose-600/30"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop Test ({Math.max(0, durationSeconds - Math.floor(elapsedTimeMs / 1000))}s)
            </button>
          ) : (
            <button
              onClick={startBenchmark}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/30"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Start Benchmark
            </button>
          )}

          <button
            onClick={handleSaveK6ToWorkspace}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-all ${
              isDark
                ? "border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200"
                : "border-slate-300 bg-white hover:bg-slate-100 text-slate-700"
            }`}
            title="Save k6 script to workspace"
          >
            <Save className="w-3.5 h-3.5 text-amber-500" />
            Save k6 Script
          </button>
        </div>
      </div>

      {/* Main Workspace Layout */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
        {/* Left Config Sidebar */}
        <div className={`w-full md:w-80 border-b md:border-b-0 md:border-r flex flex-col md:overflow-y-auto shrink-0 ${isDark ? "border-slate-800 bg-slate-900/40" : "border-slate-200 bg-slate-100/60"} p-4 space-y-4`}>
          <div className="space-y-1">
            <span className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              <Sliders className="w-3.5 h-3.5 text-amber-500" /> Test Target & Profile
            </span>
          </div>

          {/* Humanized Quick Presets */}
          <div className="space-y-1.5 p-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5">
            <span className={`text-[10px] uppercase font-bold tracking-wider flex items-center gap-1 ${isDark ? "text-amber-400" : "text-amber-700"}`}>
              <Zap className="w-3 h-3" /> Quick Test Presets
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: "⚡ Smoke Test", url: "/api/health", vus: 5, duration: 5, method: "GET" as const },
                { label: "🔥 Standard Load", url: "/api/health", vus: 20, duration: 10, method: "GET" as const },
                { label: "💥 High Spike", url: "/api/crypto/live", vus: 40, duration: 10, method: "GET" as const },
                { label: "🌐 Live External", url: "https://httpbin.org/get", vus: 10, duration: 8, method: "GET" as const }
              ].map(preset => (
                <button
                  key={preset.label}
                  disabled={isRunning}
                  onClick={() => {
                    setTargetUrl(preset.url);
                    setConcurrency(preset.vus);
                    setDurationSeconds(preset.duration);
                    setHttpMethod(preset.method);
                  }}
                  className={`p-1.5 rounded-md border text-left text-[11px] font-medium transition-colors ${
                    targetUrl === preset.url && concurrency === preset.vus
                      ? (isDark ? "bg-amber-500/20 border-amber-500 text-amber-300 font-bold" : "bg-amber-100 border-amber-500 text-amber-900 font-bold")
                      : isDark
                      ? "border-slate-700/60 bg-slate-800/40 text-slate-300 hover:bg-slate-800"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="truncate">{preset.label}</div>
                  <div className={`text-[9px] font-mono ${isDark ? "text-slate-400" : "text-slate-500"}`}>{preset.vus} VUs • {preset.duration}s</div>
                </button>
              ))}
            </div>
          </div>

          {/* Target URL */}
          <div className="space-y-1.5">
            <label className={`text-xs font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>Target Endpoint URL</label>
            <div className="flex gap-1.5">
              <select
                value={httpMethod}
                onChange={e => setHttpMethod(e.target.value as any)}
                disabled={isRunning}
                className={`px-2 py-1.5 rounded-md text-xs font-bold font-mono border ${
                  isDark ? "bg-slate-800 border-slate-700 text-amber-400" : "bg-white border-slate-300 text-amber-700"
                }`}
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="DELETE">DELETE</option>
              </select>
              <input
                type="text"
                value={targetUrl}
                onChange={e => setTargetUrl(e.target.value)}
                disabled={isRunning}
                placeholder="/api/health or https://..."
                className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-md text-xs font-mono border focus:outline-none focus:ring-1 focus:ring-amber-500 ${
                  isDark ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-white border-slate-300 text-slate-800"
                }`}
              />
            </div>

            {/* Quick Endpoint Pickers */}
            <div className="flex flex-wrap gap-1 mt-1">
              {discoveredEndpoints.slice(0, 4).map(ep => (
                <button
                  key={ep}
                  onClick={() => setTargetUrl(ep)}
                  disabled={isRunning}
                  className={`text-[10px] px-1.5 py-0.5 rounded font-mono transition-colors ${
                    targetUrl === ep
                      ? (isDark ? "bg-amber-500/20 text-amber-400 border border-amber-500/40" : "bg-amber-100 text-amber-800 border border-amber-300")
                      : isDark
                      ? "bg-slate-800/60 text-slate-400 hover:text-slate-200"
                      : "bg-white border border-slate-200 text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {ep}
                </button>
              ))}
            </div>
          </div>

          {/* Load Profile Selector */}
          <div className="space-y-1.5">
            <label className={`text-xs font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>Traffic Simulation Profile</label>
            <div className="grid grid-cols-2 gap-1.5">
              {LOAD_PROFILES.map(lp => (
                <button
                  key={lp.id}
                  onClick={() => setProfile(lp.id)}
                  disabled={isRunning}
                  className={`p-2 rounded-lg border text-left transition-all ${
                    profile === lp.id
                      ? (isDark ? "bg-amber-500/15 border-amber-500/50 text-amber-300 ring-1 ring-amber-500/30" : "bg-amber-50 border-amber-500 text-amber-900 ring-1 ring-amber-500/30")
                      : isDark
                      ? "bg-slate-800/40 border-slate-800 text-slate-400 hover:bg-slate-800"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <div className="text-[11px] font-bold">{lp.name}</div>
                  <div className={`text-[9px] truncate ${isDark ? "text-slate-400" : "text-slate-500"}`}>{lp.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Concurrency (VUs) Slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className={`font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>Concurrent Virtual Users (VUs)</span>
              <span className={`font-bold font-mono ${isDark ? "text-amber-400" : "text-amber-700"}`}>{concurrency} VUs</span>
            </div>
            <input
              type="range"
              min="1"
              max="100"
              value={concurrency}
              onChange={e => setConcurrency(parseInt(e.target.value, 10))}
              disabled={isRunning}
              className={`w-full accent-amber-500 h-1.5 rounded-lg cursor-pointer ${isDark ? "bg-slate-700" : "bg-slate-300"}`}
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>1</span>
              <span>25</span>
              <span>50</span>
              <span>100</span>
            </div>
          </div>

          {/* Test Duration Slider */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className={`font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>Test Duration</span>
              <span className={`font-bold font-mono ${isDark ? "text-amber-400" : "text-amber-700"}`}>{durationSeconds}s</span>
            </div>
            <input
              type="range"
              min="3"
              max="60"
              value={durationSeconds}
              onChange={e => setDurationSeconds(parseInt(e.target.value, 10))}
              disabled={isRunning}
              className={`w-full accent-amber-500 h-1.5 rounded-lg cursor-pointer ${isDark ? "bg-slate-700" : "bg-slate-300"}`}
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>3s</span>
              <span>15s</span>
              <span>30s</span>
              <span>60s</span>
            </div>
          </div>

          {/* Timeout */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className={`font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>Request Timeout</span>
              <span className={`font-mono text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>{timeoutMs}ms</span>
            </div>
            <select
              value={timeoutMs}
              onChange={e => setTimeoutMs(parseInt(e.target.value, 10))}
              disabled={isRunning}
              className={`w-full px-2.5 py-1.5 rounded-md text-xs font-mono border ${
                isDark ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-white border-slate-300 text-slate-800"
              }`}
            >
              <option value="1000">1,000 ms (1s)</option>
              <option value="3000">3,000 ms (3s)</option>
              <option value="5000">5,000 ms (5s)</option>
              <option value="10000">10,000 ms (10s)</option>
            </select>
          </div>

          {/* Headers JSON */}
          <div className="space-y-1">
            <label className={`text-xs font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>Custom Headers (JSON)</label>
            <textarea
              rows={2}
              value={customHeaders}
              onChange={e => setCustomHeaders(e.target.value)}
              disabled={isRunning}
              className={`w-full p-2 rounded-md font-mono text-[11px] border focus:outline-none focus:ring-1 focus:ring-amber-500 ${
                isDark ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-white border-slate-300 text-slate-800"
              }`}
            />
          </div>

          {/* Request Body JSON if POST/PUT */}
          {httpMethod !== "GET" && (
            <div className="space-y-1">
              <label className={`text-xs font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>Request Body (JSON)</label>
              <textarea
                rows={3}
                value={requestBody}
                onChange={e => setRequestBody(e.target.value)}
                disabled={isRunning}
                className={`w-full p-2 rounded-md font-mono text-[11px] border focus:outline-none focus:ring-1 focus:ring-amber-500 ${
                  isDark ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-white border-slate-300 text-slate-800"
                }`}
              />
            </div>
          )}
        </div>

        {/* Right Main Content */}
        <div className="flex-1 min-w-0 flex flex-col md:overflow-hidden">
          {/* View Tab Selector */}
          <div className={`px-3 sm:px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${isDark ? "border-slate-800 bg-slate-900/60" : "border-slate-200 bg-slate-100"}`}>
            <div className="flex items-center gap-1 text-xs overflow-x-auto no-scrollbar max-w-full">
              <button
                onClick={() => setActiveTab("dashboard")}
                className={`px-3 py-1 rounded-md font-medium transition-all shrink-0 whitespace-nowrap ${
                  activeTab === "dashboard"
                    ? (isDark ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "bg-amber-100 text-amber-800 border border-amber-300")
                    : (isDark ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900")
                }`}
              >
                Live Metrics Dashboard
              </button>
              <button
                onClick={() => setActiveTab("histogram")}
                className={`px-3 py-1 rounded-md font-medium transition-all shrink-0 whitespace-nowrap ${
                  activeTab === "histogram"
                    ? (isDark ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "bg-amber-100 text-amber-800 border border-amber-300")
                    : (isDark ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900")
                }`}
              >
                Latency Distribution
              </button>
              <button
                onClick={() => setActiveTab("k6")}
                className={`px-3 py-1 rounded-md font-medium transition-all shrink-0 whitespace-nowrap ${
                  activeTab === "k6"
                    ? (isDark ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "bg-amber-100 text-amber-800 border border-amber-300")
                    : (isDark ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900")
                }`}
              >
                k6 Script
              </button>
              <button
                onClick={() => setActiveTab("autocannon")}
                className={`px-3 py-1 rounded-md font-medium transition-all shrink-0 whitespace-nowrap ${
                  activeTab === "autocannon"
                    ? (isDark ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "bg-amber-100 text-amber-800 border border-amber-300")
                    : (isDark ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900")
                }`}
              >
                Autocannon Script
              </button>
              <button
                onClick={() => setActiveTab("logs")}
                className={`px-3 py-1 rounded-md font-medium transition-all shrink-0 whitespace-nowrap ${
                  activeTab === "logs"
                    ? (isDark ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "bg-amber-100 text-amber-800 border border-amber-300")
                    : (isDark ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900")
                }`}
              >
                Request Ledger ({samples.length})
              </button>
            </div>

            {/* Live Status indicator */}
            <div className="flex items-center gap-2 text-xs">
              {isRunning && (
                <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-mono ${
                  isDark ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-emerald-100 text-emerald-700 border-emerald-200"
                }`}>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  Running {activeWorkers} VUs ({Math.round(elapsedTimeMs / 100) / 10}s)
                </div>
              )}
            </div>
          </div>

          {/* Tab Body */}
          <div className="flex-1 md:overflow-y-auto p-4 sm:p-5">
            {/* VIEW 1: DASHBOARD METRICS */}
            {activeTab === "dashboard" && (
              <div className="space-y-6">
                {/* 4 Big KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {/* RPS Card */}
                  <div className={`p-4 rounded-xl border ${isDark ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200"} shadow-sm`}>
                    <div className={`flex items-center justify-between text-xs mb-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      <span>Throughput (RPS)</span>
                      <TrendingUp className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className={`text-2xl font-bold font-mono ${isDark ? "text-emerald-400" : "text-emerald-600"}`}>
                      {metrics.rps} <span className={`text-xs font-normal ${isDark ? "text-slate-400" : "text-slate-600"}`}>req/s</span>
                    </div>
                    <div className={`text-[11px] mt-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      Total requests: <span className={`font-mono font-medium ${isDark ? "text-slate-200" : "text-slate-900"}`}>{metrics.totalRequests.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Avg Latency */}
                  <div className={`p-4 rounded-xl border ${isDark ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200"} shadow-sm`}>
                    <div className={`flex items-center justify-between text-xs mb-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      <span>Average Latency</span>
                      <Clock className="w-4 h-4 text-cyan-500" />
                    </div>
                    <div className={`text-2xl font-bold font-mono ${isDark ? "text-cyan-400" : "text-cyan-700"}`}>
                      {metrics.avgLatency} <span className={`text-xs font-normal ${isDark ? "text-slate-400" : "text-slate-600"}`}>ms</span>
                    </div>
                    <div className={`text-[11px] mt-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      Min: <span className={`font-mono ${isDark ? "text-slate-200" : "text-slate-900"}`}>{metrics.minLatency}ms</span> · Max: <span className={`font-mono ${isDark ? "text-slate-200" : "text-slate-900"}`}>{metrics.maxLatency}ms</span>
                    </div>
                  </div>

                  {/* p95 Percentile */}
                  <div className={`p-4 rounded-xl border ${isDark ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200"} shadow-sm`}>
                    <div className={`flex items-center justify-between text-xs mb-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      <span>p95 Tail Latency</span>
                      <Gauge className="w-4 h-4 text-amber-500" />
                    </div>
                    <div className={`text-2xl font-bold font-mono ${isDark ? "text-amber-400" : "text-amber-700"}`}>
                      {metrics.p95} <span className={`text-xs font-normal ${isDark ? "text-slate-400" : "text-slate-600"}`}>ms</span>
                    </div>
                    <div className={`text-[11px] mt-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      p90: <span className={`font-mono ${isDark ? "text-slate-200" : "text-slate-900"}`}>{metrics.p90}ms</span> · p99: <span className={`font-mono ${isDark ? "text-slate-200" : "text-slate-900"}`}>{metrics.p99}ms</span>
                    </div>
                  </div>

                  {/* Error Rate */}
                  <div className={`p-4 rounded-xl border ${isDark ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200"} shadow-sm`}>
                    <div className={`flex items-center justify-between text-xs mb-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      <span>Error Rate</span>
                      <AlertTriangle className={`w-4 h-4 ${metrics.errorRate > 0 ? "text-rose-500" : "text-slate-400"}`} />
                    </div>
                    <div className={`text-2xl font-bold font-mono ${metrics.errorRate > 0 ? (isDark ? "text-rose-400" : "text-rose-600") : (isDark ? "text-slate-300" : "text-slate-800")}`}>
                      {metrics.errorRate}%
                    </div>
                    <div className={`text-[11px] mt-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      Passed: <span className={`font-mono ${isDark ? "text-emerald-400" : "text-emerald-600"}`}>{metrics.successCount}</span> · Failed: <span className={`font-mono ${isDark ? "text-rose-400" : "text-rose-600"}`}>{metrics.errorCount}</span>
                    </div>
                  </div>
                </div>

                {/* Percentile Grid & Breakdown */}
                <div className={`p-5 rounded-xl border ${isDark ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-200"} space-y-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <Gauge className="w-4 h-4 text-amber-500" />
                      Detailed Latency Percentiles (SLA Verification)
                    </h3>
                    <span className={`text-xs font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      Data Rate: ~{metrics.throughputKbps} KB/s
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    <div className={`p-3 rounded-lg border text-center ${isDark ? "bg-slate-800/40 border-slate-700/60" : "bg-slate-50 border-slate-200"}`}>
                      <div className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>p50 (Median)</div>
                      <div className={`text-lg font-bold font-mono mt-0.5 ${isDark ? "text-slate-200" : "text-slate-900"}`}>{metrics.p50} ms</div>
                    </div>
                    <div className={`p-3 rounded-lg border text-center ${isDark ? "bg-slate-800/40 border-slate-700/60" : "bg-slate-50 border-slate-200"}`}>
                      <div className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>p90</div>
                      <div className={`text-lg font-bold font-mono mt-0.5 ${isDark ? "text-cyan-300" : "text-cyan-700"}`}>{metrics.p90} ms</div>
                    </div>
                    <div className={`p-3 rounded-lg border text-center ${isDark ? "bg-slate-800/40 border-slate-700/60" : "bg-slate-50 border-slate-200"}`}>
                      <div className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>p95 (Standard SLA)</div>
                      <div className={`text-lg font-bold font-mono mt-0.5 ${isDark ? "text-amber-300" : "text-amber-700"}`}>{metrics.p95} ms</div>
                    </div>
                    <div className={`p-3 rounded-lg border text-center ${isDark ? "bg-slate-800/40 border-slate-700/60" : "bg-slate-50 border-slate-200"}`}>
                      <div className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>p99 (Outliers)</div>
                      <div className={`text-lg font-bold font-mono mt-0.5 ${isDark ? "text-rose-300" : "text-rose-700"}`}>{metrics.p99} ms</div>
                    </div>
                    <div className={`p-3 rounded-lg border text-center ${isDark ? "bg-slate-800/40 border-slate-700/60" : "bg-slate-50 border-slate-200"}`}>
                      <div className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>Max Latency</div>
                      <div className={`text-lg font-bold font-mono mt-0.5 ${isDark ? "text-slate-300" : "text-slate-800"}`}>{metrics.maxLatency} ms</div>
                    </div>
                  </div>
                </div>

                {/* Empty State Prompt */}
                {samples.length === 0 && !isRunning && (
                  <div className={`p-8 text-center rounded-xl border border-dashed ${isDark ? "border-slate-800 bg-slate-900/20" : "border-slate-300 bg-white"}`}>
                    <Activity className="w-10 h-10 text-amber-500/70 mx-auto mb-3" />
                    <h4 className={`text-sm font-bold ${isDark ? "text-slate-200" : "text-slate-900"}`}>No Benchmark Data Collected Yet</h4>
                    <p className={`text-xs max-w-md mx-auto mt-1 mb-4 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      Click the "Start Benchmark" button in the upper right to launch virtual concurrent workers against your API.
                    </p>
                    <button
                      onClick={startBenchmark}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs inline-flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Run Initial Test Now
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* VIEW 2: HISTOGRAM */}
            {activeTab === "histogram" && (
              <div className="space-y-4">
                <div className={`p-5 rounded-xl border ${isDark ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-200"} space-y-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <Layers className="w-4 h-4 text-cyan-500" />
                      Response Time Histogram & Frequency
                    </h3>
                    <span className={`text-xs font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      Sample Size: {samples.length} requests
                    </span>
                  </div>

                  <div className="space-y-3 pt-2">
                    {histogramBuckets.map((bucket, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs font-mono">
                          <span className={`font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>{bucket.range}</span>
                          <span className={isDark ? "text-slate-400" : "text-slate-600"}>
                            {bucket.count} requests ({samples.length > 0 ? Math.round((bucket.count / samples.length) * 100) : 0}%)
                          </span>
                        </div>
                        <div className={`h-4 w-full rounded-full overflow-hidden flex ${isDark ? "bg-slate-800/80" : "bg-slate-200"}`}>
                          <div
                            className={`h-full transition-all duration-300 rounded-full ${
                              idx < 2
                                ? "bg-emerald-500"
                                : idx < 4
                                ? "bg-cyan-500"
                                : idx < 5
                                ? "bg-amber-500"
                                : "bg-rose-500"
                            }`}
                            style={{ width: `${Math.max(bucket.percentage > 0 ? 3 : 0, bucket.percentage)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 3: K6 SCRIPT */}
            {activeTab === "k6" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className={`text-sm font-bold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-900"}`}>
                      <FileCode className="w-4 h-4 text-amber-500" />
                      Production k6 Benchmark Suite
                    </h3>
                    <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      Standard industry load test script compatible with Grafana k6 Cloud and CLI.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => copyToClipboard(generatedK6Script, "k6")}
                      className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 transition-all ${
                        isDark ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-white border-slate-300 text-slate-800"
                      }`}
                    >
                      {copiedKey === "k6" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy k6 Code
                    </button>
                    <button
                      onClick={handleSaveK6ToWorkspace}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium flex items-center gap-1.5 shadow"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save to Workspace
                    </button>
                  </div>
                </div>

                <div className={`p-4 rounded-xl border font-mono text-xs overflow-x-auto ${isDark ? "bg-slate-900 border-slate-800 text-amber-200/90" : "bg-slate-900 text-amber-200 border-slate-700"}`}>
                  <pre>{generatedK6Script}</pre>
                </div>
              </div>
            )}

            {/* VIEW 4: AUTOCANNON */}
            {activeTab === "autocannon" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className={`text-sm font-bold flex items-center gap-2 ${isDark ? "text-slate-200" : "text-slate-900"}`}>
                      <Zap className="w-4 h-4 text-cyan-500" />
                      Node.js Autocannon Script
                    </h3>
                    <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      Ultra-fast Node.js HTTP/1.1 benchmarking library for zero-overhead local stress runs.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => copyToClipboard(generatedAutocannonScript, "autocannon")}
                      className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 transition-all ${
                        isDark ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-white border-slate-300 text-slate-800"
                      }`}
                    >
                      {copiedKey === "autocannon" ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy Script
                    </button>
                    <button
                      onClick={handleSaveAutocannonToWorkspace}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium flex items-center gap-1.5 shadow"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save to Workspace
                    </button>
                  </div>
                </div>

                <div className={`p-4 rounded-xl border font-mono text-xs overflow-x-auto ${isDark ? "bg-slate-900 border-slate-800 text-cyan-200/90" : "bg-slate-900 text-cyan-200 border-slate-700"}`}>
                  <pre>{generatedAutocannonScript}</pre>
                </div>
              </div>
            )}

            {/* VIEW 5: REQUEST LEDGER */}
            {activeTab === "logs" && (
              <div className="space-y-4">
                <div className={`flex flex-wrap items-center justify-between gap-2 text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  <span>Showing latest {Math.min(samples.length, 100)} sample executions</span>
                  <span>Total Recorded: {samples.length}</span>
                </div>

                <div className={`rounded-xl border overflow-x-auto ${isDark ? "border-slate-800 bg-slate-900/50" : "border-slate-200 bg-white"}`}>
                  <table className="w-full text-left border-collapse text-xs font-mono">
                    <thead>
                      <tr className={`border-b ${isDark ? "border-slate-800 bg-slate-800/60 text-slate-400" : "border-slate-200 bg-slate-100 text-slate-600"}`}>
                        <th className="py-2 px-3 font-semibold">#</th>
                        <th className="py-2 px-3 font-semibold">Status</th>
                        <th className="py-2 px-3 font-semibold">Duration</th>
                        <th className="py-2 px-3 font-semibold">Payload Size</th>
                        <th className="py-2 px-3 font-semibold">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? "divide-slate-800/40" : "divide-slate-200"}`}>
                      {samples.slice(-100).reverse().map(sample => (
                        <tr key={sample.id} className={`transition-colors ${isDark ? "hover:bg-slate-800/20" : "hover:bg-slate-50"}`}>
                          <td className="py-1.5 px-3 text-slate-500">#{sample.id}</td>
                          <td className="py-1.5 px-3">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              sample.statusCode >= 200 && sample.statusCode < 300
                                ? (isDark ? "bg-emerald-500/20 text-emerald-400" : "bg-emerald-100 text-emerald-700")
                                : sample.statusCode >= 400
                                ? (isDark ? "bg-amber-500/20 text-amber-400" : "bg-amber-100 text-amber-800")
                                : (isDark ? "bg-rose-500/20 text-rose-400" : "bg-rose-100 text-rose-700")
                            }`}>
                              {sample.statusCode || "ERR"}
                            </span>
                          </td>
                          <td className={`py-1.5 px-3 font-medium ${isDark ? "text-slate-200" : "text-slate-900"}`}>
                            {sample.durationMs} ms
                          </td>
                          <td className={`py-1.5 px-3 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                            {sample.sizeBytes} B
                          </td>
                          <td className="py-1.5 px-3 text-slate-500 text-[10px]">
                            {new Date(sample.timestamp).toLocaleTimeString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
