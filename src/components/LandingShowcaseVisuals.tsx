import React from "react";
import { Check, FileCode2, GitBranch, Terminal, Globe, Database } from "lucide-react";

export const HeroStudioPreview: React.FC<{ onLaunchWorkspace: () => void }> = ({
  onLaunchWorkspace
}) => {
  return (
    <div className="rounded-xl border border-zinc-800/90 bg-[#0d0f14] overflow-hidden text-left font-sans">
      {/* Subtle Studio Top Bar */}
      <div className="px-4 py-2.5 border-b border-zinc-800/80 bg-[#101218] flex items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-5 h-5 rounded bg-indigo-600 text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0">
            SF
          </span>
          <span className="font-medium text-zinc-200 truncate">Studio Flow</span>
          <span className="hidden sm:inline text-zinc-600">/</span>
          <span className="hidden sm:inline font-mono text-[11px] text-zinc-400 truncate">
            src/routes/orders.ts
          </span>
        </div>

        <button
          type="button"
          onClick={onLaunchWorkspace}
          className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer shrink-0"
        >
          Open in editor &rarr;
        </button>
      </div>

      {/* Clean 3-Column Studio Body */}
      <div className="flex flex-col md:flex-row min-h-[300px] sm:min-h-[330px]">
        {/* File Tree */}
        <div className="hidden md:block md:w-48 shrink-0 border-r border-zinc-800/80 p-3 space-y-1 font-mono text-[11px] bg-[#0b0d11]">
          <div className="text-[10px] font-sans font-medium text-zinc-500 px-2 pb-1">
            Files
          </div>
          <div className="px-2 py-1 rounded text-zinc-400 flex items-center gap-2">
            <FileCode2 className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span>package.json</span>
          </div>
          <div className="px-2 py-1 rounded text-zinc-400 flex items-center gap-2">
            <FileCode2 className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span>src/server.ts</span>
          </div>
          <div className="px-2 py-1 rounded bg-indigo-600/15 text-indigo-300 flex items-center gap-2">
            <FileCode2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span>src/routes/orders.ts</span>
          </div>
          <div className="px-2 py-1 rounded text-zinc-400 flex items-center gap-2">
            <Database className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span>src/db/schema.sql</span>
          </div>
          <div className="px-2 py-1 rounded text-zinc-400 flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span>src/App.tsx</span>
          </div>
        </div>

        {/* Code Pane */}
        <div className="flex-1 min-w-0 border-b md:border-b-0 md:border-r border-zinc-800/80 p-4 font-mono text-[11px] sm:text-xs leading-6 overflow-x-auto bg-[#0d0f14]">
          <div className="flex gap-4">
            <div className="text-zinc-600 select-none text-right">
              <div>1</div>
              <div>2</div>
              <div>3</div>
              <div>4</div>
              <div>5</div>
              <div>6</div>
              <div>7</div>
              <div>8</div>
              <div>9</div>
              <div>10</div>
            </div>
            <pre className="text-zinc-200 whitespace-pre">
              <code>
                <span className="text-indigo-400">import</span> {"{ Router }"}{" "}
                <span className="text-indigo-400">from</span>{" "}
                <span className="text-emerald-400">"express"</span>;{"\n"}
                <span className="text-indigo-400">import</span> {"{ db }"}{" "}
                <span className="text-indigo-400">from</span>{" "}
                <span className="text-emerald-400">"../db"</span>;{"\n\n"}
                <span className="text-indigo-400">export const</span> ordersRouter = Router();{"\n\n"}
                ordersRouter.<span className="text-sky-400">get</span>(
                <span className="text-emerald-400">"/api/orders"</span>,{" "}
                <span className="text-indigo-400">async</span> (req, res) =&gt; {"{"}{"\n"}
                {"  "}<span className="text-indigo-400">const</span> rows ={" "}
                <span className="text-indigo-400">await</span> db.query(
                <span className="text-emerald-400">"SELECT id, status FROM orders"</span>);{"\n"}
                {"  "}res.<span className="text-sky-400">json</span>({"{"} ok:{" "}
                <span className="text-amber-300">true</span>, orders: rows {"}"});{"\n"}
                {"}"});
              </code>
            </pre>
          </div>
        </div>

        {/* Live Route & Build Output Pane */}
        <div className="md:w-72 shrink-0 p-4 space-y-4 bg-[#0b0d11] text-xs">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-2">
            <span className="font-medium text-zinc-300 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-zinc-400" />
              Preview &amp; Check
            </span>
            <span className="font-mono text-[11px] text-emerald-400">200 OK</span>
          </div>

          <div className="font-mono text-[11px] space-y-2 text-zinc-300">
            <div className="text-zinc-500">GET /api/orders</div>
            <div className="p-3 rounded-lg bg-[#0d0f14] border border-zinc-800/80 space-y-1">
              <div className="text-zinc-400">{"{"}</div>
              <div className="pl-3">
                <span className="text-sky-400">"ok"</span>:{" "}
                <span className="text-emerald-400">true</span>,
              </div>
              <div className="pl-3">
                <span className="text-sky-400">"latencyMs"</span>:{" "}
                <span className="text-amber-300">14</span>,
              </div>
              <div className="pl-3">
                <span className="text-sky-400">"rows"</span>: 25
              </div>
              <div className="text-zinc-400">{"}"}</div>
            </div>
          </div>

          <div className="pt-1 space-y-1.5 text-[11px] text-zinc-400">
            <div className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>TypeScript check passed</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Ready to test or export</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const WorkflowDiffVisual: React.FC = () => {
  return (
    <div className="rounded-xl border border-zinc-800/90 bg-[#0d0f14] p-5 sm:p-6 font-mono text-xs space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3 text-[11px] text-zinc-400">
        <span>Proposed workspace diff</span>
        <span className="text-emerald-400">+2 files updated</span>
      </div>

      <div className="space-y-2.5 text-[11px] sm:text-xs">
        <div className="flex items-center justify-between text-zinc-200">
          <span>src/routes/checkout.ts</span>
          <span className="text-emerald-400">+28 -4</span>
        </div>
        <div className="rounded-lg bg-[#0b0d11] border border-zinc-800/80 p-3 space-y-1 text-[11px] leading-relaxed overflow-x-auto">
          <div className="text-zinc-500">@@ -14,3 +14,6 @@</div>
          <div className="text-rose-400">- const total = items.reduce((a, b) =&gt; a + b.price, 0);</div>
          <div className="text-emerald-400">+ const totalCents = calculateOrderTotal(items, coupon);</div>
          <div className="text-emerald-400">+ const session = await stripe.checkout.sessions.create({"{"} amount_total: totalCents {"}"});</div>
        </div>

        <div className="flex items-center justify-between text-zinc-200 pt-1">
          <span>src/db/schema.ts</span>
          <span className="text-emerald-400">+12 -0</span>
        </div>
      </div>
    </div>
  );
};

export const RepoSyncVisual: React.FC = () => {
  return (
    <div className="rounded-xl border border-zinc-800/90 bg-[#0d0f14] p-5 sm:p-6 text-xs space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3 text-[11px] text-zinc-400 font-mono">
        <span className="flex items-center gap-2 text-zinc-200">
          <GitBranch className="w-3.5 h-3.5 text-indigo-400" />
          main &rarr; origin/main
        </span>
        <span className="text-emerald-400">Clean working tree</span>
      </div>

      <div className="divide-y divide-zinc-800/70">
        <div className="py-2.5 flex items-center justify-between gap-4">
          <div>
            <div className="font-medium text-zinc-200">feat: add verified Stripe webhook handler</div>
            <div className="text-[11px] text-zinc-500 font-mono mt-0.5">commit a4f91c2 &bull; GitHub Sync</div>
          </div>
          <span className="text-[11px] font-mono text-emerald-400 shrink-0">Pushed</span>
        </div>

        <div className="py-2.5 flex items-center justify-between gap-4">
          <div>
            <div className="font-medium text-zinc-200">public.orders (id, user_id, total_cents, status)</div>
            <div className="text-[11px] text-zinc-500 font-mono mt-0.5">PostgreSQL &bull; Supabase Schema</div>
          </div>
          <span className="text-[11px] font-mono text-zinc-400 shrink-0">4 cols</span>
        </div>

        <div className="pt-2.5 flex items-center justify-between gap-4">
          <div>
            <div className="font-medium text-zinc-200">studio-flow-project.zip</div>
            <div className="text-[11px] text-zinc-500 font-mono mt-0.5">Local archive &bull; Google Drive</div>
          </div>
          <span className="text-[11px] font-mono text-indigo-400 shrink-0">Ready</span>
        </div>
      </div>
    </div>
  );
};
