import React, { useState, useEffect, useRef } from "react";
import {
  Key,
  ShieldCheck,
  Github,
  Globe,
  ExternalLink,
  Check,
  Eye,
  EyeOff,
  ArrowRight,
  RefreshCw,
  Play,
  ChevronDown,
  ShieldAlert
} from "lucide-react";
import { TopScrollProgressBar } from "./TopScrollProgressBar";
import { HumanizedTokenEfficiencyMeter } from "./HumanizedTokenEfficiencyMeter";
import { HeroInteractiveTerminal } from "./HeroInteractiveTerminal";
import { isValidOpenRouterKey } from "../utils/keyObfuscation";
import { setAuthToken } from "../utils/apiAuth";

import {
  HeroStudioPreview,
  WorkflowDiffVisual,
  RepoSyncVisual
} from "./LandingShowcaseVisuals";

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
  const [workspaceName, setWorkspaceName] = useState<string>("Studio Flow Workspace");
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Hero Visual Switcher (Single focused hero frame)
  const [heroView, setHeroView] = useState<"preview" | "console">("preview");

  // Live Build Planner State
  const [simTask, setSimTask] = useState<string>("Build E-Commerce SaaS with Supabase & Stripe");
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simStep, setSimStep] = useState<number>(0);
  const [simLogs, setSimLogs] = useState<string[]>([]);

  // FAQ Accordion State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Auth Mode State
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
        onEnterWorkspace(workspaceName.trim() || "Studio Flow Workspace", "email");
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
        onEnterWorkspace(workspaceName.trim() || "Studio Flow Workspace", event.data.provider || "github");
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
      onEnterWorkspace(workspaceName.trim() || "Studio Flow Workspace", "google");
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
    setSimLogs([`Planning workflow for: ${trimmedTask}`]);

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
        await new Promise((resolve) => setTimeout(resolve, 120));
        setSimStep(s.step);
        setSimLogs((prev) => [...prev, `[${s.agent}] ${s.detail}`]);
      }

      setSimStep(5);
      setSimLogs((prev) => [
        ...prev,
        `Ready in ${data.durationMs ?? 0}ms | Stack: ${detectedStack.join(", ")} | Files: ${plannedFiles.join(", ")}`
      ]);
    } catch (err: any) {
      setSimLogs((prev) => [...prev, `Error: ${err?.message || "Failed to execute plan"}`]);
    } finally {
      setIsSimulating(false);
    }
  };

  const faqData = [
    {
      q: "How does context caching prevent wasted tokens?",
      a: "Repeated queries return from an in-memory 10-minute cache immediately, file context is condensed across turns rather than re-sent verbatim, and prompts collapse redundant whitespace before dispatch."
    },
    {
      q: "Do I need an account or credit card to start?",
      a: "No. Click Launch Studio or Open Workspace to enter immediately as a guest with full access to the editor, live preview, API tester, and developer utilities."
    },
    {
      q: "Where are my API keys stored?",
      a: "Custom OpenRouter keys stay strictly in your browser storage and are never persisted to an external database."
    },
    {
      q: "Can I connect GitHub, Postgres, or Google Workspace?",
      a: "Yes. Inside the studio you can commit directly to GitHub repositories, inspect Supabase tables, export project inventories to Google Sheets and Docs, and download ZIP archives."
    }
  ];

  const plannerSteps = ["Task Init", "Blueprint", "Code Generation", "Build Check", "Ready"];

  return (
    <div className="min-h-screen flex flex-col bg-[#090a0d] text-zinc-100 font-sans">
      <TopScrollProgressBar />

      {/* CLEAN 3-ZONE TOP HEADER */}
      <header className="sticky top-0 z-50 w-full border-b border-zinc-800/80 bg-[#090a0d]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center gap-2.5 shrink-0"
          >
            <span className="w-7 h-7 rounded-md bg-indigo-600 text-white text-xs font-bold flex items-center justify-center tracking-tight">
              SF
            </span>
            <span className="text-sm font-semibold tracking-tight text-white whitespace-nowrap">
              Studio Flow
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-zinc-400 whitespace-nowrap">
            <a
              href="#features"
              onClick={(e) => { e.preventDefault(); scrollToSection("features"); }}
              className="hover:text-white transition-colors"
            >
              Capabilities
            </a>
            <a
              href="#token-efficiency"
              onClick={(e) => { e.preventDefault(); scrollToSection("token-efficiency"); }}
              className="hover:text-white transition-colors"
            >
              Efficiency
            </a>
            <a
              href="#faq"
              onClick={(e) => { e.preventDefault(); scrollToSection("faq"); }}
              className="hover:text-white transition-colors"
            >
              FAQ
            </a>
            <a
              href="#auth-section"
              onClick={(e) => { e.preventDefault(); scrollToSection("auth-section"); }}
              className="hover:text-white transition-colors"
            >
              Sign In
            </a>
          </nav>

          <button
            type="button"
            onClick={handleGuestEntry}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Launch Studio</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </header>

      {/* MAIN EDITORIAL FLOW */}
      <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-20 space-y-24 sm:space-y-28">
        {/* 1. HERO & SINGLE WORKSPACE SHOWCASE */}
        <section className="space-y-10">
          <div className="max-w-3xl mx-auto text-center space-y-5">
            <h1
              className="font-bold tracking-tight text-white leading-[1.08]"
              style={{ fontSize: "clamp(2.25rem, 4.8vw, 3.75rem)" }}
            >
              Build and run full-stack apps in one calm studio.
            </h1>

            <p className="text-base sm:text-lg leading-relaxed text-zinc-400 max-w-2xl mx-auto">
              Edit multi-file TypeScript projects, preview live builds in a sandboxed browser viewport, query databases, and ship straight to GitHub without leaving your tab.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={handleGuestEntry}
                className="px-6 py-3 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Open Workspace</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              <a
                href="#auth-section"
                onClick={(e) => { e.preventDefault(); scrollToSection("auth-section"); }}
                className="px-5 py-3 min-h-[44px] rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-900 border border-zinc-800 font-medium text-sm transition-colors inline-flex items-center justify-center"
              >
                Sign in or add key
              </a>
            </div>
          </div>

          {/* Single Hero Visual Container with clean tab toggle */}
          <div className="max-w-5xl mx-auto space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="inline-flex items-center gap-4 border-b border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setHeroView("preview")}
                  className={`pb-2 font-medium transition-colors cursor-pointer border-b-2 -mb-px ${
                    heroView === "preview"
                      ? "border-indigo-500 text-white"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Studio preview
                </button>
                <button
                  type="button"
                  onClick={() => setHeroView("console")}
                  className={`pb-2 font-medium transition-colors cursor-pointer border-b-2 -mb-px ${
                    heroView === "console"
                      ? "border-indigo-500 text-white"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Live server console
                </button>
              </div>

              <div className="flex items-center gap-4 text-zinc-400">
                {onOpenMathPlotter && (
                  <button
                    type="button"
                    onClick={onOpenMathPlotter}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    2D/3D Math Plotter
                  </button>
                )}
                {onOpenSecurityShield && (
                  <button
                    type="button"
                    onClick={onOpenSecurityShield}
                    className="hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Security Lab</span>
                  </button>
                )}
              </div>
            </div>

            {heroView === "preview" ? (
              <HeroStudioPreview onLaunchWorkspace={handleGuestEntry} />
            ) : (
              <HeroInteractiveTerminal
                onLaunchWorkspace={handleGuestEntry}
                onOpenMathPlotter={onOpenMathPlotter}
              />
            )}
          </div>
        </section>

        {/* 2. CAPABILITIES & ARCHITECTURE (CLEAN HAIRLINE LAYOUT, NO BOX CLUTTER) */}
        <section id="features" className="space-y-16">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-[-0.015em]">
              Everything included in the workspace
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Designed like an everyday desktop editor—without extra panels, noisy indicators, or repetitive chrome.
            </p>
          </div>

          <div className="border-y border-zinc-800/80 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0">
            <div className="py-7 md:pr-8 md:border-r md:border-b border-zinc-800/80 space-y-2">
              <h3 className="text-base font-semibold text-white">Code editor &amp; live preview</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Multi-file syntax highlighting, split desktop/tablet/mobile viewport testing, console capture, and sandboxed script execution.
              </p>
            </div>

            <div className="py-7 md:pl-8 md:border-b border-zinc-800/80 space-y-2">
              <h3 className="text-base font-semibold text-white">Multi-file coding assistant</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Connect OpenRouter or Gemini keys stored only in browser storage, attach specific files, and review proposed edits before applying.
              </p>
            </div>

            <div className="py-7 md:pr-8 md:border-r border-zinc-800/80 space-y-2">
              <h3 className="text-base font-semibold text-white">GitHub, Postgres &amp; Workspace</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Push commits to GitHub, browse relational Supabase schemas, export to Google Docs or Sheets, and download standard ZIP archives.
              </p>
            </div>

            <div className="py-7 md:pl-8 space-y-2">
              <h3 className="text-base font-semibold text-white">Developer utilities built in</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Plot 2D and 3D math expressions, test REST API routes, run LeetCode solutions, inspect JSON schemas, and share builds via QR code.
              </p>
            </div>
          </div>

          {/* Two clean alternating visual workflows (no outer cards) */}
          <div className="space-y-16 pt-2">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-4">
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Coordinated multi-file workflows
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Plan architectural changes step by step, review generated files side by side with your codebase, and stop or edit any step mid-run.
                </p>
                <ul className="space-y-2 text-xs text-zinc-300 pt-1">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>File-scoped context attachments</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Expandable execution plans and diff inspection</span>
                  </li>
                </ul>
              </div>
              <div className="lg:col-span-7">
                <WorkflowDiffVisual />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 lg:order-2 space-y-4">
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-[-0.015em]">
                  Direct repository &amp; database tools
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Sync changes to GitHub, run SQL queries against connected tables, test live backend routes, and export self-contained packages anytime.
                </p>
                <ul className="space-y-2 text-xs text-zinc-300 pt-1">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Live API route tester with SSRF safeguards</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>One-click ZIP archive and Google Drive export</span>
                  </li>
                </ul>
              </div>
              <div className="lg:col-span-7 lg:order-1">
                <RepoSyncVisual />
              </div>
            </div>
          </div>

          {/* Interactive Build Planner (Flat, clean, zero fake cockpit text) */}
          <div id="simulator" className="pt-4 space-y-5 max-w-4xl">
            <div className="space-y-1.5">
              <h3 className="text-xl font-bold text-white tracking-tight">
                Interactive workflow planner
              </h3>
              <p className="text-sm text-zinc-400">
                Test how a feature request breaks down into stack choices and target files via <code className="font-mono text-xs text-zinc-300">/api/swarm/plan</code>.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="text"
                aria-label="Task prompt for swarm simulation"
                value={simTask}
                onChange={(e) => setSimTask(e.target.value)}
                placeholder="Describe a project or feature to plan..."
                className="flex-1 w-full rounded-xl px-4 py-2.5 text-xs font-mono bg-[#0d0f14] border border-zinc-800 text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={runSwarmSimulation}
                disabled={isSimulating}
                className="px-5 py-2.5 min-h-[40px] bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 text-white font-semibold text-xs rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                {isSimulating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{isSimulating ? "Planning..." : "Plan Build"}</span>
              </button>
            </div>

            {/* Clean inline progress breadcrumb (no 5 stacked boxes) */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono">
              {plannerSteps.map((label, idx) => {
                const isDone = simStep >= idx + 1;
                return (
                  <span
                    key={label}
                    className={isDone ? "text-indigo-400 font-medium" : "text-zinc-600"}
                  >
                    {idx + 1}. {label}
                  </span>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#0d0f14] p-4 border border-zinc-800/90 font-mono text-xs text-zinc-300 h-36 overflow-y-auto space-y-1.5">
              {simLogs.length === 0 ? (
                <div className="text-zinc-500">Run the planner to inspect step-by-step execution output.</div>
              ) : (
                simLogs.map((log, i) => (
                  <div key={i} className="leading-relaxed flex items-start gap-2">
                    <span className="text-indigo-400 shrink-0">&rsaquo;</span>
                    <span>{log}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* 3. TOKEN EFFICIENCY & MODEL SUPPORT */}
        <section id="token-efficiency" className="space-y-16">
          <HumanizedTokenEfficiencyMeter />

          <div className="space-y-4">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white tracking-tight">Supported model presets</h3>
              <p className="text-xs sm:text-sm text-zinc-400">
                Switch models at any time or connect your own OpenRouter key inside the workspace.
              </p>
            </div>

            <div className="overflow-x-auto border-y border-zinc-800/80">
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-zinc-800/80 text-xs text-zinc-400">
                    <th className="py-3 pr-4 font-medium">Model</th>
                    <th className="py-3 px-4 font-medium">Provider</th>
                    <th className="py-3 px-4 font-medium">Context window</th>
                    <th className="py-3 pl-4 font-medium">Best suited for</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 text-xs font-mono tabular-figures">
                  <tr>
                    <td className="py-3.5 pr-4 font-medium text-indigo-400">google/gemini-2.5-flash</td>
                    <td className="py-3.5 px-4 text-zinc-300 font-sans">Google</td>
                    <td className="py-3.5 px-4 text-zinc-300">1,000,000</td>
                    <td className="py-3.5 pl-4 text-zinc-400 font-sans">Fast multi-file generation and iteration</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 pr-4 font-medium text-zinc-100">anthropic/claude-3.5-sonnet</td>
                    <td className="py-3.5 px-4 text-zinc-300 font-sans">Anthropic</td>
                    <td className="py-3.5 px-4 text-zinc-300">200,000</td>
                    <td className="py-3.5 pl-4 text-zinc-400 font-sans">Architecture changes and refactoring</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 pr-4 font-medium text-zinc-100">deepseek/deepseek-r1</td>
                    <td className="py-3.5 px-4 text-zinc-300 font-sans">DeepSeek</td>
                    <td className="py-3.5 px-4 text-zinc-300">128,000</td>
                    <td className="py-3.5 pl-4 text-zinc-400 font-sans">Algorithmic logic and step reasoning</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 pr-4 font-medium text-zinc-100">meta-llama/llama-3.3-70b</td>
                    <td className="py-3.5 px-4 text-zinc-300 font-sans">Meta</td>
                    <td className="py-3.5 px-4 text-zinc-300">128,000</td>
                    <td className="py-3.5 pl-4 text-zinc-400 font-sans">Balanced open-weight workflows</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 4. FAQ */}
        <section id="faq" className="space-y-6 max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Frequently asked questions
          </h2>

          <div className="divide-y divide-zinc-800/80 border-y border-zinc-800/80">
            {faqData.map((item, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div key={index}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full py-4 text-left flex items-center justify-between gap-4 text-sm font-medium text-white hover:text-indigo-300 transition-colors cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180 text-indigo-400" : "text-zinc-500"}`} />
                  </button>
                  {isOpen && (
                    <div className="pb-4 text-sm text-zinc-400 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. WORKSPACE ACCESS / AUTH */}
        <section id="auth-section" className="max-w-xl mx-auto space-y-6">
          <div className="space-y-1.5 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-[-0.015em]">
              Enter your workspace
            </h2>
            <p className="text-sm text-zinc-400">
              Start as a guest immediately, or sign in to sync your session.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800/90 bg-[#0d0f14] p-6 sm:p-8 space-y-6">
            {/* Clean Underline Auth Mode Switcher */}
            <div className="flex items-center gap-6 border-b border-zinc-800">
              <button
                type="button"
                onClick={() => setAuthMode("guest")}
                className={`pb-3 text-xs font-medium transition-colors cursor-pointer border-b-2 -mb-px ${
                  authMode === "guest" ? "border-indigo-500 text-white" : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Guest Access
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("oauth")}
                className={`pb-3 text-xs font-medium transition-colors cursor-pointer border-b-2 -mb-px ${
                  authMode === "oauth" ? "border-indigo-500 text-white" : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Google / GitHub
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("email")}
                className={`pb-3 text-xs font-medium transition-colors cursor-pointer border-b-2 -mb-px ${
                  authMode === "email" ? "border-indigo-500 text-white" : "border-transparent text-zinc-400 hover:text-zinc-200"
                }`}
              >
                Email
              </button>
            </div>

            {authError && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {authError}
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="workspace-name-input" className="text-xs font-medium text-zinc-300">
                  Workspace name
                </label>
                <input
                  id="workspace-name-input"
                  type="text"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  placeholder="Studio Flow Workspace"
                  className="w-full rounded-xl px-3.5 py-2.5 text-xs bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              {authMode === "guest" && (
                <button
                  type="button"
                  onClick={handleGuestEntry}
                  className="w-full py-3 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continue as Guest</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {authMode === "oauth" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleGoogleAuth}
                    disabled={isAuthLoading}
                    className="bg-white hover:bg-zinc-100 text-zinc-950 font-semibold text-xs py-3 px-4 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Globe className="w-4 h-4 text-blue-600" />
                    <span>Sign in with Google</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleGithubAuth}
                    disabled={isAuthLoading}
                    className="bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs py-3 px-4 rounded-xl border border-zinc-800 transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Github className="w-4 h-4" />
                    <span>Sign in with GitHub</span>
                  </button>
                </div>
              )}

              {authMode === "email" && (
                <form onSubmit={handleEmailAuth} className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-medium text-white">{isSignUp ? "Create account" : "Sign in"}</span>
                    <button
                      type="button"
                      onClick={() => setIsSignUp(!isSignUp)}
                      className="text-indigo-400 hover:underline cursor-pointer"
                    >
                      {isSignUp ? "Already registered? Sign in" : "Create an account"}
                    </button>
                  </div>

                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-xl p-2.5 text-xs bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-indigo-500"
                    required
                  />
                  <input
                    type="password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Password (min 6 characters)"
                    className="w-full rounded-xl p-2.5 text-xs bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-indigo-500"
                    required
                  />

                  <button
                    type="submit"
                    disabled={isAuthLoading}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                  >
                    {isAuthLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>{isSignUp ? "Register & Enter Studio" : "Sign In & Enter Studio"}</span>
                  </button>
                </form>
              )}
            </div>

            {/* Optional Custom Key & Model Selector */}
            <div className="border-t border-zinc-800/80 pt-5 space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-300 flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Optional OpenRouter key</span>
                </span>
                <a
                  href="https://openrouter.ai/keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-400 hover:underline inline-flex items-center gap-1"
                >
                  <span>Get key</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <input
                    type={showKey ? "text" : "password"}
                    aria-label="OpenRouter API Key"
                    value={localKey}
                    onChange={(e) => setLocalKey(e.target.value)}
                    placeholder="sk-or-v1-... (optional)"
                    className={`w-full rounded-xl px-3.5 py-2 pr-9 text-xs font-mono bg-zinc-950 border ${
                      localKey && !isValidOpenRouterKey(localKey)
                        ? "border-rose-500"
                        : "border-zinc-800 focus:border-indigo-500"
                    } text-white placeholder-zinc-600 focus:outline-none`}
                  />
                  <button
                    type="button"
                    aria-label={showKey ? "Hide API Key" : "Show API Key"}
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-2.5 top-2 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSaveKey}
                  className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-medium text-xs rounded-xl transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  {keySaved ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <span>Save key</span>
                  )}
                </button>
              </div>

              {localKey && !isValidOpenRouterKey(localKey) && (
                <p className="text-[11px] text-rose-400 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>OpenRouter keys start with "sk-or-".</span>
                </p>
              )}

              <div className="space-y-1">
                <label htmlFor="preferred-model-select" className="text-xs font-medium text-zinc-400">
                  Default model
                </label>
                <select
                  id="preferred-model-select"
                  aria-label="Preferred AI Model"
                  value={selectedModel}
                  onChange={(e) => onSelectModel(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2 text-xs font-mono bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-indigo-500"
                >
                  {Array.from(new Map((availableModels || []).map((m) => [m.id, m])).values()).map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-zinc-800/80 py-8 text-xs text-zinc-400 bg-[#090a0d]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-5 rounded bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
              SF
            </span>
            <span className="font-medium text-zinc-200">Studio Flow</span>
            <span className="text-zinc-600">&copy; 2026</span>
          </div>

          <div className="flex items-center gap-6 text-zinc-400">
            <a href="#features" onClick={(e) => { e.preventDefault(); scrollToSection("features"); }} className="hover:text-white transition-colors">
              Capabilities
            </a>
            <a href="#token-efficiency" onClick={(e) => { e.preventDefault(); scrollToSection("token-efficiency"); }} className="hover:text-white transition-colors">
              Efficiency
            </a>
            {onOpenSecurityShield && (
              <button type="button" onClick={onOpenSecurityShield} className="hover:text-white transition-colors cursor-pointer">
                Security
              </button>
            )}
            <a href="#auth-section" onClick={(e) => { e.preventDefault(); scrollToSection("auth-section"); }} className="hover:text-white transition-colors">
              Sign In
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
