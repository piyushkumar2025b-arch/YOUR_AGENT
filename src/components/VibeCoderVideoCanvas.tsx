import React from "react";

interface VibeCoderVideoCanvasProps {
  className?: string;
  children?: React.ReactNode;
}

/**
 * Clean architectural obsidian container for the workspace gateway / auth card.
 */
export const VibeCoderVideoCanvas: React.FC<VibeCoderVideoCanvasProps> = ({
  className = "",
  children,
}) => {
  return (
    <div
      className={`relative rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-900/90 shadow-xl ${className}`}
    >
      <div className="relative z-10 p-5 sm:p-8">{children}</div>
    </div>
  );
};
