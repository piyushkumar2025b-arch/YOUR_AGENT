import React from "react";
import { Activity, ShieldCheck, Cpu, Database } from "lucide-react";

export const LandingPageMetricsBanner: React.FC = () => {
  const metrics = [
    {
      icon: Activity,
      label: "Active Cloud Node",
      value: "Port 3000",
      subtext: "Direct Express proxy runtime",
      color: "text-emerald-400"
    },
    {
      icon: Cpu,
      label: "Specialist Workers",
      value: "7 Agents",
      subtext: "Architecture, DB, UI, QA, Security",
      color: "text-indigo-400"
    },
    {
      icon: Database,
      label: "Calculus Plotter",
      value: "WebGL 3D",
      subtext: "Implicit curves & surface meshes",
      color: "text-cyan-400"
    },
    {
      icon: ShieldCheck,
      label: "Session Auth",
      value: "SHA-256",
      subtext: "Disk-backed user credentials",
      color: "text-amber-400"
    }
  ];

  return (
    <div className="w-full rounded-2xl border border-zinc-800/90 bg-zinc-900/50 divide-y sm:divide-y-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 lg:divide-x divide-zinc-800/80">
      {metrics.map((m, idx) => {
        const Icon = m.icon;
        return (
          <div key={idx} className="p-5 flex items-start gap-3.5">
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${m.color}`} />
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="text-[11px] font-medium text-zinc-400">{m.label}</div>
              <div className="text-lg font-bold text-zinc-100 font-mono tabular-figures">{m.value}</div>
              <div className="text-[11px] text-zinc-500">{m.subtext}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
