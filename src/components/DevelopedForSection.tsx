import React from "react";
import { Building2, Cpu, Rocket, Users, CheckCircle2 } from "lucide-react";

export const DevelopedForSection: React.FC = () => {
  const audiences = [
    {
      title: "Enterprise Software Architects",
      role: "Mission-Critical Systems",
      icon: Building2,
      desc: "Architects requiring zero-server key retention, sandboxed client execution, and structured TypeScript type analysis.",
      bullets: [
        "Zero API key retention on external servers",
        "Isolated local workspace session persistence",
        "Automated TypeScript compiler validation"
      ]
    },
    {
      title: "Autonomous AI Researchers",
      role: "Multi-Agent Orchestration",
      icon: Cpu,
      desc: "Engineers prototyping multi-role LLM pipelines, chain-of-thought reasoning trees, and live model switching.",
      bullets: [
        "OpenRouter catalog with instant model switching",
        "Expandable agent thinking step trees",
        "Custom system instructions and file attachments"
      ]
    },
    {
      title: "Full-Stack Builders",
      role: "Rapid Product Shipping",
      icon: Rocket,
      desc: "Developers moving from architectural outline to working React, Node.js, and Supabase Postgres apps cleanly.",
      bullets: [
        "Live interactive preview on Port 3000",
        "Supabase Postgres SQL schema inspection",
        "Direct export to GitHub repositories or ZIP"
      ]
    },
    {
      title: "Engineering Managers",
      role: "Unified Cloud Workflows",
      icon: Users,
      desc: "Team leads integrating Google Workspace exports, shared documentation, and portable developer tools.",
      bullets: [
        "Google Workspace OAuth integration",
        "Export to ZIP, PDF, Docs, and Sheets",
        "Built-in REST client, SQL lab, and QR file sharing"
      ]
    }
  ];

  return (
    <section id="developed-for" className="space-y-8 pt-6">
      <div className="space-y-2 max-w-2xl">
        <span className="text-xs font-mono font-semibold text-indigo-400 uppercase tracking-wider">
          03. Designed For Builders
        </span>
        <h2 className="text-2xl md:text-4xl font-bold text-white tracking-tight">
          Who Studio Flow Is Built For
        </h2>
        <p className="text-sm text-zinc-400 leading-relaxed">
          Structured workflows tailored for software engineers, founders, and researchers shipping production code.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {audiences.map((aud, index) => {
          const Icon = aud.icon;
          return (
            <div
              key={index}
              className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800/90 hover:border-zinc-700 transition-colors space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-indigo-400">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-mono text-zinc-400">
                  {aud.role}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-white">
                  {aud.title}
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {aud.desc}
                </p>
              </div>

              <div className="border-t border-zinc-800/70 pt-3.5 space-y-2">
                {aud.bullets.map((bullet, bIdx) => (
                  <div key={bIdx} className="flex items-center gap-2 text-xs text-zinc-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{bullet}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
