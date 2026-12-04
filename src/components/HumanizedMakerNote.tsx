import React from "react";
import { Terminal, Sparkles, ShieldCheck } from "lucide-react";

export const HumanizedMakerNote: React.FC = () => {
  return (
    <section className="max-w-5xl mx-auto rounded-2xl p-6 sm:p-8 md:p-10 bg-zinc-900/60 border border-zinc-800/90 space-y-6">
      <div className="space-y-1.5">
        <span className="text-xs font-mono font-semibold text-indigo-400 tracking-wider uppercase">
          01. Engineering Philosophy
        </span>
        <h3 className="text-xl md:text-2xl font-bold text-white tracking-tight">
          Why We Built Studio Flow
        </h3>
      </div>

      <div className="space-y-4 text-sm text-zinc-300 leading-relaxed">
        <p>
          Developer workspaces have grown unnecessarily loud. Too many AI coding tools behave like slot machines: you ask a simple question, wait twenty seconds, and watch thousands of tokens burn while your entire repository is re-sent verbatim on every turn.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Zero Wasted Tokens</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Prompts are condensed automatically and repeated diagnostics resolve straight from the in-memory cache.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400">
              <Terminal className="w-4 h-4 shrink-0" />
              <span>Working Sandbox</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Code runs inside a real Express + Vite sandbox on Port 3000 with instant live preview and console inspection.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/80 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Cloud Ready</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Export matrices to Google Sheets, architecture specs to Docs, or sync live schema migrations to Supabase.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-800/80 pt-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-200 font-bold text-xs">
            PK
          </div>
          <div>
            <div className="text-xs font-semibold text-white">Crafted by Piyush Kumar</div>
            <div className="text-[11px] text-zinc-400">Open Source Software Engineer</div>
          </div>
        </div>

        <span className="text-xs text-zinc-500">Focused on clarity, speed, and zero noise</span>
      </div>
    </section>
  );
};
