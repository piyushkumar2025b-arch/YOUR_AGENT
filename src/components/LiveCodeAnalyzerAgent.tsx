import React, { useState } from "react";
import { CodeHighlighter } from "./common/CodeHighlighter";
import {
  ShieldAlert,
  Code2,
  Sparkles,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  Terminal,
  Cpu,
  Layers,
  Bug,
  Wrench,
  Bot
} from "lucide-react";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface LiveCodeAnalyzerAgentProps {
  apiKey?: string;
  selectedModel?: string;
  theme: "light" | "dark";
  onAddLog?: (type: string, msg: string) => void;
}

export const LiveCodeAnalyzerAgent: React.FC<LiveCodeAnalyzerAgentProps> = ({
  apiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme,
  onAddLog
}) => {
  const [codeSnippet, setCodeSnippet] = useState<string>(`// Sample Code for Security & Performance Refactoring Audit
async function fetchUserData(userId) {
  const query = "SELECT * FROM users WHERE id = '" + userId + "'"; // Potential SQL Injection
  console.log("Executing query: " + query);
  
  let userList = [];
  for (let i = 0; i < 1000; i++) {
    // Inefficient loop execution
    userList.push({ id: userId, score: Math.random() });
  }
  return userList;
}`);

  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [auditResult, setAuditResult] = useState<{
    score: number;
    securityIssues: string[];
    perfImprovements: string[];
    refactoredCode: string;
  } | null>(null);

  const [copied, setCopied] = useState<boolean>(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  const handleRunSecurityAudit = async () => {
    setIsAuditing(true);
    setAuditResult(null);
    setAuditError(null);
    if (onAddLog) onAddLog("agent", "Initiating AST Security & Refactoring Audit Agent scan...");

    try {
      const prompt = `Perform a comprehensive Security Audit, Time Complexity Analysis, and Modern TypeScript Refactoring on this code:

\`\`\`typescript
${codeSnippet}
\`\`\`

Return JSON in this format:
{
  "score": 85,
  "securityIssues": ["Potential SQL Injection vulnerability", "Exposing raw logs in production"],
  "perfImprovements": ["Avoid allocation inside tight loops", "Use parameterized database queries"],
  "refactoredCode": "// Refactored Code Here..."
}`;

      const res = await fetchWithAuth(
        "/api/openrouter/chat",
        {
          method: "POST",
          body: JSON.stringify({
            model: selectedModel,
            messages: [
              {
                role: "system",
                content: "You are a Senior Principal Security Auditor and TypeScript Optimizer. Output JSON only."
              },
              { role: "user", content: prompt }
            ],
            temperature: 0.3
          })
        },
        apiKey
      );

      if (res.ok) {
        const data = await res.json();
        const rawContent = data.choices?.[0]?.message?.content || "";
        const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          setAuditResult(parsed);
          if (onAddLog) onAddLog("success", `Security Audit completed! Health Score: ${parsed.score}/100`);
        } else {
          throw new Error("AI returned an unexpected format instead of JSON.");
        }
      } else {
        const { message } = await extractApiErrorMessage(res, `API call failed (${res.status})`);
        throw new Error(message);
      }
    } catch (err: any) {
      const msg = err?.message || "Security & Refactor audit unavailable. Check your AI API key in Settings.";
      setAuditError(msg);
      if (onAddLog) onAddLog("error", `Security audit error: ${msg}`);
    } finally {
      setIsAuditing(false);
    }
  };

  const handleCopyCode = () => {
    if (!auditResult?.refactoredCode) return;
    navigator.clipboard.writeText(auditResult.refactoredCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`w-full min-h-full flex flex-col p-3 sm:p-4 md:p-6 transition-colors duration-200 ${
      theme === "dark" ? "bg-zinc-950 text-white" : "bg-slate-50 text-slate-900"
    }`}>
      {/* Agent Banner */}
      <div className={`p-4 sm:p-5 rounded-2xl border mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
        theme === "dark" ? "bg-gradient-to-r from-zinc-900 via-rose-950/30 to-zinc-900 border-zinc-800" : "bg-white border-slate-200"
      }`}>
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-600 text-white shadow-md shrink-0">
            <ShieldAlert className="w-6 h-6 animate-bounce" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">AST Security & Code Refactoring Agent</h1>
              <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${
                theme === "dark" ? "bg-rose-500/15 text-rose-400 border-rose-500/30" : "bg-rose-100 text-rose-700 border-rose-300"
              }`}>
                OWASP & Performance Inspector
              </span>
            </div>
            <p className={`text-xs mt-0.5 ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
              Analyzes TypeScript/JavaScript code for security vulnerabilities, time/space complexity bottlenecks, and generates clean refactored code!
            </p>
          </div>
        </div>

        <button
          onClick={handleRunSecurityAudit}
          disabled={isAuditing}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-rose-600/20 transition-all cursor-pointer disabled:opacity-50 shrink-0"
        >
          {isAuditing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          <span>{isAuditing ? "Auditing Code..." : "Run Security & Refactor Audit"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Source Code Editor Input (6 cols) */}
        <div className="lg:col-span-6 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Code2 className="w-4 h-4 text-rose-400" /> Source Code Snippet
            </h3>
            <span className="text-[10px] text-slate-500 font-mono">TypeScript / JavaScript</span>
          </div>

          <textarea
            value={codeSnippet}
            onChange={(e) => setCodeSnippet(e.target.value)}
            rows={14}
            className={`w-full p-4 rounded-2xl font-mono text-xs border outline-none resize-none transition-all ${
              theme === "dark"
                ? "bg-zinc-900 border-zinc-800 text-emerald-400 focus:border-rose-500"
                : "bg-white border-slate-200 text-slate-900 focus:border-rose-500"
            }`}
          />
        </div>

        {/* Audit Output View (6 cols) */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {auditResult ? (
            <div className={`p-5 rounded-2xl border shadow-sm flex flex-col gap-4 ${
              theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              {/* Score Indicator */}
              <div className={`flex items-center justify-between border-b pb-3 ${theme === "dark" ? "border-zinc-800" : "border-slate-200"}`}>
                <div>
                  <h3 className="text-sm font-bold">Code Health & Security Score</h3>
                  <span className={`text-xs ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>AST Analysis Report</span>
                </div>
                <div className={`px-4 py-1.5 rounded-2xl font-mono font-extrabold text-sm border ${
                  auditResult.score >= 80
                    ? theme === "dark" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" : "bg-emerald-100 text-emerald-800 border-emerald-300"
                    : theme === "dark" ? "bg-rose-500/10 text-rose-400 border-rose-500/30" : "bg-rose-100 text-rose-800 border-rose-300"
                }`}>
                  {auditResult.score} / 100
                </div>
              </div>

              {/* Security Issues */}
              <div>
                <h4 className={`text-xs font-bold mb-2 flex items-center gap-1.5 ${theme === "dark" ? "text-rose-400" : "text-rose-700"}`}>
                  <ShieldAlert className="w-4 h-4" /> Detected Security Vulnerabilities ({auditResult.securityIssues.length})
                </h4>
                <ul className="space-y-1.5">
                  {auditResult.securityIssues.map((issue, idx) => (
                    <li key={idx} className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 ${
                      theme === "dark" ? "bg-rose-950/30 border-rose-500/30 text-rose-200" : "bg-rose-50 border-rose-200 text-rose-900"
                    }`}>
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span>{issue}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Refactored Code */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className={`text-xs font-bold flex items-center gap-1.5 ${theme === "dark" ? "text-emerald-400" : "text-emerald-700"}`}>
                    <Wrench className="w-4 h-4" /> Refactored Clean Code
                  </h4>
                  <button
                    onClick={handleCopyCode}
                    className={`p-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      theme === "dark" ? "bg-zinc-800 text-white hover:bg-zinc-700" : "bg-slate-200 text-slate-800 hover:bg-slate-300"
                    }`}
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    {copied ? "Copied" : "Copy Code"}
                  </button>
                </div>

                <CodeHighlighter
                  code={auditResult.refactoredCode}
                  language="typescript"
                />
              </div>
            </div>
          ) : auditError ? (
            <div className={`p-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-xs flex items-start gap-2.5 ${
              theme === "dark" ? "text-rose-400" : "text-rose-700"
            }`}>
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Security Audit Unavailable</p>
                <p className="mt-1 opacity-90">{auditError}</p>
              </div>
            </div>
          ) : (
            <div className={`h-full flex flex-col items-center justify-center p-8 border border-dashed rounded-2xl text-xs text-center ${
              theme === "dark" ? "border-zinc-800 text-slate-400" : "border-slate-300 text-slate-600"
            }`}>
              <Bot className="w-8 h-8 text-rose-500 mb-2 animate-pulse" />
              <p>Click "Run Security & Refactor Audit" to let the agent inspect your code!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
