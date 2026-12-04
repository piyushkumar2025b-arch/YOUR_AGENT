import React, { useState, useEffect } from "react";
import {
  Wind,
  Sparkles,
  MapPin,
  RefreshCw,
  Activity,
  ShieldAlert,
  Sun,
  Layers,
  Bot,
  Zap
} from "lucide-react";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface AirQualitySolarAgentProps {
  apiKey?: string;
  selectedModel?: string;
  theme: "light" | "dark";
  onAddLog?: (type: string, msg: string) => void;
}

interface AQIData {
  us_aqi: number;
  pm2_5: number;
  pm10: number;
  carbon_monoxide: number;
  nitrogen_dioxide: number;
  ozone: number;
  latitude: number;
  longitude: number;
}

export const AirQualitySolarAgent: React.FC<AirQualitySolarAgentProps> = ({
  apiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme,
  onAddLog
}) => {
  const [city, setCity] = useState<string>("San Francisco");
  const [lat, setLat] = useState<number>(37.7749);
  const [lon, setLon] = useState<number>(-122.4194);
  const [aqi, setAqi] = useState<AQIData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiHealthReport, setAiHealthReport] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  useEffect(() => {
    fetchAirQuality(37.7749, -122.4194, "San Francisco");
  }, []);

  const fetchAirQuality = async (latitude: number, longitude: number, cityName: string) => {
    setIsLoading(true);
    setErrorMsg(null);
    setAiHealthReport("");
    if (onAddLog) onAddLog("agent", `Querying atmospheric sensors for ${cityName} via Open-Meteo Air Quality API...`);

    try {
      const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Open-Meteo Air Quality API responded with status ${res.status}`);
      }
      const data = await res.json();
      const current = data.current;
      if (!current) {
        throw new Error("Atmospheric sensor payload is missing current telemetry values.");
      }
      const result: AQIData = {
        us_aqi: Number(current.us_aqi ?? 0),
        pm2_5: Number(current.pm2_5 ?? 0),
        pm10: Number(current.pm10 ?? 0),
        carbon_monoxide: Number(current.carbon_monoxide ?? 0),
        nitrogen_dioxide: Number(current.nitrogen_dioxide ?? 0),
        ozone: Number(current.ozone ?? 0),
        latitude,
        longitude
      };
      setAqi(result);
      if (onAddLog) onAddLog("success", `Loaded live AQI (${result.us_aqi}) for ${cityName}`);
    } catch (e: any) {
      const msg = e?.message || `Unable to load live air quality telemetry for ${cityName}.`;
      setErrorMsg(msg);
      if (onAddLog) onAddLog("error", msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchCity = async (searchCityName: string) => {
    if (!searchCityName.trim()) return;
    setIsLoading(true);
    setErrorMsg(null);
    if (onAddLog) onAddLog("agent", `Geocoding location for city "${searchCityName}"...`);

    try {
      const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchCityName.trim())}&count=1`);
      if (!geoRes.ok) {
        throw new Error(`Geocoding service responded with status ${geoRes.status}`);
      }
      const geoData = await geoRes.json();
      if (geoData.results && geoData.results.length > 0) {
        const loc = geoData.results[0];
        const matchedName = `${loc.name}${loc.country ? `, ${loc.country}` : ""}`;
        setCity(matchedName);
        setLat(loc.latitude);
        setLon(loc.longitude);
        await fetchAirQuality(loc.latitude, loc.longitude, matchedName);
        return;
      }
      setErrorMsg(`No matching coordinates found for "${searchCityName}". Please check the city spelling.`);
      setIsLoading(false);
    } catch (err: any) {
      setErrorMsg(err?.message || `Failed to geocode "${searchCityName}". Please retry.`);
      setIsLoading(false);
    }
  };

  const handleAiHealthAnalysis = async () => {
    if (!aqi) return;

    setIsAnalyzing(true);
    setAiHealthReport("");
    if (onAddLog) onAddLog("agent", `AI Environmental Epidemiologist evaluating ambient air composition for ${city}...`);

    try {
      const res = await fetchWithAuth("/api/openrouter/chat", {
        method: "POST",
        body: JSON.stringify({
          model: selectedModel,
          messages: [
            {
              role: "system",
              content: "You are a Chief Environmental Health Officer & Pulmonary Physician."
            },
            {
              role: "user",
              content: `City: ${city}\nUS AQI Index: ${aqi.us_aqi}\nPM2.5: ${aqi.pm2_5} µg/m³\nPM10: ${aqi.pm10} µg/m³\nOzone: ${aqi.ozone} µg/m³\nNO2: ${aqi.nitrogen_dioxide} µg/m³\n\nProvide a 3-bullet outdoor athletic advisory, respiratory risk assessment, and air filtration recommendation.`
            }
          ]
        })
      }, apiKey);

      if (!res.ok) {
        const { message: errMsg } = await extractApiErrorMessage(res, "AI Health advisory failed");
        throw new Error(errMsg);
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content || "";
      if (!text.trim()) {
        throw new Error("AI Health advisory returned an empty response.");
      }
      setAiHealthReport(text.trim());
      if (onAddLog) onAddLog("success", "AI Air Quality Health Advisory generated!");
    } catch (e: any) {
      const msg = e?.message || "Failed to generate AI Health advisory.";
      setAiHealthReport(`⚠️ Health Advisory Error: ${msg}`);
      if (onAddLog) onAddLog("error", msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getAqiBadge = (score: number) => {
    if (score <= 50) return { label: "Good", bg: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" };
    if (score <= 100) return { label: "Moderate", bg: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30" };
    if (score <= 150) return { label: "Unhealthy for Sensitive Groups", bg: "bg-orange-500/15 text-orange-400 border-orange-500/30" };
    return { label: "Unhealthy", bg: "bg-rose-500/15 text-rose-400 border-rose-500/30" };
  };

  return (
    <div className={`w-full min-h-full flex flex-col p-4 md:p-6 transition-colors duration-200 ${
      theme === "dark" ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-900"
    }`}>
      {/* Banner Header */}
      <div className={`p-4 sm:p-5 rounded-2xl border mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
        theme === "dark" ? "bg-gradient-to-r from-zinc-900 via-teal-950/40 to-zinc-900 border-zinc-800" : "bg-white border-slate-200"
      }`}>
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md shrink-0">
            <Wind className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">Environmental Air Quality & Atmospheric Telemetry Agent</h1>
              <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${
                theme === "dark"
                  ? "bg-teal-500/15 text-teal-400 border-teal-500/30"
                  : "bg-teal-50 text-teal-700 border-teal-200"
              }`}>
                Live Open-Meteo Air API
              </span>
            </div>
            <p className={`text-xs mt-0.5 ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
              Live US AQI telemetry, PM2.5 / PM10 fine particles, ozone levels, & AI pulmonary health advisories!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearchCity(city);
            }}
            className="flex flex-wrap items-center gap-2 w-full sm:w-auto"
          >
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Search any city (e.g. Delhi, Beijing, NYC)..."
              className={`px-3.5 py-1.5 rounded-xl text-xs border outline-none focus:border-teal-500 flex-1 sm:flex-none sm:w-56 ${
                theme === "dark"
                  ? "bg-zinc-950 border-zinc-700 text-white placeholder-slate-500"
                  : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400"
              }`}
            />
            <button
              type="submit"
              disabled={isLoading}
              className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold cursor-pointer transition-all shrink-0"
            >
              Search City
            </button>
          </form>

          {["New Delhi", "Tokyo", "London"].map((preset) => (
            <button
              key={preset}
              onClick={() => handleSearchCity(preset)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer border ${
                theme === "dark"
                  ? "bg-zinc-800 border-zinc-700 text-slate-300 hover:bg-zinc-700"
                  : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {preset === "New Delhi" ? "Delhi" : preset}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className={`mb-6 p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
          theme === "dark" ? "bg-rose-500/10 border-rose-500/30 text-rose-300" : "bg-rose-50 border-rose-200 text-rose-700"
        }`}>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            onClick={() => fetchAirQuality(lat, lon, city)}
            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}

      {aqi && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main AQI Gauge (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className={`p-6 rounded-2xl border space-y-4 text-center shadow-sm ${
              theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <div className={`flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                <MapPin className="w-3.5 h-3.5 text-teal-500" /> {city} Atmospheric Telemetry
              </div>

              <div className="py-2">
                <span className="text-5xl font-extrabold font-mono text-teal-500">{aqi.us_aqi}</span>
                <span className={`text-xs block mt-1 ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>US Air Quality Index (AQI)</span>
              </div>

              {(() => {
                const badge = getAqiBadge(aqi.us_aqi);
                return (
                  <span className={`inline-block px-3.5 py-1 text-xs font-extrabold rounded-full border ${badge.bg}`}>
                    {badge.label}
                  </span>
                );
              })()}

              <div className="grid grid-cols-2 gap-2.5 pt-3">
                {[
                  { label: "PM2.5 (Fine Particles)", val: `${aqi.pm2_5} µg/m³` },
                  { label: "PM10 (Coarse Particles)", val: `${aqi.pm10} µg/m³` },
                  { label: "Ozone (O₃)", val: `${aqi.ozone} µg/m³` },
                  { label: "Nitrogen Dioxide (NO₂)", val: `${aqi.nitrogen_dioxide} µg/m³` }
                ].map((metric) => (
                  <div key={metric.label} className={`p-3 rounded-xl border text-left ${
                    theme === "dark" ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"
                  }`}>
                    <span className={`text-[10px] block ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>{metric.label}</span>
                    <span className={`text-xs font-bold font-mono ${theme === "dark" ? "text-white" : "text-slate-900"}`}>{metric.val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* AI Pulmonary & Health Advisory (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className={`p-6 rounded-2xl border space-y-4 shadow-sm ${
              theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <div className={`flex flex-wrap items-center justify-between gap-2 pb-3 border-b ${theme === "dark" ? "border-zinc-800" : "border-slate-200"}`}>
                <h3 className={`text-xs font-bold uppercase tracking-wider ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                  Pulmonary & Athletic Health Advisory
                </h3>
                <button
                  onClick={handleAiHealthAnalysis}
                  disabled={isAnalyzing}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 text-white font-extrabold text-xs flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? "animate-spin" : ""}`} />
                  {isAnalyzing ? "Evaluating..." : "AI Pulmonary Advisory"}
                </button>
              </div>

              {aiHealthReport ? (
                <div className={`p-4 rounded-xl border space-y-2 ${
                  theme === "dark" ? "bg-teal-950/30 border-teal-500/30" : "bg-teal-50 border-teal-200"
                }`}>
                  <h4 className={`text-xs font-bold uppercase flex items-center gap-1.5 ${theme === "dark" ? "text-teal-400" : "text-teal-700"}`}>
                    <Sparkles className="w-3.5 h-3.5" /> AI Pulmonary & Environmental Risk Report
                  </h4>
                  <div className={`text-xs leading-relaxed font-sans whitespace-pre-line ${theme === "dark" ? "text-slate-200" : "text-slate-800"}`}>
                    {aiHealthReport}
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500 italic">
                  Click "AI Pulmonary Advisory" to evaluate outdoor athletic risk, PM2.5 particulate exposure, and mask/filtration guidelines.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
