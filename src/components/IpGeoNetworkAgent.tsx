import React, { useState, useEffect } from "react";
import {
  Globe,
  MapPin,
  ShieldCheck,
  Activity,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Server,
  Wifi,
  ExternalLink,
  Bot,
  Zap
} from "lucide-react";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface IpGeoNetworkAgentProps {
  apiKey?: string;
  selectedModel?: string;
  theme: "light" | "dark";
  onAddLog?: (type: string, msg: string) => void;
}

interface IpGeoData {
  ip: string;
  city: string;
  region: string;
  country_name: string;
  country_code: string;
  postal?: string;
  latitude: number;
  longitude: number;
  org: string;
  asn?: string;
  timezone: string;
}

export const IpGeoNetworkAgent: React.FC<IpGeoNetworkAgentProps> = ({
  apiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme,
  onAddLog
}) => {
  const [ipData, setIpData] = useState<IpGeoData | null>(null);
  const [customIp, setCustomIp] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [aiSecurityReport, setAiSecurityReport] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    fetchIpGeoData();
  }, []);

  const fetchIpGeoData = async (queryIp?: string) => {
    setIsLoading(true);
    setErrorMsg(null);
    const startTime = performance.now();
    if (onAddLog) onAddLog("agent", "Performing live network packet routing & Geo-IP telemetry lookup...");

    try {
      const endpoint = queryIp && queryIp.trim()
        ? `/api/ip/geo?ip=${encodeURIComponent(queryIp.trim())}`
        : "/api/ip/geo";

      const controller = new AbortController();
      const timeoutId = setTimeout(() => {
        try { controller.abort("IP lookup timeout (5000ms)"); } catch {}
      }, 5000);

      const res = await fetch(endpoint, {
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      const latency = Math.round(performance.now() - startTime);
      setPingMs(latency);

      if (res.ok) {
        const data: any = await res.json();
        if (data && !data.error && data.ip) {
          setIpData(data);
          if (onAddLog) onAddLog("success", `Network Telemetry fetched for IP: ${data.ip} (${data.country_name})`);
          return;
        }
      }
      throw new Error("Live IP lookup limit reached or invalid response");
    } catch (e: any) {
      const msg = e?.message || "Unable to fetch live Geo-IP telemetry.";
      setErrorMsg(msg);
      setIpData(null);
      if (onAddLog) onAddLog("error", msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAiSecurityScan = async () => {
    if (!ipData) return;

    setIsAnalyzing(true);
    setAiSecurityReport("");
    if (onAddLog) onAddLog("agent", `AI Cyber-Security Agent scanning IP node telemetry: ${ipData.ip}...`);

    try {
      const res = await fetchWithAuth("/api/openrouter/chat", {
        method: "POST",
        body: JSON.stringify({
          model: selectedModel,
          messages: [
            {
              role: "system",
              content: "You are a Senior Network Cyber-Security Architect & Threat Intelligence Analyst."
            },
            {
              role: "user",
              content: `Analyze this network node telemetry:\nIP: ${ipData.ip}\nISP/Org: ${ipData.org}\nLocation: ${ipData.city}, ${ipData.country_name}\nTimezone: ${ipData.timezone}\n\nProvide a 3-bullet security risk assessment, proxy/VPN flags, and routing latency analysis.`
            }
          ]
        })
      }, apiKey);

      if (!res.ok) {
        const { message: errMsg } = await extractApiErrorMessage(res, "Network security scan failed");
        throw new Error(errMsg);
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content?.trim() || "";
      if (!text) throw new Error("Empty security report returned");
      setAiSecurityReport(text);
      if (onAddLog) onAddLog("success", "AI Network Security Threat Audit complete!");
    } catch (e: any) {
      if (onAddLog) onAddLog("error", e?.message || "IP Security audit failed");
      setAiSecurityReport(`⚠️ Security Scan Error: ${e?.message || "Failed to reach AI provider."}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopyIp = () => {
    if (!ipData) return;
    navigator.clipboard.writeText(ipData.ip);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isDark = theme === "dark";
  const rowCls = `p-3 rounded-xl border flex items-center justify-between gap-3 ${
    isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"
  }`;

  return (
    <div className={`w-full min-h-full flex flex-col p-4 md:p-6 transition-colors duration-200 ${
      isDark ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-900"
    }`}>
      {/* Banner Header */}
      <div className={`p-5 rounded-2xl border mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
        isDark ? "bg-gradient-to-r from-zinc-900 via-teal-950/40 to-zinc-900 border-zinc-800" : "bg-white border-slate-200"
      }`}>
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md shrink-0">
            <Globe className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight">IP Geolocation & Network Security Agent</h1>
              <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${
                isDark ? "bg-teal-500/15 text-teal-400 border-teal-500/30" : "bg-teal-50 text-teal-700 border-teal-200"
              }`}>
                Live Geo-IP API
              </span>
            </div>
            <p className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Instant IP address lookup, ISP ASN routing, ping response latency, and AI threat security audit!
            </p>
          </div>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); fetchIpGeoData(customIp); }} className="flex items-center gap-2 w-full md:w-auto">
          <input
            type="text"
            value={customIp}
            onChange={(e) => setCustomIp(e.target.value)}
            placeholder="Enter custom IP (e.g. 8.8.8.8)..."
            className={`px-3 py-2 rounded-2xl text-xs border outline-none flex-1 md:w-56 min-w-0 ${
              isDark ? "bg-zinc-950 border-zinc-800 text-white focus:border-teal-500" : "bg-slate-50 border-slate-300 text-slate-900 focus:border-teal-500"
            }`}
          />
          <button
            type="submit"
            disabled={isLoading}
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-400 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-lg shadow-teal-500/20 cursor-pointer disabled:opacity-50 shrink-0"
          >
            {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
            Lookup
          </button>
        </form>
      </div>

      {errorMsg ? (
        <div className={`max-w-xl mx-auto w-full p-6 rounded-2xl border text-center space-y-3 ${
          isDark ? "bg-zinc-900 border-zinc-800 text-rose-300" : "bg-white border-rose-200 text-rose-700"
        }`}>
          <p className="text-xs font-semibold">{errorMsg}</p>
          <button
            onClick={() => fetchIpGeoData(customIp)}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer"
          >
            Retry Lookup
          </button>
        </div>
      ) : ipData ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* IP Card Metrics (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className={`p-5 rounded-2xl border space-y-4 shadow-sm ${
              isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <div className={`flex items-center justify-between pb-3 border-b ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                <h3 className={`text-xs font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  Client IP Telemetry
                </h3>
                <button
                  onClick={handleCopyIp}
                  className={`px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer border ${
                    isDark ? "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-slate-200" : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                  }`}
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied" : "Copy IP"}
                </button>
              </div>

              <div className="space-y-3">
                <div className={rowCls}>
                  <span className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>Public IP Address:</span>
                  <span className="text-sm font-bold font-mono text-teal-500">{ipData.ip}</span>
                </div>

                <div className={rowCls}>
                  <span className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>Location:</span>
                  <span className={`text-xs font-bold ${isDark ? "text-white" : "text-slate-900"}`}>{ipData.city}, {ipData.country_name}</span>
                </div>

                <div className={rowCls}>
                  <span className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>ISP / Organization:</span>
                  <span className={`text-xs font-mono font-bold truncate max-w-[200px] ${isDark ? "text-slate-300" : "text-slate-800"}`}>{ipData.org}</span>
                </div>

                <div className={rowCls}>
                  <span className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>Roundtrip Latency:</span>
                  <span className="text-xs font-mono font-bold text-emerald-500">{pingMs} ms</span>
                </div>

                <div className={rowCls}>
                  <span className={`text-xs font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>Coordinates:</span>
                  <span className={`text-xs font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>{ipData.latitude}, {ipData.longitude}</span>
                </div>
              </div>
            </div>
          </div>

          {/* AI Security Scan & Map Coordinates (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className={`p-5 rounded-2xl border space-y-4 shadow-sm ${
              isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <div className={`flex items-center justify-between pb-3 border-b flex-wrap gap-2 ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                <h3 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  <ShieldCheck className="w-4 h-4 text-teal-500" /> Cyber Security AI Threat Audit
                </h3>

                <button
                  onClick={handleAiSecurityScan}
                  disabled={isAnalyzing}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? "animate-spin" : ""}`} />
                  {isAnalyzing ? "Scanning Node..." : "Run Security Audit"}
                </button>
              </div>

              {aiSecurityReport ? (
                <div className={`p-4 rounded-xl border space-y-2 ${
                  isDark ? "bg-teal-950/30 border-teal-500/30" : "bg-teal-50 border-teal-200"
                }`}>
                  <h4 className="text-xs font-bold uppercase text-teal-500 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> AI Threat Telemetry Analysis
                  </h4>
                  <div className={`text-xs leading-relaxed font-sans whitespace-pre-line ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                    {aiSecurityReport}
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500 italic">
                  Click "Run Security Audit" to analyze proxy flags, ASN trust rating, and routing safety.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
