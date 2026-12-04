import React, { useState, useEffect, useRef } from "react";
import {
  Bot,
  Key,
  Sparkles,
  ShieldCheck,
  Github,
  Globe,
  Cpu,
  ExternalLink,
  Check,
  Eye,
  EyeOff,
  Database,
  Mail,
  Code,
  Terminal,
  Layout,
  ArrowRight,
  Server,
  CheckCircle2,
  RefreshCw,
  Play,
  ChevronDown,
  ShieldAlert
} from "lucide-react";
import { DotInteractiveCanvas } from "./DotInteractiveCanvas";
import { DevelopedForSection } from "./DevelopedForSection";
import { VibeCoderVideoCanvas } from "./VibeCoderVideoCanvas";
import { NeonSignature } from "./NeonSignature";
import { InteractiveArchitectureShowcase } from "./InteractiveArchitectureShowcase";
import { LandingPageMetricsBanner } from "./LandingPageMetricsBanner";
import { LandingPageTestimonials } from "./LandingPageTestimonials";
import { HeroInteractiveTerminal } from "./HeroInteractiveTerminal";
import { SystemCapabilitiesMatrix } from "./SystemCapabilitiesMatrix";
import { LiveSystemBenchmarkConsole } from "./LiveSystemBenchmarkConsole";
import { TopScrollProgressBar } from "./TopScrollProgressBar";
import { HumanizedTokenEfficiencyMeter } from "./HumanizedTokenEfficiencyMeter";
import { HumanizedMakerNote } from "./HumanizedMakerNote";
import { isValidOpenRouterKey } from "../utils/keyObfuscation";
import { setAuthToken } from "../utils/apiAuth";

import heroDashboardImg from "../assets/images/hero_agent_dashboard_1784901158122.jpg";
import swarmNetworkImg from "../assets/images/swarm_network_nodes_1784901176547.jpg";
import cloudSyncImg from "../assets/images/cloud_security_sync_1784901192412.jpg";

