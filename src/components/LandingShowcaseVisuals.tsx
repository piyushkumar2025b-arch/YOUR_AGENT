import React from "react";
import { Check, FileCode2, GitBranch, Terminal, Globe, Database } from "lucide-react";

export const HeroStudioPreview: React.FC<{
  onLaunchWorkspace: () => void;
  theme?: "light" | "dark";
}> = ({ onLaunchWorkspace, theme = "dark" }) => {
  const isLight = theme === "light";

  return (
    <div
      className={`rounded-xl border overflow-hidden text-left font-sans ${
        isLight
          ? "border-zinc-200 bg-white text-zinc-900 shadow-sm"
          : "border-zinc-800 bg-[#101115] text-zinc-100"
      }`}
    >
      {/* Subtle Studio Top Bar */}
      <div
        className={`px-4 py-2.5 border-b flex items-center justify-between gap-4 text-xs ${
          isLight ? "border-zinc-200 bg-zinc-50" : "border-zinc-800 bg-[#14161b]"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-5 h-5 rounded text-[10px] font-bold inline-flex items-center justify-center shrink-0 ${
              isLight ? "bg-zinc-900 text-white" : "bg-zinc-800 border border-zinc-700 text-zinc-100"
            }`}
          >
            SF
          </span>
          <span className={`font-medium truncate ${isLight ? "text-zinc-900" : "text-zinc-200"}`}>
            Studio Flow
          </span>
          <span className={`hidden sm:inline ${isLight ? "text-zinc-300" : "text-zinc-600"}`}>/</span>
          <span className={`hidden sm:inline font-mono text-[11px] truncate ${isLight ? "text-zinc-500" : "text-zinc-400"}`}>
            routes/orders.ts
          </span>
        </div>

        <button
          type="button"
          onClick={onLaunchWorkspace}
          className={`text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
            isLight ? "text-blue-600 hover:text-blue-700" : "text-sky-400 hover:text-sky-300"
          }`}
        >
          Open in editor &rarr;
        </button>
      </div>

      {/* Clean Studio Body */}
      <div className="flex flex-col md:flex-row min-h-[290px] sm:min-h-[320px]">
        {/* File Tree */}
        <div
          className={`hidden md:block md:w-40 shrink-0 border-r p-3 space-y-1 font-mono text-[11px] ${
            isLight ? "border-zinc-200 bg-zinc-50/70" : "border-zinc-800 bg-[#0d0e12]"
          }`}
        >
          <div className="text-[10px] font-sans font-medium px-2 pb-1 text-zinc-500">
            Files
          </div>
          <div className={`px-2 py-1 rounded flex items-center gap-2 ${isLight ? "text-zinc-600" : "text-zinc-400"}`}>
            <FileCode2 className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span className="truncate">package.json</span>
          </div>
          <div className={`px-2 py-1 rounded flex items-center gap-2 ${isLight ? "text-zinc-600" : "text-zinc-400"}`}>
            <FileCode2 className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span className="truncate">server.ts</span>
          </div>
          <div
            className={`px-2 py-1 rounded flex items-center gap-2 font-medium ${
              isLight ? "bg-zinc-200/80 text-zinc-900" : "bg-zinc-800 text-zinc-100"
            }`}
          >
            <FileCode2 className={`w-3.5 h-3.5 shrink-0 ${isLight ? "text-blue-600" : "text-sky-400"}`} />
            <span className="truncate">routes/orders.ts</span>
          </div>
          <div className={`px-2 py-1 rounded flex items-center gap-2 ${isLight ? "text-zinc-600" : "text-zinc-400"}`}>
            <Database className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span className="truncate">db/schema.sql</span>
          </div>
          <div className={`px-2 py-1 rounded flex items-center gap-2 ${isLight ? "text-zinc-600" : "text-zinc-400"}`}>
            <Globe className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span className="truncate">App.tsx</span>
          </div>
        </div>

        {/* Code Pane */}
        <div
          className={`flex-1 min-w-0 border-b md:border-b-0 md:border-r p-3.5 sm:p-4 font-mono text-[11px] leading-6 overflow-x-auto ${
            isLight ? "border-zinc-200 bg-white" : "border-zinc-800 bg-[#101115]"
          }`}
        >
          <div className="flex gap-3">
            <div className={`select-none text-right ${isLight ? "text-zinc-400" : "text-zinc-600"}`}>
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
              <div>11</div>
            </div>
            <pre className={`whitespace-pre ${isLight ? "text-zinc-800" : "text-zinc-200"}`}>
              <code>
                <span className={isLight ? "text-blue-700" : "text-sky-400"}>import</span> {"{ Router }"}{" "}
                <span className={isLight ? "text-blue-700" : "text-sky-400"}>from</span>{" "}
                <span className={isLight ? "text-emerald-700" : "text-emerald-400"}>"express"</span>;{"\n"}
                <span className={isLight ? "text-blue-700" : "text-sky-400"}>import</span> {"{ db }"}{" "}
                <span className={isLight ? "text-blue-700" : "text-sky-400"}>from</span>{" "}
                <span className={isLight ? "text-emerald-700" : "text-emerald-400"}>"../db"</span>;{"\n\n"}
                <span className={isLight ? "text-blue-700" : "text-sky-400"}>export const</span> router = Router();{"\n\n"}
                router.<span className={isLight ? "text-blue-600" : "text-blue-400"}>get</span>(
                <span className={isLight ? "text-emerald-700" : "text-emerald-400"}>"/orders"</span>,{" "}
                <span className={isLight ? "text-blue-700" : "text-sky-400"}>async</span> (_req, res) =&gt; {"{"}{"\n"}
                {"  "}<span className={isLight ? "text-blue-700" : "text-sky-400"}>const</span> rows ={" "}
                <span className={isLight ? "text-blue-700" : "text-sky-400"}>await</span> db.query({"\n"}
                {"    "}<span className={isLight ? "text-emerald-700" : "text-emerald-400"}>"SELECT id, status FROM orders"</span>{"\n"}
                {"  "});{"\n"}
                {"  "}res.<span className={isLight ? "text-blue-600" : "text-blue-400"}>json</span>({"{"} ok:{" "}
                <span className={isLight ? "text-amber-700" : "text-amber-300"}>true</span>, rows {"}"});{"\n"}
                {"}"});
              </code>
            </pre>
          </div>
        </div>

        {/* Live Route & Build Output Pane */}
        <div
          className={`md:w-52 shrink-0 p-4 space-y-4 text-xs ${
            isLight ? "bg-zinc-50/70" : "bg-[#0d0e12]"
          }`}
        >
          <div className={`flex items-center justify-between border-b pb-2 ${isLight ? "border-zinc-200" : "border-zinc-800"}`}>
            <span className={`font-medium flex items-center gap-1.5 ${isLight ? "text-zinc-700" : "text-zinc-300"}`}>
              <Terminal className="w-3.5 h-3.5 text-zinc-500" />
              Route check
            </span>
            <span className={`font-mono text-[11px] ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>200 OK</span>
          </div>

          <div className={`font-mono text-[11px] space-y-2 ${isLight ? "text-zinc-700" : "text-zinc-300"}`}>
            <div className="text-zinc-500">GET /api/orders</div>
            <div className={`p-3 rounded-lg border space-y-1 ${isLight ? "bg-white border-zinc-200" : "bg-[#101115] border-zinc-800"}`}>
              <div className="text-zinc-500">{"{"}</div>
              <div className="pl-3">
                <span className={isLight ? "text-blue-700" : "text-sky-400"}>"ok"</span>:{" "}
                <span className={isLight ? "text-emerald-700" : "text-emerald-400"}>true</span>,
              </div>
              <div className="pl-3">
                <span className={isLight ? "text-blue-700" : "text-sky-400"}>"latencyMs"</span>:{" "}
                <span className={isLight ? "text-amber-700" : "text-amber-300"}>14</span>,
              </div>
              <div className="pl-3">
                <span className={isLight ? "text-blue-700" : "text-sky-400"}>"rows"</span>: 25
              </div>
              <div className="text-zinc-500">{"}"}</div>
            </div>
          </div>

          <div className={`pt-1 space-y-1.5 text-[11px] ${isLight ? "text-zinc-600" : "text-zinc-400"}`}>
            <div className="flex items-center gap-2">
              <Check className={`w-3.5 h-3.5 shrink-0 ${isLight ? "text-emerald-600" : "text-emerald-400"}`} />
              <span>TypeScript check passed</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className={`w-3.5 h-3.5 shrink-0 ${isLight ? "text-emerald-600" : "text-emerald-400"}`} />
              <span>Ready to export</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const WorkflowDiffVisual: React.FC<{ theme?: "light" | "dark" }> = ({ theme = "dark" }) => {
  const isLight = theme === "light";
  return (
    <div
      className={`rounded-xl border p-5 sm:p-6 font-mono text-xs space-y-4 ${
        isLight ? "border-zinc-200 bg-white text-zinc-900" : "border-zinc-800 bg-[#101115] text-zinc-100"
      }`}
    >
      <div className={`flex items-center justify-between border-b pb-3 text-[11px] text-zinc-500 ${isLight ? "border-zinc-200" : "border-zinc-800"}`}>
        <span>Proposed workspace diff</span>
        <span className={isLight ? "text-emerald-700" : "text-emerald-400"}>+2 files updated</span>
      </div>

      <div className="space-y-2.5 text-[11px] sm:text-xs">
        <div className={`flex items-center justify-between ${isLight ? "text-zinc-800" : "text-zinc-200"}`}>
          <span>src/routes/checkout.ts</span>
          <span className={isLight ? "text-emerald-700" : "text-emerald-400"}>+28 -4</span>
        </div>
        <div className={`rounded-lg border p-3 space-y-1 text-[11px] leading-relaxed overflow-x-auto ${isLight ? "bg-zinc-50 border-zinc-200" : "bg-[#0d0e12] border-zinc-800"}`}>
          <div className="text-zinc-500">@@ -14,3 +14,6 @@</div>
          <div className={isLight ? "text-rose-700" : "text-rose-400"}>- const total = items.reduce((a, b) =&gt; a + b.price, 0);</div>
          <div className={isLight ? "text-emerald-700" : "text-emerald-400"}>+ const totalCents = calculateOrderTotal(items, coupon);</div>
          <div className={isLight ? "text-emerald-700" : "text-emerald-400"}>+ const session = await stripe.checkout.sessions.create({"{"} amount_total: totalCents {"}"});</div>
        </div>

        <div className={`flex items-center justify-between pt-1 ${isLight ? "text-zinc-800" : "text-zinc-200"}`}>
          <span>src/db/schema.ts</span>
          <span className={isLight ? "text-emerald-700" : "text-emerald-400"}>+12 -0</span>
        </div>
      </div>
    </div>
  );
};

export const RepoSyncVisual: React.FC<{ theme?: "light" | "dark" }> = ({ theme = "dark" }) => {
  const isLight = theme === "light";
  return (
    <div
      className={`rounded-xl border p-5 sm:p-6 text-xs space-y-4 ${
        isLight ? "border-zinc-200 bg-white text-zinc-900" : "border-zinc-800 bg-[#101115] text-zinc-100"
      }`}
    >
      <div className={`flex items-center justify-between border-b pb-3 text-[11px] text-zinc-500 font-mono ${isLight ? "border-zinc-200" : "border-zinc-800"}`}>
        <span className={`flex items-center gap-2 ${isLight ? "text-zinc-800" : "text-zinc-200"}`}>
          <GitBranch className={`w-3.5 h-3.5 ${isLight ? "text-blue-600" : "text-sky-400"}`} />
          main &rarr; origin/main
        </span>
        <span className={isLight ? "text-emerald-700" : "text-emerald-400"}>Clean working tree</span>
      </div>

      <div className={`divide-y ${isLight ? "divide-zinc-200" : "divide-zinc-800"}`}>
        <div className="py-2.5 flex items-center justify-between gap-4">
          <div>
            <div className={`font-medium ${isLight ? "text-zinc-900" : "text-zinc-200"}`}>feat: add verified Stripe webhook handler</div>
            <div className="text-[11px] text-zinc-500 font-mono mt-0.5">commit a4f91c2 &bull; GitHub Sync</div>
          </div>
          <span className={`text-[11px] font-mono shrink-0 ${isLight ? "text-emerald-700" : "text-emerald-400"}`}>Pushed</span>
        </div>

        <div className="py-2.5 flex items-center justify-between gap-4">
          <div>
            <div className={`font-medium ${isLight ? "text-zinc-900" : "text-zinc-200"}`}>public.orders (id, user_id, total_cents, status)</div>
            <div className="text-[11px] text-zinc-500 font-mono mt-0.5">PostgreSQL &bull; Supabase Schema</div>
          </div>
          <span className="text-[11px] font-mono text-zinc-500 shrink-0">4 cols</span>
        </div>

        <div className="pt-2.5 flex items-center justify-between gap-4">
          <div>
            <div className={`font-medium ${isLight ? "text-zinc-900" : "text-zinc-200"}`}>studio-flow-project.zip</div>
            <div className="text-[11px] text-zinc-500 font-mono mt-0.5">Local archive &bull; Google Drive</div>
          </div>
          <span className={`text-[11px] font-mono shrink-0 ${isLight ? "text-blue-600" : "text-sky-400"}`}>Ready</span>
        </div>
      </div>
    </div>
  );
};
