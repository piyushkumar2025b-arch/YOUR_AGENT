import React, { useState } from "react";
import { Calculator, Code, ShieldCheck, Share2, ArrowRight } from "lucide-react";

interface CapabilityItem {
  id: string;
  category: "agents" | "math" | "auth" | "tools";
  title: string;
  subtitle: string;
  description: string;
  status: string;
  icon: React.ComponentType<{ className?: string }>;
  tags: string[];
}

export const SystemCapabilitiesMatrix: React.FC<{
  onLaunchWorkspace?: () => void;
  onOpenMathPlotter?: () => void;
}> = ({ onLaunchWorkspace, onOpenMathPlotter }) => {
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const capabilities: CapabilityItem[] = [
    {
      id: "cp-agent",
      category: "agents",
      title: "Competitive Coding Agent",
      subtitle: "LeetCode GraphQL & Codeforces API",
      description: "Queries live LeetCode GraphQL and Codeforces APIs for contest rankings, submission stats, and optimal algorithm strategies.",
      status: "Live Endpoint",
      icon: Code,
      tags: ["LeetCode GraphQL", "Codeforces", "C++ / Python / TS"]
    },
    {
      id: "math-plotter",
      category: "math",
      title: "Math Plotter & Calculus Engine",
      subtitle: "2D / 3D Plotly WebGL Renderer",
      description: "Evaluates implicit functions, dy/dx derivative tangents, definite integrals, and interactive 3D surface meshes with SVG & CSV export.",
      status: "WebGL Ready",
      icon: Calculator,
      tags: ["3D Mesh", "Derivatives", "Integrals", "SVG Export"]
    },
    {
      id: "auth-engine",
      category: "auth",
      title: "Email & OAuth Session Auth",
      subtitle: "Disk-Backed Credential Persistence",
      description: "Backend endpoints for email registration, sign-in, signed session validation, and Google / GitHub OAuth sign-in.",
      status: "Operational",
      icon: ShieldCheck,
      tags: ["SHA-256 Hashing", "Session Store", "OAuth SSO"]
    },
    {
      id: "share-qr",
      category: "tools",
      title: "File Share & QR Hub",
      subtitle: "Direct Server Upload & Downloads",
      description: "Multipart file upload handling with generated download URLs and instant QR codes for fast mobile handoff.",
      status: "Live Endpoint",
      icon: Share2,
      tags: ["File Server", "QR Encoding", "ZIP Export"]
    }
  ];

  const filtered = activeCategory === "all"
    ? capabilities
    : capabilities.filter(c => c.category === activeCategory);

  return (
    <div className="w-full p-5 sm:p-8 rounded-2xl bg-zinc-900/60 border border-zinc-800/90 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
        <div className="space-y-1">
          <span className="text-xs font-mono font-semibold text-indigo-400 uppercase tracking-wider">
            Architecture Matrix
          </span>
          <h3 className="text-xl font-bold text-white tracking-tight">
            System Modules &amp; Real API Endpoints
          </h3>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-xl border border-zinc-800 overflow-x-auto no-scrollbar text-xs">
          {["all", "agents", "math", "auth", "tools"].map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-lg font-semibold capitalize transition-colors cursor-pointer shrink-0 ${
                activeCategory === cat
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => {
          const IconComp = item.icon;
          return (
            <div
              key={item.id}
              className="p-5 rounded-xl bg-zinc-950/60 border border-zinc-800/90 hover:border-zinc-700 transition-colors space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-zinc-900 text-indigo-400 border border-zinc-800 shrink-0">
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-white truncate">{item.title}</h4>
                      <p className="text-[11px] text-zinc-400 font-mono truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono font-medium text-emerald-400 shrink-0">
                    {item.status}
                  </span>
                </div>

                <p className="text-xs text-zinc-300 leading-relaxed">{item.description}</p>
              </div>

              <div className="pt-3 border-t border-zinc-800/70 flex items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-zinc-400">
                  {item.tags.join(" · ")}
                </div>

                {item.id === "math-plotter" && onOpenMathPlotter ? (
                  <button
                    type="button"
                    onClick={onOpenMathPlotter}
                    className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-cyan-300 border border-zinc-700 text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <span>Plotter</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : onLaunchWorkspace ? (
                  <button
                    type="button"
                    onClick={onLaunchWorkspace}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                    title="Launch Module in Studio"
                    aria-label={`Launch ${item.title}`}
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
