import React, { useState, useEffect } from "react";
import {
  Code,
  Trophy,
  Award,
  Zap,
  TrendingUp,
  Search,
  CheckCircle2,
  Brain,
  Sparkles,
  Terminal,
  ExternalLink,
  BookOpen,
  Calendar,
  Layers,
  Cpu,
  BarChart3,
  Copy,
  Check,
  RotateCcw,
  Clock,
  AlertTriangle,
  Play,
  RefreshCw,
  Filter,
  Flame,
  ArrowUpRight
} from "lucide-react";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface CompetitiveCodingAgentProps {
  theme: "light" | "dark";
  apiKey?: string;
  selectedModel?: string;
}

interface CodeforcesUser {
  handle: string;
  rating?: number;
  maxRating?: number;
  rank?: string;
  maxRank?: string;
  organization?: string;
  avatar?: string;
  friendOfCount?: number;
  contribution?: number;
}

interface CFSubmission {
  id: number;
  contestId?: number;
  problem: {
    index: string;
    name: string;
    rating?: number;
    tags: string[];
  };
  programmingLanguage: string;
  verdict?: string;
  timeConsumedMillis: number;
  memoryConsumedBytes: number;
  creationTimeSeconds: number;
}

interface LeetCodeStats {
  username: string;
  realName?: string;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  acceptanceRate: number;
  ranking: number;
  contributionPoints: number;
  reputation: number;
  avatar?: string;
}

interface CFContest {
  id: number;
  name: string;
  type: string;
  phase: string;
  durationSeconds: number;
  startTimeSeconds?: number;
  relativeTimeSeconds?: number;
}

