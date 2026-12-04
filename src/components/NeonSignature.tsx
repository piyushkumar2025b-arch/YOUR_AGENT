import React from "react";

export const NeonSignature: React.FC = () => {
  return (
    <div className="mt-6 pt-5 border-t border-zinc-900 flex flex-col items-center justify-center gap-1.5 text-center">
      <p className="text-xs font-medium text-zinc-400">
        Designed &amp; engineered by <span className="text-zinc-200 font-semibold">Piyush Kumar</span>
      </p>
      <p className="text-[11px] font-mono text-zinc-500">
        Studio Flow &bull; Real-time Full-Stack AI Workspace
      </p>
    </div>
  );
};