interface LandingPageProps {
  apiKey: string;
  onSaveApiKey: (key: string) => void;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  availableModels: { id: string; name: string }[];
  onEnterWorkspace: (workspaceName: string, authType: "google" | "github" | "guest" | "email") => void;
  onGoogleSignIn: () => Promise<any>;
  theme: "light" | "dark";
  onToggleTheme?: () => void;
  onOpenMathPlotter?: () => void;
  onOpenSecurityShield?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  apiKey,
  onSaveApiKey,
  selectedModel,
  onSelectModel,
  availableModels,
  onEnterWorkspace,
  onGoogleSignIn,
  onOpenMathPlotter,
  onOpenSecurityShield
}) => {
  const [localKey, setLocalKey] = useState<string>(apiKey || "");
  const [showKey, setShowKey] = useState<boolean>(false);
  const [keySaved, setKeySaved] = useState<boolean>(!!apiKey);
  const [workspaceName, setWorkspaceName] = useState<string>("Enterprise Dev Studio");
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Live Swarm Simulator State
  const [simTask, setSimTask] = useState<string>("Build E-Commerce SaaS with Supabase & Stripe");
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simStep, setSimStep] = useState<number>(0);
  const [simLogs, setSimLogs] = useState<string[]>([]);

  // FAQ Accordion Toggle State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Auth Mode State (Direct Guest Entry, OAuth, or Email)
  const [authMode, setAuthMode] = useState<"guest" | "oauth" | "email">("guest");
  const [emailInput, setEmailInput] = useState<string>("");
  const [passwordInput, setPasswordInput] = useState<string>("");
  const [isSignUp, setIsSignUp] = useState<boolean>(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleGuestEntry = () => {
    onEnterWorkspace(workspaceName.trim() || "Guest Developer Studio", "guest");
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput || !passwordInput) {
      setAuthError("Please provide both email and password.");
      return;
    }
    setIsAuthLoading(true);
    setAuthError(null);

    try {
      const endpoint = isSignUp ? "/api/auth/signup" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailInput.trim(),
          password: passwordInput,
          name: workspaceName || "Studio Developer"
        })
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        setAuthError(data.error || "Authentication failed.");
      } else {
        if (data.token) {
          setAuthToken(data.token);
        }
        onEnterWorkspace(workspaceName.trim() || "Enterprise Dev Studio", "email");
      }
    } catch (err: any) {
      setAuthError(err.message || "Connection error during authentication.");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const githubPopupRef = useRef<Window | null>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) {
        return;
      }
      if (githubPopupRef.current && event.source !== githubPopupRef.current) {
        return;
      }
      if (event.data?.type === "OAUTH_AUTH_SUCCESS") {
        setIsAuthLoading(false);
        if (event.data.token) {
          setAuthToken(event.data.token);
        }
        if (githubPopupRef.current && !githubPopupRef.current.closed) {
          try {
            githubPopupRef.current.close();
          } catch {}
        }
        githubPopupRef.current = null;
        onEnterWorkspace(workspaceName.trim() || "Enterprise Dev Studio", event.data.provider || "github");
      }
    };
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [workspaceName, onEnterWorkspace]);

  const handleSaveKey = () => {
    onSaveApiKey(localKey.trim());
    setKeySaved(true);
    setTimeout(() => setKeySaved(false), 2500);
  };

  const handleGoogleAuth = async () => {
    setIsAuthLoading(true);
    setAuthError(null);
    try {
      await onGoogleSignIn();
      onEnterWorkspace(workspaceName.trim() || "Enterprise Dev Studio", "google");
    } catch (err: any) {
      if (err?.message?.includes("popup-closed-by-user")) {
        setAuthError("Google Sign-in popup was closed. Please try again.");
      } else {
        setAuthError(err?.message || "Google Sign-In failed. Please try signing in again.");
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleGithubAuth = async () => {
    setIsAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/github/url", { credentials: "include" });
      if (!res.ok) {
        throw new Error("Unable to reach authentication service.");
      }
      const data = await res.json();
      if (!data.configured || !data.url) {
        setAuthError(data.message || "GitHub OAuth is not configured on this deployment. Please sign in with Email, Google, or enter as Guest.");
        setIsAuthLoading(false);
        return;
      }

      const popup = window.open(
        data.url,
        "github_oauth_popup",
        "width=600,height=700,scrollbars=yes,status=yes"
      );

      githubPopupRef.current = popup;

      if (!popup) {
        setAuthError("Popup blocked by browser. Please allow popups to sign in with GitHub.");
        setIsAuthLoading(false);
      }
    } catch (err: any) {
      setAuthError(`GitHub authentication error: ${err.message || "Failed to launch popup"}`);
      setIsAuthLoading(false);
    }
  };

  const runSwarmSimulation = async () => {
    if (isSimulating) return;
    const trimmedTask = simTask.trim() || "Build E-Commerce SaaS with Supabase & Stripe";
    setIsSimulating(true);
    setSimStep(1);
    setSimLogs([`[Swarm Master] Dispatching architectural plan for: ${trimmedTask}`]);

    try {
      const res = await fetch("/api/swarm/plan", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: trimmedTask })
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || `Planner returned status ${res.status}`);
      }

      const steps: Array<{ step: number; agent: string; detail: string }> = Array.isArray(data.steps)
        ? data.steps
        : [];
      const detectedStack: string[] = Array.isArray(data.detectedStack) ? data.detectedStack : [];
      const plannedFiles: string[] = Array.isArray(data.plannedFiles) ? data.plannedFiles : [];

      for (const s of steps) {
        await new Promise((resolve) => setTimeout(resolve, 140));
        setSimStep(s.step);
        setSimLogs((prev) => [...prev, `[${s.agent}] ${s.detail}`]);
      }

      setSimStep(5);
      setSimLogs((prev) => [
        ...prev,
        `[Swarm Master] Plan ready in ${data.durationMs ?? 0}ms | Stack: ${detectedStack.join(", ")} | Files: ${plannedFiles.join(", ")}`
      ]);
    } catch (err: any) {
      setSimLogs((prev) => [...prev, `[Swarm Error] ${err?.message || "Failed to execute plan"}`]);
    } finally {
      setIsSimulating(false);
    }
  };

  const faqData = [
    {
      q: "How does the Zero Token Waste guarantee work?",
      a: "We actively prevent token burn in three ways: 1) Every completed AI response is cached in memory for 10 minutes—if you re-run an identical query, it returns instantly with zero tokens spent. 2) Multi-turn file context is distilled rather than re-uploaded verbatim on every turn. 3) Prompts automatically collapse redundant whitespace before dispatch."
    },
    {
      q: "Do I have to sign up or enter a credit card to use this?",
      a: "No. Click 'Start Building as Guest' to open the full workspace, live sandbox preview, and multi-agent tools immediately without an account."
    },
    {
      q: "Are my API keys and personal files safe?",
      a: "Yes. Custom OpenRouter or Gemini keys stay stored only inside your browser's local environment and are never persisted on any third-party database."
    },
    {
      q: "How does the Google Workspace integration work?",
      a: "Inside the workspace studio you can export file inventories to Google Sheets, generate architecture specifications into Google Docs, inspect calendar schedules, and convert wireframe sketches with Vision."
    },
    {
      q: "Can I export my code to GitHub or download it as a ZIP?",
      a: "Yes. You can push commits directly to connected GitHub repositories or export the complete workspace folder tree as a standard ZIP archive anytime."
    }
  ];

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-clip bg-[#090a0d] text-zinc-100 font-sans">
      <TopScrollProgressBar />

      {/* Subtle architectural dot canvas behind hero */}
      <DotInteractiveCanvas theme="dark" className="!fixed opacity-60" />

      {/* NAVBAR */}
      <header className="fixed top-0 left-0 right-0 z-50 w-full border-b border-zinc-800/80 bg-[#090a0d]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <span className="text-sm font-bold tracking-tight text-white whitespace-nowrap">
              Studio Flow
            </span>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-zinc-400 whitespace-nowrap">
            <a href="#maker-note" onClick={(e) => { e.preventDefault(); scrollToSection("maker-note"); }} className="hover:text-white transition-colors cursor-pointer">Philosophy</a>
            <a href="#token-efficiency" onClick={(e) => { e.preventDefault(); scrollToSection("token-efficiency"); }} className="hover:text-white transition-colors cursor-pointer">Zero Waste</a>
            <a href="#features" onClick={(e) => { e.preventDefault(); scrollToSection("features"); }} className="hover:text-white transition-colors cursor-pointer">Features</a>
            <a href="#simulator" onClick={(e) => { e.preventDefault(); scrollToSection("simulator"); }} className="hover:text-white transition-colors cursor-pointer">Simulator</a>
            <a href="#faq" onClick={(e) => { e.preventDefault(); scrollToSection("faq"); }} className="hover:text-white transition-colors cursor-pointer">FAQ</a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenSecurityShield && (
              <button
                type="button"
                onClick={onOpenSecurityShield}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                title="Open Security Shield & Vulnerability Lab"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Security</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleGuestEntry}
              className="px-3 py-1.5 min-h-[38px] sm:min-h-0 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>Enter as Guest</span>
            </button>

            <a
              href="#auth-section"
              onClick={(e) => { e.preventDefault(); scrollToSection("auth-section"); }}
              className="px-3.5 py-1.5 min-h-[38px] sm:min-h-0 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>Launch Studio</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>
        </div>
      </header>

      <div className="h-16 shrink-0" aria-hidden="true" />

      {/* MAIN FLOW */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-16 sm:pb-24 z-10 space-y-20 sm:space-y-24">

        {/* HERO */}
        <section className="text-center space-y-6 max-w-3xl mx-auto">
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-semibold">
            Built for clarity and zero token waste
          </p>

          <h1
            className="font-bold tracking-tight text-white leading-[1.08]"
            style={{ fontSize: "clamp(2.2rem, 5vw, 4rem)" }}
          >
            Code with Flow.{" "}
            <span className="text-indigo-400 block sm:inline">
              Never Waste a Token.
            </span>
          </h1>

          <p className="text-sm sm:text-base leading-relaxed text-zinc-400 max-w-2xl mx-auto">
            A quiet, precision-engineered workspace to prototype, inspect, and ship full-stack web applications. Describe what you need and run verified TypeScript code right in your browser.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleGuestEntry}
              className="px-6 py-3 min-h-[46px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Start Building as Guest</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <a
              href="#auth-section"
              onClick={(e) => { e.preventDefault(); scrollToSection("auth-section"); }}
              className="px-6 py-3 min-h-[46px] rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-800 font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Sign In or Use API Key</span>
            </a>
          </div>
        </section>

        {/* HERO WORKSPACE SHOWCASE */}
        <section className="max-w-5xl mx-auto space-y-4">
          <div className="rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800">
            <div className="h-10 bg-zinc-900/80 border-b border-zinc-800 px-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700 inline-block shrink-0" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700 inline-block shrink-0" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700 inline-block shrink-0" />
                <span className="ml-2 text-xs font-mono text-zinc-400 truncate">studioflow.app — control room</span>
              </div>
              <div className="hidden sm:flex items-center gap-4 text-[11px] font-mono text-zinc-400 tabular-figures">
                <span>6 Specialist Agents</span>
                <span className="text-zinc-600">|</span>
                <span className="text-zinc-300">Gemini 2.5 Flash</span>
              </div>
            </div>

            <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-950">
              <img
                src={heroDashboardImg}
                alt="Studio Flow workspace editor and preview layout"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <HeroInteractiveTerminal
            onLaunchWorkspace={() => scrollToSection("auth-section")}
            onOpenMathPlotter={onOpenMathPlotter}
          />
        </section>

        {/* CORE PILLARS STRIP */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-800">
            <div className="p-5 sm:p-6 space-y-1">
              <div className="text-lg sm:text-xl font-bold text-white font-mono tabular-figures">0 Wasted Tokens</div>
              <div className="text-xs text-zinc-400">Distilled context and in-memory caching</div>
            </div>
            <div className="p-5 sm:p-6 space-y-1">
              <div className="text-lg sm:text-xl font-bold text-white font-mono tabular-figures">100% Private</div>
              <div className="text-xs text-zinc-400">Keys stay strictly in browser storage</div>
            </div>
            <div className="p-5 sm:p-6 space-y-1">
              <div className="text-lg sm:text-xl font-bold text-white font-mono">Cloud Studio</div>
              <div className="text-xs text-zinc-400">Sheets, Docs, GitHub, and Postgres</div>
            </div>
            <div className="p-5 sm:p-6 space-y-1">
              <div className="text-lg sm:text-xl font-bold text-white font-mono tabular-figures">Port 3000</div>
              <div className="text-xs text-zinc-400">Live sandboxed execution compiler</div>
            </div>
          </div>
        </section>

        {/* MAKER'S NOTE */}
        <div id="maker-note">
          <HumanizedMakerNote />
        </div>

        {/* TOKEN EFFICIENCY METER */}
        <div id="token-efficiency">
          <HumanizedTokenEfficiencyMeter />
        </div>

        {/* WORKFLOW PILLARS */}
        <section id="why-special" className="space-y-10">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-semibold">
              Thoughtful by Design
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Built for Real Engineering Workflows
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Every tool is wired to real runtimes and real APIs so you can inspect data, run code, and ship cleanly.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="p-6 rounded-2xl bg-zinc-900/70 border border-zinc-800 hover:border-zinc-700 transition-colors space-y-3">
              <div className="p-2.5 bg-zinc-800/80 text-emerald-400 rounded-xl w-fit border border-zinc-700/60">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-white">Zero Token Waste</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Identical queries hit in-memory cache immediately while chat file context is compressed automatically.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-zinc-900/70 border border-zinc-800 hover:border-zinc-700 transition-colors space-y-3">
              <div className="p-2.5 bg-zinc-800/80 text-indigo-400 rounded-xl w-fit border border-zinc-700/60">
                <Code className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-white">Code You Can Read</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Standard React, TypeScript, and Tailwind CSS with surgical file diffing and readable component structure.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-zinc-900/70 border border-zinc-800 hover:border-zinc-700 transition-colors space-y-3">
              <div className="p-2.5 bg-zinc-800/80 text-cyan-400 rounded-xl w-fit border border-zinc-700/60">
                <Database className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-white">Cloud & Repo Sync</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Push directly to GitHub repositories, inspect Supabase schemas, and archive builds to Google Drive.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-zinc-900/70 border border-zinc-800 hover:border-zinc-700 transition-colors space-y-3">
              <div className="p-2.5 bg-zinc-800/80 text-amber-400 rounded-xl w-fit border border-zinc-700/60">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-white">Multimodal Vision</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Convert UI wireframes, diagrams, or design screenshots directly into structured React components.
              </p>
            </div>
          </div>
        </section>

        <LandingPageMetricsBanner />

        <LiveSystemBenchmarkConsole />

        <InteractiveArchitectureShowcase />

        <SystemCapabilitiesMatrix
          onLaunchWorkspace={() => scrollToSection("auth-section")}
          onOpenMathPlotter={onOpenMathPlotter}
        />

        <DevelopedForSection />

        <LandingPageTestimonials />

        {/* INTERACTIVE LIVE SWARM SIMULATOR */}
        <section id="simulator" className="space-y-8">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-semibold">
              Interactive Demo
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Live Swarm Execution Planner
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Preview how the multi-agent pipeline decomposes a build request into concrete steps before launching your workspace.
            </p>
          </div>

          <div className="max-w-4xl mx-auto rounded-2xl p-5 sm:p-6 bg-zinc-900/80 border border-zinc-800 space-y-5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="text"
                aria-label="Task prompt for swarm simulation"
                value={simTask}
                onChange={(e) => setSimTask(e.target.value)}
                placeholder="Enter a task to simulate (e.g. Build Realtime Chat App)"
                className="flex-1 w-full rounded-xl px-4 py-3 text-xs font-mono bg-zinc-950 border border-zinc-800 text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={runSwarmSimulation}
                disabled={isSimulating}
                className="px-5 py-3 min-h-[44px] bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 text-white font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                {isSimulating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{isSimulating ? "Planning..." : "Run Simulation"}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                "1. Task Init",
                "2. AST Blueprint",
                "3. Code Generation",
                "4. Build Compiler",
                "5. Deployment"
              ].map((stepLabel, idx) => {
                const isActive = simStep >= idx + 1;
                return (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-lg border text-center transition-colors ${
                      idx === 4 ? "col-span-2 sm:col-span-1" : ""
                    } ${
                      isActive
                        ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-300 font-semibold"
                        : "bg-zinc-950 border-zinc-800 text-zinc-500"
                    }`}
                  >
                    <div className="text-[11px] font-mono">{stepLabel}</div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-zinc-950 p-4 border border-zinc-800 font-mono text-xs text-emerald-400 h-36 overflow-y-auto space-y-1.5">
              <div className="text-zinc-500 border-b border-zinc-800 pb-1.5 mb-2 text-[10px] flex items-center justify-between">
                <span>TERMINAL_OUTPUT_STREAM</span>
                <span>STATUS: {isSimulating ? "RUNNING" : simStep === 5 ? "READY" : "IDLE"}</span>
              </div>
              {simLogs.length === 0 ? (
                <div className="text-zinc-500 italic">Click "Run Simulation" to trace live execution steps.</div>
              ) : (
                simLogs.map((log, i) => (
                  <div key={i} className="leading-relaxed flex items-start gap-2">
                    <span className="text-indigo-400 shrink-0">&gt;</span>
                    <span>{log}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* ENTERPRISE SHOWCASE */}
        <section id="features" className="space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-semibold">
              Workspace Architecture
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Full-Stack Tooling, Unified
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Multi-agent workflows, repository sync, cloud databases, and live execution runtimes inside one calm workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-8 rounded-2xl bg-zinc-900/70 border border-zinc-800">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-mono text-indigo-400 font-semibold uppercase tracking-wider">
                01 / Multi-Agent Swarms
              </p>
              <h3 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                Collaborative Agents with Live File Control
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Assign dedicated roles for Architecture, UI Craft, Security Audits, and QA. Inspect thinking steps, pause loops at any moment, and review surgical diffs.
              </p>
              <ul className="space-y-2.5 text-xs text-zinc-300">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Customizable system prompts and file context attachments</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Instant stop controls and token compression telemetry</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Expandable thinking steps for verifiable edits</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950">
                <img
                  src={swarmNetworkImg}
                  alt="Multi-agent network visualization"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[16/9] object-cover"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center p-6 sm:p-8 rounded-2xl bg-zinc-900/70 border border-zinc-800">
            <div className="lg:col-span-6 lg:order-2 space-y-5">
              <p className="text-xs font-mono text-cyan-400 font-semibold uppercase tracking-wider">
                02 / GitHub & Postgres Pipeline
              </p>
              <h3 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                Repository Commits & Database Queries
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Push workspace commits directly to GitHub, inspect relational Postgres tables on Supabase, and export structured builds without leaving the studio.
              </p>
              <ul className="space-y-2.5 text-xs text-zinc-300">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Direct GitHub repository push & file tree sync</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>SQL schema browser & query runner</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Export clean archives to ZIP, PDF, or Word</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6 lg:order-1">
              <div className="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950">
                <img
                  src={cloudSyncImg}
                  alt="Cloud security and database synchronization pipeline"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[16/9] object-cover"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-6 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-3">
              <Mail className="w-5 h-5 text-amber-400" />
              <h4 className="text-sm font-semibold text-white">Google Workspace & Vision</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Draft messages via Gmail, export project inventories to Sheets and Docs, and archive builds to Drive.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-3">
              <Server className="w-5 h-5 text-cyan-400" />
              <h4 className="text-sm font-semibold text-white">REST API & SQL Studio</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Test HTTP endpoints with SSRF guardrails, inspect formatted JSON payloads, and run relational SQL queries.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-3">
              <Code className="w-5 h-5 text-emerald-400" />
              <h4 className="text-sm font-semibold text-white">Sandboxed Code Execution</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Run JavaScript, TypeScript, and Python inside an isolated workspace runner with live console feedback.
              </p>
            </div>
          </div>
        </section>

        {/* MODEL COMPARISON MATRIX */}
        <section id="matrix" className="space-y-8">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-semibold">
              Model Matrix
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              OpenRouter Model Selection
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Switch instantaneously between fast coding models and deep reasoning models per conversation.
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/70">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-zinc-800 text-[11px] font-mono uppercase text-zinc-400 bg-zinc-950/70">
                  <th className="p-4 pl-6">Model Identifier</th>
                  <th className="p-4">Provider</th>
                  <th className="p-4">Context Window</th>
                  <th className="p-4">Coding Score</th>
                  <th className="p-4 pr-6">Primary Strength</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70 text-xs font-mono tabular-figures">
                <tr className="hover:bg-zinc-800/30 transition-colors">
                  <td className="p-4 pl-6 font-semibold text-indigo-400">google/gemini-2.5-flash</td>
                  <td className="p-4 text-zinc-300">Google AI</td>
                  <td className="p-4 text-emerald-400">1,000,000</td>
                  <td className="p-4 text-zinc-200">98.5%</td>
                  <td className="p-4 pr-6 text-zinc-400 font-sans">Fast multi-file generation & iteration</td>
                </tr>
                <tr className="hover:bg-zinc-800/30 transition-colors">
                  <td className="p-4 pl-6 font-semibold text-cyan-400">anthropic/claude-3.5-sonnet</td>
                  <td className="p-4 text-zinc-300">Anthropic</td>
                  <td className="p-4 text-emerald-400">200,000</td>
                  <td className="p-4 text-zinc-200">99.1%</td>
                  <td className="p-4 pr-6 text-zinc-400 font-sans">Complex architecture & refactoring</td>
                </tr>
                <tr className="hover:bg-zinc-800/30 transition-colors">
                  <td className="p-4 pl-6 font-semibold text-zinc-200">deepseek/deepseek-r1</td>
                  <td className="p-4 text-zinc-300">DeepSeek AI</td>
                  <td className="p-4 text-emerald-400">128,000</td>
                  <td className="p-4 text-zinc-200">97.8%</td>
                  <td className="p-4 pr-6 text-zinc-400 font-sans">Algorithmic logic & step reasoning</td>
                </tr>
                <tr className="hover:bg-zinc-800/30 transition-colors">
                  <td className="p-4 pl-6 font-semibold text-zinc-200">meta-llama/llama-3.3-70b</td>
                  <td className="p-4 text-zinc-300">Meta AI</td>
                  <td className="p-4 text-emerald-400">128,000</td>
                  <td className="p-4 text-zinc-200">94.2%</td>
                  <td className="p-4 pr-6 text-zinc-400 font-sans">Open-weight balanced execution</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* FAQ ACCORDION */}
        <section id="faq" className="space-y-8 max-w-3xl mx-auto">
          <div className="text-center space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-semibold">
              Questions
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {faqData.map((item, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/70 overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 text-sm font-semibold text-white hover:text-indigo-300 transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180 text-indigo-400" : "text-zinc-500"}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-xs sm:text-sm text-zinc-400 leading-relaxed border-t border-zinc-800/70 pt-4">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* WORKSPACE ENTRY GATEWAY */}
        <section id="auth-section" className="space-y-8">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-indigo-400 font-semibold">
              Workspace Access
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              Start Building in Seconds
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Enter directly as Guest, authenticate via OAuth or email, and optionally supply your custom OpenRouter key.
            </p>
          </div>

          <VibeCoderVideoCanvas className="max-w-3xl mx-auto">
            {/* OPTION A: API KEY & MODEL */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2 text-zinc-200">
                  <Key className="w-4 h-4 text-emerald-400" />
                  <span>Custom Model Key (Optional)</span>
                </h3>
                <a
                  href="https://openrouter.ai/keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 hover:underline"
                >
                  <span>Get OpenRouter Key</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-8 relative">
                  <input
                    type={showKey ? "text" : "password"}
                    aria-label="OpenRouter API Key"
                    value={localKey}
                    onChange={(e) => setLocalKey(e.target.value)}
                    placeholder="Paste OpenRouter Key (or skip to enter directly)"
                    className={`w-full rounded-xl px-4 py-3 pr-10 text-xs font-mono bg-zinc-950 border ${
                      localKey && !isValidOpenRouterKey(localKey)
                        ? "border-rose-500"
                        : "border-zinc-800 focus:border-indigo-500"
                    } text-white placeholder-zinc-500 focus:outline-none`}
                  />
                  <button
                    type="button"
                    aria-label={showKey ? "Hide API Key" : "Show API Key"}
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-3 top-3 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  {localKey && !isValidOpenRouterKey(localKey) && (
                    <p className="text-[11px] text-rose-400 font-medium mt-1.5 flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      OpenRouter keys begin with "sk-or-".
                    </p>
                  )}
                </div>

                <div className="sm:col-span-4">
                  <button
                    type="button"
                    onClick={handleSaveKey}
                    className="w-full h-full min-h-[42px] bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    {keySaved ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>Key Saved</span>
                      </>
                    ) : (
                      <span>Save Custom Key</span>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-medium text-zinc-400 flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Preferred AI Model</span>
                </label>
                <select
                  aria-label="Preferred AI Model"
                  value={selectedModel}
                  onChange={(e) => onSelectModel(e.target.value)}
                  className="w-full rounded-xl px-4 py-3 text-xs font-mono bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-indigo-500"
                >
                  {Array.from(new Map((availableModels || []).map((m) => [m.id, m])).values()).map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.id})</option>
                  ))}
                </select>
              </div>
            </div>

            {/* OPTION B: WORKSPACE & ENTRY */}
            <div className="space-y-4 border-t border-zinc-800 pt-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2 text-zinc-200">
                <Layout className="w-4 h-4 text-indigo-400" />
                <span>Entry Mode</span>
              </h3>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-400">Workspace Name</label>
                <input
                  type="text"
                  aria-label="Workspace Name"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="e.g. Enterprise Dev Studio"
                  className="w-full rounded-xl px-4 py-3 text-xs bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              {authError && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {authError}
                </div>
              )}

              <div className="space-y-4 pt-1">
                <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800 max-w-md mx-auto">
                  <button
                    type="button"
                    onClick={() => setAuthMode("guest")}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                      authMode === "guest" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Guest</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode("oauth")}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                      authMode === "oauth" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>OAuth SSO</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode("email")}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                      authMode === "email" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Email Auth</span>
                  </button>
                </div>

                {authMode === "guest" ? (
                  <div className="p-5 rounded-xl bg-zinc-950 border border-zinc-800 space-y-4 text-left">
                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-white">Direct Guest Entry</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        Launch straight into the code editor, live sandbox preview, multi-agent workflow, and REST & SQL studios with local storage persistence.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleGuestEntry}
                      className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Enter Workspace Directly as Guest</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : authMode === "oauth" ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={handleGoogleAuth}
                        disabled={isAuthLoading}
                        className="bg-white hover:bg-zinc-100 text-zinc-950 font-semibold text-xs p-3.5 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2.5"
                      >
                        <Globe className="w-4 h-4 text-blue-600" />
                        <span>Sign In with Google</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleGithubAuth}
                        disabled={isAuthLoading}
                        className="bg-zinc-950 hover:bg-zinc-800 text-white font-semibold text-xs p-3.5 rounded-xl border border-zinc-800 transition-colors cursor-pointer flex items-center justify-center gap-2.5"
                      >
                        <Github className="w-4 h-4" />
                        <span>Sign In with GitHub</span>
                      </button>
                    </div>

                    <div className="text-center">
                      <button
                        type="button"
                        onClick={handleGuestEntry}
                        className="text-xs text-zinc-400 hover:text-zinc-200 font-medium transition-colors cursor-pointer"
                      >
                        Prefer to skip sign-in? Enter as Guest &rarr;
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <form onSubmit={handleEmailAuth} className="space-y-3 bg-zinc-950 p-5 rounded-xl border border-zinc-800">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span className="font-semibold text-white">{isSignUp ? "Create Account" : "Sign In"}</span>
                        <button
                          type="button"
                          onClick={() => setIsSignUp(!isSignUp)}
                          className="text-indigo-400 hover:underline font-medium cursor-pointer"
                        >
                          {isSignUp ? "Already registered? Sign In" : "Need an account? Register"}
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        <input
                          type="email"
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                          placeholder="Email address (e.g. dev@domain.com)"
                          className="w-full rounded-lg p-3 text-xs bg-zinc-900 border border-zinc-800 text-white focus:outline-none focus:border-indigo-500"
                          required
                        />
                        <input
                          type="password"
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="Password (min 6 characters)"
                          className="w-full rounded-lg p-3 text-xs bg-zinc-900 border border-zinc-800 text-white focus:outline-none focus:border-indigo-500"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isAuthLoading}
                        className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                      >
                        {isAuthLoading && <RefreshCw className="w-4 h-4 animate-spin" />}
                        <span>{isSignUp ? "Register & Enter Studio" : "Authenticate & Enter Studio"}</span>
                      </button>
                    </form>

                    <div className="text-center">
                      <button
                        type="button"
                        onClick={handleGuestEntry}
                        className="text-xs text-zinc-400 hover:text-zinc-200 font-medium transition-colors cursor-pointer"
                      >
                        No account yet? Enter directly as Guest &rarr;
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </VibeCoderVideoCanvas>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-zinc-800/80 py-8 text-xs text-zinc-400 z-10 bg-[#090a0d]">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-indigo-400" />
            <span className="font-semibold text-zinc-200">Studio Flow</span>
          </div>
          <p className="text-zinc-500">© 2026 Studio Flow. Engineered for clarity.</p>
          <div className="flex items-center gap-4 text-zinc-500">
            <span>Privacy</span>
            <span>Security</span>
            <span>Status</span>
          </div>
        </div>

        <NeonSignature />
      </footer>
    </div>
  );
};