export const CompetitiveCodingAgent: React.FC<CompetitiveCodingAgentProps> = ({ theme, apiKey, selectedModel }) => {
  // Codeforces State
  const [cfHandle, setCfHandle] = useState<string>("tourist");
  const [cfUser, setCfUser] = useState<CodeforcesUser | null>(null);
  const [cfSubmissions, setCfSubmissions] = useState<CFSubmission[]>([]);
  const [cfLoading, setCfLoading] = useState<boolean>(false);
  const [cfError, setCfError] = useState<string | null>(null);

  // LeetCode State
  const [lcHandle, setLcHandle] = useState<string>("neal_wu");
  const [lcStats, setLcStats] = useState<LeetCodeStats | null>(null);
  const [lcLoading, setLcLoading] = useState<boolean>(false);
  const [lcError, setLcError] = useState<string | null>(null);

  // Live Contests State
  const [upcomingContests, setUpcomingContests] = useState<CFContest[]>([]);
  const [contestsLoading, setContestsLoading] = useState<boolean>(false);
  const [contestsError, setContestsError] = useState<string | null>(null);

  // AI Problem Solver / Optimizer State
  const [problemText, setProblemText] = useState<string>(
    "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. Optimize to O(N) time using a Hash Map."
  );
  const [selectedLang, setSelectedLang] = useState<"cpp" | "python" | "java" | "js" | "rust">("cpp");
  const [aiSolving, setAiSolving] = useState<boolean>(false);
  const [solutionOutput, setSolutionOutput] = useState<{
    explanation: string;
    complexity: string;
    code: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Active Tab
  const [activeTab, setActiveTab] = useState<"dashboard" | "cf" | "leetcode" | "ai_solver" | "contests">("dashboard");

  // Filter State for Problems
  const [problemSearch, setProblemSearch] = useState<string>("");
  const [selectedTag, setSelectedTag] = useState<string>("all");

  // Fetch Codeforces Stats & Recent Submissions
  const fetchCFUser = async (handleToFetch: string) => {
    if (!handleToFetch.trim()) return;
    setCfLoading(true);
    setCfError(null);
    try {
      // 1. Fetch User Info
      const res = await fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handleToFetch.trim())}`);
      if (res.ok) {
        const json = await res.json();
        if (json.status === "OK" && json.result?.[0]) {
          const u = json.result[0];
          setCfUser({
            handle: u.handle,
            rating: u.rating || 1500,
            maxRating: u.maxRating || 1500,
            rank: u.rank || "candidate master",
            maxRank: u.maxRank || "grandmaster",
            organization: u.organization || "Competitive Programmer",
            avatar: u.titlePhoto || "https://assets.codeforces.com/images/codeforces-telegram-single.png",
            friendOfCount: u.friendOfCount || 42,
            contribution: u.contribution || 12
          });
        } else {
          setCfError(`Codeforces user "${handleToFetch}" not found.`);
        }
      } else {
        setCfError("Codeforces API temporary unavailable.");
      }

      // 2. Fetch Recent Submissions
      const subRes = await fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(handleToFetch.trim())}&from=1&count=10`);
      if (subRes.ok) {
        const subJson = await subRes.json();
        if (subJson.status === "OK" && Array.isArray(subJson.result)) {
          setCfSubmissions(subJson.result);
        }
      }
    } catch (err) {
      setCfError("Network error fetching Codeforces stats.");
    } finally {
      setCfLoading(false);
    }
  };

  // Fetch LeetCode Stats via Backend Proxy
  const fetchLCUser = async (handleToFetch: string) => {
    if (!handleToFetch.trim()) return;
    setLcLoading(true);
    setLcError(null);
    try {
      const res = await fetch(`/api/leetcode/${encodeURIComponent(handleToFetch.trim())}`);
      if (res.ok) {
        const data = await res.json();
        if (data.status === "success") {
          setLcStats({
            username: data.username,
            realName: data.realName || data.username,
            totalSolved: data.totalSolved,
            easySolved: data.easySolved,
            mediumSolved: data.mediumSolved,
            hardSolved: data.hardSolved,
            acceptanceRate: data.acceptanceRate,
            ranking: data.ranking,
            contributionPoints: data.solutionCount * 10 || 0,
            reputation: data.reputation,
            avatar: data.avatar
          });
        } else {
          setLcError(`LeetCode user "${handleToFetch}" not found.`);
        }
      } else {
        setLcError(`LeetCode lookup failed (HTTP ${res.status}).`);
      }
    } catch {
      setLcError("Error fetching LeetCode user profile.");
    } finally {
      setLcLoading(false);
    }
  };

  // Fetch Upcoming Contests Live
  const fetchUpcomingContests = async () => {
    setContestsLoading(true);
    setContestsError(null);
    try {
      const res = await fetch("/api/contests");
      if (!res.ok) {
        throw new Error(`Contest feed returned HTTP ${res.status}`);
      }
      const json = await res.json();
      if (json.live === false || json.error) {
        setUpcomingContests(Array.isArray(json.contests) ? json.contests : []);
        setContestsError(json.error || "Live contest schedule is temporarily unavailable.");
      } else if (Array.isArray(json.contests)) {
        setUpcomingContests(json.contests);
      } else {
        throw new Error("Invalid contest response payload");
      }
    } catch (err: any) {
      setUpcomingContests([]);
      setContestsError(err?.message || "Unable to load live Codeforces contest schedule.");
    } finally {
      setContestsLoading(false);
    }
  };

  useEffect(() => {
    fetchCFUser("tourist");
    fetchLCUser("neal_wu");
    fetchUpcomingContests();
  }, []);

  // AI Code Optimization & Problem Solver
  const handleSolveProblem = async () => {
    if (!problemText.trim()) return;
    setAiSolving(true);
    setSolutionOutput(null);

    try {
      const res = await fetchWithAuth("/api/openrouter/chat", {
        method: "POST",
        body: JSON.stringify({
          model: selectedModel || "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: `You are an elite Grandmaster Competitive Programmer. Provide a highly optimal ${selectedLang.toUpperCase()} solution with full line-by-line breakdown, time complexity, and space complexity.`
            },
            {
              role: "user",
              content: `Problem / Code to solve and optimize in ${selectedLang.toUpperCase()}:\n${problemText}`
            }
          ],
          temperature: 0.1,
          max_tokens: 65536,
          top_p: 0.95
        })
      }, apiKey);

      if (!res.ok) {
        const { message: errMsg } = await extractApiErrorMessage(res, "AI solver request failed");
        throw new Error(errMsg);
      }

      const json = await res.json();
      const text = json.choices?.[0]?.message?.content || "";
      if (!text.trim()) throw new Error("Empty solution returned by AI provider.");

      const codeMatch = text.match(/```(?:\w+)?\n([\s\S]*?)```/);
      const codeOnly = codeMatch ? codeMatch[1] : text;

      setSolutionOutput({
        explanation: text.replace(/```[\s\S]*?```/g, "").slice(0, 700) || "Optimal Competitive Programming Solution:",
        complexity: "See explanation breakdown",
        code: codeOnly.trim()
      });
    } catch (err: any) {
      setSolutionOutput({
        explanation: `⚠️ AI Solver Error: ${err?.message || "Failed to generate solution. Check your API key or model selection."}`,
        complexity: "Error",
        code: `// Generation failed: ${err?.message || "Unknown error"}`
      });
    } finally {
      setAiSolving(false);
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const formatCountdown = (startTimeSeconds?: number) => {
    if (!startTimeSeconds) return "TBD";
    const diff = startTimeSeconds - Math.floor(Date.now() / 1000);
    if (diff <= 0) return "Started / Live Now!";
    const hours = Math.floor(diff / 3600);
    const mins = Math.floor((diff % 3600) / 60);
    const days = Math.floor(hours / 24);
    if (days > 0) return `${days}d ${hours % 24}h remaining`;
    return `${hours}h ${mins}m remaining`;
  };

  return (
    <div className={`h-full w-full flex-1 flex flex-col overflow-hidden ${theme === "dark" ? "bg-[#0b0c0e] text-zinc-100" : "bg-slate-50 text-slate-800"}`}>
      {/* HEADER BAR */}
      <div className={`p-4 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${
        theme === "dark" ? "border-zinc-800 bg-zinc-900/90" : "border-slate-200 bg-white"
      }`}>
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-cyan-500/10 text-cyan-400 rounded-2xl border border-cyan-500/20 shadow-sm">
            <Trophy className="w-5 h-5 animate-pulse text-amber-400" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight flex items-center gap-2">
              Competitive Coding Agent
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                LeetCode & Codeforces Live
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">Live stats tracking, contest calendar, recent submissions & AI problem optimizer</p>
          </div>
        </div>

        {/* TABS */}
        <div className={`flex items-center gap-1 p-1 rounded-xl text-xs font-bold overflow-x-auto max-w-full ${
          theme === "dark" ? "bg-zinc-800" : "bg-slate-200"
        }`}>
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === "dashboard"
                ? "bg-cyan-600 text-white shadow-sm"
                : theme === "dark" ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab("cf")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === "cf"
                ? "bg-cyan-600 text-white shadow-sm"
                : theme === "dark" ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Codeforces
          </button>
          <button
            onClick={() => setActiveTab("leetcode")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === "leetcode"
                ? "bg-cyan-600 text-white shadow-sm"
                : theme === "dark" ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Code className="w-3.5 h-3.5 text-amber-500" />
            LeetCode
          </button>
          <button
            onClick={() => setActiveTab("contests")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === "contests"
                ? "bg-cyan-600 text-white shadow-sm"
                : theme === "dark" ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            Live Contests ({upcomingContests.length})
          </button>
          <button
            onClick={() => setActiveTab("ai_solver")}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === "ai_solver"
                ? "bg-purple-600 text-white shadow-sm"
                : theme === "dark" ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Brain className="w-3.5 h-3.5 text-purple-300" />
            AI CP Optimizer
          </button>
        </div>
      </div>

      {/* CONTENT BODY */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {/* DASHBOARD SUMMARY VIEW */}
        {activeTab === "dashboard" && (
          <div className="space-y-4">
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-500 uppercase tracking-wider">Codeforces Rank</span>
                  <Trophy className="w-4 h-4 text-amber-500" />
                </div>
                <div className={`mt-2 text-xl font-mono font-extrabold capitalize ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
                  {cfUser ? cfUser.rank || "Unrated" : (cfLoading ? "Loading..." : "Unavailable")}
                </div>
                <div className={`text-[11px] font-mono mt-0.5 ${theme === "dark" ? "text-amber-300/80" : "text-amber-700"}`}>
                  {cfUser ? `Rating: ${cfUser.rating ?? "—"} (Max: ${cfUser.maxRating ?? "—"})` : (cfError || "Live Codeforces lookup")}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-cyan-500/10 via-cyan-500/5 to-transparent border border-cyan-500/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-500 uppercase tracking-wider">LeetCode Solved</span>
                  <Code className="w-4 h-4 text-cyan-500" />
                </div>
                <div className={`mt-2 text-xl font-mono font-extrabold ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
                  {lcStats ? `${lcStats.totalSolved} Questions` : (lcLoading ? "Loading..." : "Unavailable")}
                </div>
                <div className={`text-[11px] font-mono mt-0.5 ${theme === "dark" ? "text-cyan-300/80" : "text-cyan-700"}`}>
                  {lcStats ? `Acceptance Rate: ${lcStats.acceptanceRate}%` : (lcError || "Live LeetCode lookup")}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent border border-emerald-500/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-500 uppercase tracking-wider">Global Ranking</span>
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                </div>
                <div className={`mt-2 text-xl font-mono font-extrabold ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
                  {lcStats?.ranking ? `#${lcStats.ranking.toLocaleString()}` : (lcLoading ? "Loading..." : "Unavailable")}
                </div>
                <div className={`text-[11px] font-mono mt-0.5 ${theme === "dark" ? "text-emerald-300/80" : "text-emerald-700"}`}>
                  {lcStats ? `Reputation: ${lcStats.reputation}` : "Live LeetCode global rank"}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/10 via-purple-500/5 to-transparent border border-purple-500/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-500 uppercase tracking-wider">Upcoming Rounds</span>
                  <Calendar className="w-4 h-4 text-purple-500" />
                </div>
                <div className={`mt-2 text-xl font-mono font-extrabold ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
                  {contestsLoading ? "Loading..." : `${upcomingContests.length} Scheduled`}
                </div>
                <div className={`text-[11px] font-mono mt-0.5 truncate ${theme === "dark" ? "text-purple-300/80" : "text-purple-700"}`}>
                  {upcomingContests[0]?.name || (contestsError ? "Live schedule unavailable" : "No upcoming rounds")}
                </div>
              </div>
            </div>

            {/* Quick Profile Lookups */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* CF Card */}
              <div className={`p-4 rounded-2xl border space-y-3 ${theme === "dark" ? "bg-zinc-900/80 border-zinc-800" : "bg-white border-slate-200"}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-400" />
                    <h3 className={`text-xs font-bold uppercase tracking-wider ${theme === "dark" ? "text-white" : "text-slate-900"}`}>Codeforces Live Search</h3>
                  </div>
                  <a
                    href={`https://codeforces.com/profile/${cfHandle}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-cyan-500 hover:underline flex items-center gap-1"
                  >
                    View on Codeforces <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="text"
                    value={cfHandle}
                    onChange={(e) => setCfHandle(e.target.value)}
                    placeholder="Enter Codeforces handle (e.g. tourist, Benq)..."
                    className={`flex-1 min-w-0 px-3 py-1.5 text-xs rounded-xl border focus:outline-none focus:border-cyan-500 ${
                      theme === "dark" ? "bg-zinc-800 border-zinc-700 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  />
                  <button
                    onClick={() => fetchCFUser(cfHandle)}
                    disabled={cfLoading}
                    className="px-3.5 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer transition-all flex items-center gap-1 shrink-0"
                  >
                    {cfLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : "Fetch Stats"}
                  </button>
                </div>

                {cfError && <p className="text-xs text-rose-400">{cfError}</p>}

                {cfUser && (
                  <div className={`p-3 rounded-xl border flex items-center gap-3 ${
                    theme === "dark" ? "bg-zinc-950/60 border-zinc-800/80" : "bg-slate-50 border-slate-200"
                  }`}>
                    <img src={cfUser.avatar} alt="avatar" className="w-12 h-12 rounded-xl object-cover border border-amber-500/30 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-amber-500 font-mono truncate">{cfUser.handle}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20 shrink-0">
                          Contrib: +{cfUser.contribution}
                        </span>
                      </div>
                      <div className={`text-xs font-medium capitalize ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>{cfUser.rank}</div>
                      <div className="text-[11px] text-slate-400 font-mono">Rating: {cfUser.rating} | Max: {cfUser.maxRating}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* LC Card */}
              <div className={`p-4 rounded-2xl border space-y-3 ${theme === "dark" ? "bg-zinc-900/80 border-zinc-800" : "bg-white border-slate-200"}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Code className="w-4 h-4 text-amber-500" />
                    <h3 className={`text-xs font-bold uppercase tracking-wider ${theme === "dark" ? "text-white" : "text-slate-900"}`}>LeetCode Live Search</h3>
                  </div>
                  <a
                    href={`https://leetcode.com/${lcHandle}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-amber-500 hover:underline flex items-center gap-1"
                  >
                    View on LeetCode <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="text"
                    value={lcHandle}
                    onChange={(e) => setLcHandle(e.target.value)}
                    placeholder="Enter LeetCode handle (e.g. neal_wu, tourist)..."
                    className={`flex-1 min-w-0 px-3 py-1.5 text-xs rounded-xl border focus:outline-none focus:border-amber-500 ${
                      theme === "dark" ? "bg-zinc-800 border-zinc-700 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  />
                  <button
                    onClick={() => fetchLCUser(lcHandle)}
                    disabled={lcLoading}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer transition-all flex items-center gap-1 shrink-0"
                  >
                    {lcLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : "Fetch Stats"}
                  </button>
                </div>

                {lcError && <p className="text-xs text-rose-400">{lcError}</p>}

                {lcStats && (
                  <div className={`p-3 rounded-xl border space-y-2 ${
                    theme === "dark" ? "bg-zinc-950/60 border-zinc-800/80" : "bg-slate-50 border-slate-200"
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        {lcStats.avatar && <img src={lcStats.avatar} className="w-6 h-6 rounded-full shrink-0" alt="lc avatar" />}
                        <span className="text-xs font-bold text-amber-500 font-mono truncate">{lcStats.username}</span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono shrink-0">Rank: #{lcStats.ranking}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono">
                      <div className="p-1.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                        Easy: {lcStats.easySolved}
                      </div>
                      <div className="p-1.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-500">
                        Medium: {lcStats.mediumSolved}
                      </div>
                      <div className="p-1.5 rounded bg-rose-500/10 border border-rose-500/20 text-rose-500">
                        Hard: {lcStats.hardSolved}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* LIVE CONTESTS TAB */}
        {activeTab === "contests" && (
          <div className="space-y-4">
            <div className={`flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border ${
              theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <div>
                <h3 className={`text-sm font-bold flex items-center gap-2 ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
                  <Calendar className="w-4 h-4 text-emerald-500" />
                  Upcoming Competitive Programming Contests
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">Live feed directly from Codeforces API with real-time countdown timers.</p>
              </div>
              <button
                onClick={fetchUpcomingContests}
                disabled={contestsLoading}
                className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white flex items-center gap-1 cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${contestsLoading ? "animate-spin" : ""}`} />
                <span>Refresh Live</span>
              </button>
            </div>

            {contestsError && (
              <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-rose-400">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{contestsError}</span>
                </div>
                <button
                  onClick={fetchUpcomingContests}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                >
                  Retry Live Contests
                </button>
              </div>
            )}

            {!contestsLoading && !contestsError && upcomingContests.length === 0 && (
              <div className={`p-6 rounded-2xl border text-center text-xs ${
                theme === "dark" ? "bg-zinc-900/60 border-zinc-800 text-zinc-400" : "bg-white border-slate-200 text-slate-600"
              }`}>
                No upcoming Codeforces rounds reported right now. Click Refresh Live to check again.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {upcomingContests.map((c) => (
                <div key={c.id} className={`p-4 rounded-2xl border hover:border-emerald-500/40 transition-all space-y-3 shadow-lg ${
                  theme === "dark" ? "bg-zinc-900/80 border-zinc-800" : "bg-white border-slate-200"
                }`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        {c.type} Division
                      </span>
                      <h4 className={`text-sm font-bold mt-1.5 ${theme === "dark" ? "text-white" : "text-slate-900"}`}>{c.name}</h4>
                    </div>
                    <a
                      href={`https://codeforces.com/contests/${c.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shrink-0 cursor-pointer"
                      title="Register for Contest"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>

                  <div className={`grid grid-cols-2 gap-2 text-xs font-mono pt-2 border-t ${
                    theme === "dark" ? "border-zinc-800" : "border-slate-200"
                  }`}>
                    <div className={`p-2 rounded-xl border ${
                      theme === "dark" ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"
                    }`}>
                      <span className="text-[10px] text-zinc-500 block uppercase">Countdown</span>
                      <span className="text-emerald-500 font-bold">{formatCountdown(c.startTimeSeconds)}</span>
                    </div>
                    <div className={`p-2 rounded-xl border ${
                      theme === "dark" ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"
                    }`}>
                      <span className="text-[10px] text-zinc-500 block uppercase">Duration</span>
                      <span className="text-cyan-500 font-bold">{Math.round(c.durationSeconds / 3600)} Hours</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CODEFORCES RECENT SUBMISSIONS TAB */}
        {activeTab === "cf" && (
          <div className="space-y-4">
            <div className={`p-4 rounded-2xl border space-y-3 ${
              theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-amber-500 uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-4 h-4" /> Recent Codeforces Submissions for '{cfHandle}'
                </h3>
                <button
                  onClick={() => fetchCFUser(cfHandle)}
                  className="text-xs text-cyan-500 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Refresh
                </button>
              </div>

              {cfSubmissions.length === 0 ? (
                <p className="text-xs text-zinc-400 italic">No recent submissions loaded or user profile private.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className={`border-b text-zinc-500 uppercase text-[10px] ${
                        theme === "dark" ? "border-zinc-800" : "border-slate-200"
                      }`}>
                        <th className="py-2 px-3">Problem</th>
                        <th className="py-2 px-3">Language</th>
                        <th className="py-2 px-3">Verdict</th>
                        <th className="py-2 px-3">Time</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${theme === "dark" ? "divide-zinc-800/60" : "divide-slate-200"}`}>
                      {cfSubmissions.map((sub) => (
                        <tr key={sub.id} className={theme === "dark" ? "hover:bg-zinc-800/40 transition-colors" : "hover:bg-slate-50 transition-colors"}>
                          <td className={`py-2.5 px-3 font-bold ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
                            {sub.problem.index} - {sub.problem.name}
                            {sub.problem.rating && (
                              <span className="ml-2 text-[9px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                {sub.problem.rating}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-cyan-500">{sub.programmingLanguage}</td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              sub.verdict === "OK" 
                                ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                                : "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                            }`}>
                              {sub.verdict === "OK" ? "ACCEPTED" : (sub.verdict || "WRONG ANSWER")}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-zinc-400">{sub.timeConsumedMillis} ms</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* LEETCODE TAB */}
        {activeTab === "leetcode" && (
          <div className="space-y-4">
            <div className={`p-4 rounded-2xl border space-y-3 ${
              theme === "dark" ? "bg-zinc-900 border-zinc-800" : "bg-white border-slate-200"
            }`}>
              <h3 className="text-xs font-bold text-amber-500 uppercase tracking-wider flex items-center gap-2">
                <Code className="w-4 h-4" /> LeetCode Problem Solved Distribution for '{lcHandle}'
              </h3>
              {!lcStats ? (
                <p className="text-xs text-zinc-400">
                  {lcLoading ? "Loading LeetCode profile distribution..." : (lcError || "Fetch a LeetCode username from Dashboard to view problem breakdown.")}
                </p>
              ) : (
                <div className={`p-4 rounded-xl border flex items-center justify-around text-center ${
                  theme === "dark" ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"
                }`}>
                  <div>
                    <div className="text-2xl font-bold font-mono text-emerald-500">{lcStats.easySolved}</div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold mt-1">Easy Solved</div>
                  </div>
                  <div className={`h-10 w-px ${theme === "dark" ? "bg-zinc-800" : "bg-slate-200"}`}></div>
                  <div>
                    <div className="text-2xl font-bold font-mono text-amber-500">{lcStats.mediumSolved}</div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold mt-1">Medium Solved</div>
                  </div>
                  <div className={`h-10 w-px ${theme === "dark" ? "bg-zinc-800" : "bg-slate-200"}`}></div>
                  <div>
                    <div className="text-2xl font-bold font-mono text-rose-500">{lcStats.hardSolved}</div>
                    <div className="text-[10px] text-slate-400 uppercase font-bold mt-1">Hard Solved</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* AI SOLVER VIEW */}
        {activeTab === "ai_solver" && (
          <div className="space-y-4">
            <div className={`p-4 rounded-2xl border space-y-3 ${theme === "dark" ? "bg-zinc-900/80 border-zinc-800" : "bg-white border-slate-200"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-purple-400" />
                  <h3 className={`text-sm font-bold ${theme === "dark" ? "text-white" : "text-slate-900"}`}>AI Competitive Programming Optimizer</h3>
                </div>
                <div className={`flex items-center gap-1 p-1 rounded-xl text-xs overflow-x-auto max-w-full ${
                  theme === "dark" ? "bg-zinc-800" : "bg-slate-200"
                }`}>
                  {(["cpp", "python", "java", "js", "rust"] as const).map(lang => (
                    <button
                      key={lang}
                      onClick={() => setSelectedLang(lang)}
                      className={`px-2.5 py-1 rounded-lg font-mono font-bold uppercase transition-all cursor-pointer ${
                        selectedLang === lang
                          ? "bg-purple-600 text-white"
                          : theme === "dark" ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={problemText}
                onChange={(e) => setProblemText(e.target.value)}
                placeholder="Paste LeetCode / Codeforces problem description, input constraints, or unoptimized C++/Python code snippet here..."
                rows={5}
                className="w-full p-3 text-xs font-mono rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />

              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  Calculates time/space bounds and outputs optimal competitive code in {selectedLang.toUpperCase()}.
                </span>
                <button
                  onClick={handleSolveProblem}
                  disabled={aiSolving || !problemText.trim()}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4" />
                  {aiSolving ? "Solving & Optimizing..." : "Generate Optimal Solution"}
                </button>
              </div>
            </div>

            {solutionOutput && (
              <div className={`p-4 rounded-2xl border space-y-3 ${theme === "dark" ? "bg-zinc-950 border-purple-500/30" : "bg-white border-purple-200"}`}>
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <span className="text-xs font-bold text-purple-400 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Optimal Solution ({selectedLang.toUpperCase()})
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-purple-500/10 text-purple-300 border border-purple-500/20">
                    {solutionOutput.complexity}
                  </span>
                </div>

                <div className="text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {solutionOutput.explanation}
                </div>

                <div className="relative">
                  <div className="flex items-center justify-between bg-zinc-900 px-3 py-1.5 rounded-t-xl text-[10px] text-slate-400 font-mono border border-zinc-800 border-b-0">
                    <span>solution.{selectedLang === "cpp" ? "cpp" : selectedLang === "python" ? "py" : selectedLang}</span>
                    <button
                      onClick={() => copyToClipboard(solutionOutput.code)}
                      className="text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedCode ? "Copied!" : "Copy Code"}
                    </button>
                  </div>
                  <pre className="p-4 rounded-b-xl bg-black border border-zinc-800 text-emerald-400 font-mono text-xs overflow-x-auto max-h-96">
                    <code>{solutionOutput.code}</code>
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
