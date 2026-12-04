import React, { useState } from "react";
import { Cpu, ShieldCheck, Terminal, Code2, Activity, CheckCircle } from "lucide-react";

interface TabItem {
  id: string;
  label: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
  features: string[];
  codeSnippet: string;
  metrics: { label: string; value: string }[];
}

export const InteractiveArchitectureShowcase: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>("agent-mesh");
  const [copied, setCopied] = useState<boolean>(false);

  const tabs: TabItem[] = [
    {
      id: "agent-mesh",
      label: "Multi-Agent Orchestrator",
      badge: "Specialist Agents",
      icon: Cpu,
      description: "Sequential and parallel multi-agent workflow chains with code diffs, AST awareness, and context compression.",
      features: [
        "Real-time LeetCode GraphQL fetch with solution synthesis",
        "Expandable chain-of-thought reasoning plans",
        "Automatic context zipping across chained agent steps",
        "Cross-language output for TypeScript, Python, Java, and C++"
      ],
      codeSnippet: `// Neural Agent Mesh Task Dispatcher
const agentResult = await agentMesh.dispatch({
  task: "Solve LeetCode Hard #239 Sliding Window Maximum",
  targetLanguage: "cpp",
  optimizations: ["O(N) Time", "Deque Monotonic Queue"]
});
console.log(agentResult.generatedSolution);`,
      metrics: [
        { label: "Specialist Roles", value: "7 Agents" },
        { label: "Context Savings", value: "~80%" },
        { label: "Token Limit", value: "65K" }
      ]
    },
    {
      id: "math-plotter",
      label: "Math & Calculus Engine",
      badge: "2D/3D WebGL",
      icon: Activity,
      description: "High-precision mathjs evaluator and Plotly renderer supporting derivatives, definite integrals, and 3D surfaces.",
      features: [
        "Expression parser supporting single and multi-variable equations",
        "Symbolic derivative and numerical integral computation",
        "Interactive 3D surface camera orbit controls",
        "Direct SVG, PNG, and CSV data export"
      ],
      codeSnippet: `// Math Plotter Engine Initialization
import { MathPlotterModal } from '@/components/MathPlotterModal';

const plot = {
  expression: "sin(x) * cos(y)",
  domain: [-10, 10],
  dimension: "3D",
  showDerivatives: true
};`,
      metrics: [
        { label: "Render Engine", value: "WebGL" },
        { label: "Precision", value: "Float64" },
        { label: "Mesh Samples", value: "10,000+" }
      ]
    },
    {
      id: "sandbox-runner",
      label: "Live Execution Sandbox",
      badge: "Express Node",
      icon: Terminal,
      description: "Integrated Node.js and Vite execution sandbox on Port 3000 with virtual filesystem sync and proxy endpoints.",
      features: [
        "Direct Express API backend proxy on Port 3000",
        "Live srcdoc preview bundler with console inspection",
        "ZIP archive packaging and shareable download links",
        "Safe isolated execution with timeout and size caps"
      ],
      codeSnippet: `// Cloud Sandbox Code Execution Endpoint
app.post("/api/sandbox/run", async (req, res) => {
  const { activeFilePath, customCommand } = req.body;
  const result = await execInSandbox(activeFilePath, customCommand);
  return res.json({ stdout: result.stdout, status: "exit 0" });
});`,
      metrics: [
        { label: "Port", value: "3000" },
        { label: "Bundler", value: "Vite SPA" },
        { label: "Runtime", value: "Isolated" }
      ]
    },
    {
      id: "auth-hub",
      label: "Auth & File Share Hub",
      badge: "Security",
      icon: ShieldCheck,
      description: "Backend user accounts with hashed sessions, OAuth sign-in flows, and instant QR-encoded artifact sharing.",
      features: [
        "Email registration and login with PBKDF2 / SHA hashing",
        "Google & GitHub OAuth sign-in support",
        "Direct server file upload with downloadable endpoints",
        "Instant QR code rendering for cross-device transfer"
      ],
      codeSnippet: `// Direct File Upload & Share Link Generator
const fileId = crypto.randomUUID().slice(0, 8);
fs.writeFileSync(filePath, Buffer.from(base64Content, 'base64'));
const downloadUrl = \`https://\${host}/api/share/download/\${fileId}\`;
const qrCode = await QRCode.toDataURL(downloadUrl);`,
      metrics: [
        { label: "Auth Token", value: "Signed" },
        { label: "Persistence", value: "Local Disk" },
        { label: "Share Mode", value: "QR + URL" }
      ]
    }
  ];

  const currentTab = tabs.find(t => t.id === activeTab) || tabs[0];

  const handleCopyCode = () => {
    navigator.clipboard.writeText(currentTab.codeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full bg-zinc-900/60 rounded-2xl border border-zinc-800/90 p-5 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div className="space-y-1">
          <span className="text-xs font-mono font-semibold text-indigo-400 uppercase tracking-wider">
            02. Architecture Explorer
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Engineered for High-Throughput Execution
          </h2>
          <p className="text-zinc-400 text-sm max-w-xl">
            Inspect the core subsystems powering the Studio Flow IDE, agent pipeline, and runtime sandbox.
          </p>
        </div>

        <span className="text-xs font-mono text-emerald-400 shrink-0">
          All Core Subsystems Online
        </span>
      </div>

      {/* Tab Navigation Controls */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeTab;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                isActive
                  ? "bg-indigo-600/15 border-indigo-500/70 text-white"
                  : "bg-zinc-950/60 hover:bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className={`p-2 rounded-lg ${isActive ? "bg-indigo-600 text-white" : "bg-zinc-900 text-zinc-400 border border-zinc-800"}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className={`text-[11px] font-mono ${isActive ? "text-indigo-300" : "text-zinc-500"}`}>
                  {tab.badge}
                </span>
              </div>
              <div className="font-semibold text-xs sm:text-sm text-white leading-snug">{tab.label}</div>
            </button>
          );
        })}
      </div>

      {/* Main Feature Showcase Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Column: Explanations & Features */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <span className="text-xs font-mono font-semibold text-indigo-400 uppercase tracking-wider block">
              {currentTab.badge}
            </span>
            <h3 className="text-lg font-bold text-white leading-snug">{currentTab.description}</h3>

            <div className="space-y-2 pt-1">
              {currentTab.features.map((feat, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs text-zinc-300 py-1">
                  <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-zinc-800/80">
            {currentTab.metrics.map((m, idx) => (
              <div key={idx} className="bg-zinc-950/70 p-3 rounded-xl border border-zinc-800 text-center">
                <div className="text-base sm:text-lg font-bold text-indigo-400 font-mono tabular-figures">{m.value}</div>
                <div className="text-[11px] text-zinc-400 font-medium mt-0.5">{m.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Code Preview */}
        <div className="lg:col-span-6 bg-zinc-950 rounded-xl border border-zinc-800 overflow-hidden flex flex-col justify-between">
          <div className="bg-zinc-900/80 px-4 py-2.5 border-b border-zinc-800 flex items-center justify-between">
            <span className="text-xs font-mono text-zinc-400">architecture-engine.ts</span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="text-xs font-mono text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5 text-indigo-400" />
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>

          <div className="p-4 font-mono text-xs text-indigo-300 overflow-x-auto flex-1 leading-relaxed">
            <pre>
              <code>{currentTab.codeSnippet}</code>
            </pre>
          </div>

          <div className="px-4 py-2.5 bg-zinc-900/60 border-t border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400 font-mono">
            <span>Node.js ES Modules</span>
            <span className="text-emerald-400 font-semibold">Ready</span>
          </div>
        </div>
      </div>
    </div>
  );
};
