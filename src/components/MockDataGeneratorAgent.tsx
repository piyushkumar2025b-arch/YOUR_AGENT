import React, { useState } from "react";
import {
  Users,
  Code2,
  Copy,
  Check,
  RefreshCw,
  Sparkles,
  Database,
  FileCode,
  Layers,
  Bot,
  Zap,
  Download
} from "lucide-react";

interface MockDataGeneratorAgentProps {
  apiKey?: string;
  selectedModel?: string;
  theme: "light" | "dark";
  onAddLog?: (type: string, msg: string) => void;
}

export const MockDataGeneratorAgent: React.FC<MockDataGeneratorAgentProps> = ({
  apiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme,
  onAddLog
}) => {
  const [dataCount, setDataCount] = useState<number>(5);
  const [generatedUsers, setGeneratedUsers] = useState<any[]>([]);
  const [jsonPayload, setJsonPayload] = useState<string>("");
  const [sqlPayload, setSqlPayload] = useState<string>("");
  const [tsInterface, setTsInterface] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<string>("");

  React.useEffect(() => {
    handleFetchRandomUsers();
  }, []);

  const handleFetchRandomUsers = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    if (onAddLog) onAddLog("agent", `Generating ${dataCount} realistic user personas & API schemas from RandomUser API...`);

    try {
      let results: any[] = [];
      const backendRes = await fetch(`/api/random-users?results=${dataCount}`);
      if (backendRes.ok) {
        const data = await backendRes.json();
        results = data.results || [];
      } else {
        const directRes = await fetch(`https://randomuser.me/api/?results=${dataCount}`);
        if (directRes.ok) {
          const data = await directRes.json();
          results = data.results || [];
        }
      }

      if (!results.length) {
        throw new Error("RandomUser service returned no profiles. Please retry.");
      }

      setGeneratedUsers(results);

      const cleanUsers = results.map((u: any, index: number) => ({
        id: index + 1,
        uuid: u.login.uuid,
        name: `${u.name.first} ${u.name.last}`,
        email: u.email,
        username: u.login.username,
        role: index % 2 === 0 ? "Developer" : "Product Manager",
        country: u.location.country,
        city: u.location.city,
        avatar: u.picture.medium
      }));

      setJsonPayload(JSON.stringify(cleanUsers, null, 2));

      const sql = `INSERT INTO users (id, uuid, full_name, email, role, country)\nVALUES\n` +
        cleanUsers.map((u: any) => `  ('${u.id}', '${u.uuid}', '${u.name.replace(/'/g, "''")}', '${u.email}', '${u.role}', '${u.country.replace(/'/g, "''")}')`).join(",\n") + ";";
      setSqlPayload(sql);

      const ts = `export interface UserProfile {\n  id: number;\n  uuid: string;\n  name: string;\n  email: string;\n  username: string;\n  role: 'Developer' | 'Product Manager' | 'Designer';\n  country: string;\n  city: string;\n  avatar: string;\n}`;
      setTsInterface(ts);

      if (onAddLog) onAddLog("success", `Generated ${results.length} developer test profiles & SQL/TS payloads!`);
    } catch (e: any) {
      const msg = e?.message || "Failed to fetch live random users.";
      setErrorMsg(msg);
      setGeneratedUsers([]);
      if (onAddLog) onAddLog("error", msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(""), 2000);
  };

  const isDark = theme === "dark";

  return (
    <div className={`w-full min-h-full flex flex-col p-4 md:p-6 transition-colors duration-200 ${
      isDark ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-900"
    }`}>
      {/* Banner Header */}
      <div className={`p-5 rounded-2xl border mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
        isDark ? "bg-gradient-to-r from-zinc-900 via-rose-950/40 to-zinc-900 border-zinc-800" : "bg-white border-slate-200"
      }`}>
        <div className="flex items-center gap-3.5">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight">Seed Payload & User Persona Generator</h1>
              <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${
                isDark ? "bg-rose-500/15 text-rose-400 border-rose-500/30" : "bg-rose-50 text-rose-700 border-rose-200"
              }`}>
                Live RandomUser REST API
              </span>
            </div>
            <p className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Generate realistic user profiles, JSON payloads, SQL database seeds, & TypeScript types instantly!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={dataCount}
            onChange={(e) => setDataCount(Number(e.target.value))}
            className={`px-3 py-2 rounded-2xl text-xs font-bold border outline-none ${
              isDark ? "bg-zinc-950 border-zinc-800 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
            }`}
          >
            <option value={3}>3 Users</option>
            <option value={5}>5 Users</option>
            <option value={10}>10 Users</option>
          </select>

          <button
            onClick={handleFetchRandomUsers}
            disabled={isLoading}
            className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 text-white font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-rose-500/20 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Generate Payload
          </button>
        </div>
      </div>

      {errorMsg ? (
        <div className={`max-w-xl mx-auto w-full p-6 rounded-2xl border text-center space-y-3 ${
          isDark ? "bg-zinc-900 border-zinc-800 text-rose-300" : "bg-white border-rose-200 text-rose-700"
        }`}>
          <p className="text-xs font-semibold">{errorMsg}</p>
          <button
            onClick={handleFetchRandomUsers}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
          >
            Retry RandomUser Fetch
          </button>
        </div>
      ) : generatedUsers.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* User Cards (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <div className={`p-4 rounded-2xl border space-y-3 ${
              isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <h3 className={`text-xs font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                Generated Personas ({generatedUsers.length})
              </h3>

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {generatedUsers.map((u, i) => (
                  <div key={i} className={`p-3 rounded-xl border flex items-center gap-3 ${
                    isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"
                  }`}>
                    <img src={u.picture.medium} alt={`${u.name.first} ${u.name.last}`} className={`w-10 h-10 rounded-full border shrink-0 ${isDark ? "border-zinc-700" : "border-slate-300"}`} />
                    <div className="min-w-0">
                      <h4 className={`text-xs font-bold truncate ${isDark ? "text-white" : "text-slate-900"}`}>{u.name.first} {u.name.last}</h4>
                      <p className={`text-[11px] font-mono truncate ${isDark ? "text-slate-400" : "text-slate-600"}`}>{u.email}</p>
                      <span className="text-[10px] text-rose-500 font-semibold">{u.location.city}, {u.location.country}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* JSON / SQL / TS Code Exports (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className={`p-5 rounded-2xl border space-y-4 shadow-sm ${
              isDark ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              {/* JSON Payload Export */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs font-bold uppercase flex items-center gap-1.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                    <Code2 className="w-3.5 h-3.5 text-rose-500" /> JSON Payload
                  </h4>
                  <button
                    onClick={() => handleCopy(jsonPayload, "json")}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer border ${
                      isDark ? "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-slate-300" : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                    }`}
                  >
                    {copiedType === "json" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    {copiedType === "json" ? "Copied" : "Copy JSON"}
                  </button>
                </div>
                <pre className={`p-3 rounded-xl border text-[11px] font-mono overflow-x-auto max-h-40 ${
                  isDark ? "bg-zinc-950 border-zinc-800 text-emerald-400" : "bg-slate-900 border-slate-800 text-emerald-300"
                }`}>
                  {jsonPayload}
                </pre>
              </div>

              {/* SQL Payload Export */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs font-bold uppercase flex items-center gap-1.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                    <Database className="w-3.5 h-3.5 text-rose-500" /> SQL Seed Statement
                  </h4>
                  <button
                    onClick={() => handleCopy(sqlPayload, "sql")}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer border ${
                      isDark ? "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-slate-300" : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                    }`}
                  >
                    {copiedType === "sql" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    {copiedType === "sql" ? "Copied" : "Copy SQL"}
                  </button>
                </div>
                <pre className={`p-3 rounded-xl border text-[11px] font-mono overflow-x-auto max-h-32 ${
                  isDark ? "bg-zinc-950 border-zinc-800 text-sky-400" : "bg-slate-900 border-slate-800 text-sky-300"
                }`}>
                  {sqlPayload}
                </pre>
              </div>

              {tsInterface && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className={`text-xs font-bold uppercase flex items-center gap-1.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      <FileCode className="w-3.5 h-3.5 text-rose-500" /> TypeScript Interface
                    </h4>
                    <button
                      onClick={() => handleCopy(tsInterface, "ts")}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer border ${
                        isDark ? "bg-zinc-800 hover:bg-zinc-700 border-zinc-700 text-slate-300" : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                      }`}
                    >
                      {copiedType === "ts" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      {copiedType === "ts" ? "Copied" : "Copy TS"}
                    </button>
                  </div>
                  <pre className={`p-3 rounded-xl border text-[11px] font-mono overflow-x-auto max-h-32 ${
                    isDark ? "bg-zinc-950 border-zinc-800 text-violet-300" : "bg-slate-900 border-slate-800 text-violet-300"
                  }`}>
                    {tsInterface}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
