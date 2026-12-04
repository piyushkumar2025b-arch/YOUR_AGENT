import React from "react";
import { CheckCircle2, Code, Calculator, Share2, Shield } from "lucide-react";

export const LandingPageTestimonials: React.FC = () => {
  const highlightFeatures = [
    {
      title: "Math Plotter & Analysis",
      desc: "Plot implicit equations, calculus derivatives, and 3D surface meshes with SVG & CSV export.",
      icon: Calculator,
      tag: "Plotly WebGL"
    },
    {
      title: "Competitive Coding Agent",
      desc: "Fetch real LeetCode stats via GraphQL & Codeforces APIs to generate problem strategies.",
      icon: Code,
      tag: "Live GraphQL"
    },
    {
      title: "Real Email & Workspace Auth",
      desc: "Backend authentication endpoints with SHA-hashed session tokens and local persistence.",
      icon: Shield,
      tag: "Session Auth"
    },
    {
      title: "File Share & QR Hub",
      desc: "Upload artifacts directly to server storage with downloadable URLs and QR codes.",
      icon: Share2,
      tag: "QR & ZIP"
    }
  ];

  return (
    <section className="w-full space-y-6">
      <div className="space-y-2 max-w-2xl">
        <span className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-400">
          Verified Modules
        </span>
        <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
          Built on Real Endpoints &amp; Live Utilities
        </h2>
        <p className="text-zinc-400 text-sm leading-relaxed">
          Every module inside Studio Flow connects to working server routes, real math evaluation engines, and live external APIs.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {highlightFeatures.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <div
              key={idx}
              className="bg-zinc-900/60 hover:bg-zinc-900 rounded-2xl border border-zinc-800/90 hover:border-zinc-700 p-5 transition-colors flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-zinc-800 border border-zinc-700/70 flex items-center justify-center text-indigo-400">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-mono text-zinc-400">{feat.tag}</span>
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm mb-1">{feat.title}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{feat.desc}</p>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-800/70 flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Operational endpoint</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
