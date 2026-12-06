export type ThemeMode = "light" | "dark";

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  bgClass: string;
  cardClass: string;
  accentClass: string;
  accentColor: string;
  bgHex: string;
  surfaceHex: string;
  borderHex: string;
  textHex: string;
  previewGradient: string;
  isDark: boolean;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "dark",
    name: "Obsidian Dark (Default)",
    description: "Sleek, high-contrast dark palette for deep coding focus",
    bgClass: "bg-[#121214] text-zinc-100",
    cardClass: "bg-zinc-900 border-zinc-800 text-zinc-100",
    accentClass: "bg-blue-600 text-white",
    accentColor: "#3b82f6",
    bgHex: "#090a0d",
    surfaceHex: "#121216",
    borderHex: "#27272a",
    textHex: "#f4f4f5",
    previewGradient: "from-zinc-900 via-zinc-800 to-blue-900",
    isDark: true
  },
  {
    id: "cyberpunk",
    name: "Cyberpunk Neon",
    description: "Vibrant neon cyan and hot magenta dark interface",
    bgClass: "bg-[#0a0a12] text-cyan-100",
    cardClass: "bg-[#121224] border-cyan-500/30 text-cyan-100",
    accentClass: "bg-cyan-500 text-black font-extrabold",
    accentColor: "#06b6d4",
    bgHex: "#0a0a12",
    surfaceHex: "#121224",
    borderHex: "#164e63",
    textHex: "#ecfeff",
    previewGradient: "from-cyan-900 via-fuchsia-950 to-pink-900",
    isDark: true
  },
  {
    id: "midnight",
    name: "Midnight Deep Navy",
    description: "Sophisticated deep ocean navy blue & slate accents",
    bgClass: "bg-[#0b132b] text-slate-100",
    cardClass: "bg-[#1c2541] border-slate-700 text-slate-100",
    accentClass: "bg-indigo-500 text-white",
    accentColor: "#6366f1",
    bgHex: "#0b132b",
    surfaceHex: "#141d38",
    borderHex: "#334155",
    textHex: "#f1f5f9",
    previewGradient: "from-slate-900 via-sky-950 to-indigo-900",
    isDark: true
  },
  {
    id: "emerald",
    name: "Forest Emerald",
    description: "Calm dark jade green canvas for reduced eye fatigue",
    bgClass: "bg-[#061e14] text-emerald-100",
    cardClass: "bg-[#0d2d20] border-emerald-800/60 text-emerald-100",
    accentClass: "bg-emerald-500 text-black font-bold",
    accentColor: "#10b981",
    bgHex: "#061e14",
    surfaceHex: "#0d2d20",
    borderHex: "#065f46",
    textHex: "#ecfdf5",
    previewGradient: "from-emerald-950 via-teal-900 to-green-950",
    isDark: true
  },
  {
    id: "dracula",
    name: "Dracula Violet",
    description: "Classic gothic dark purple & magenta developer theme",
    bgClass: "bg-[#1e1e2e] text-purple-100",
    cardClass: "bg-[#282a36] border-purple-500/30 text-purple-100",
    accentClass: "bg-purple-500 text-white",
    accentColor: "#a855f7",
    bgHex: "#181826",
    surfaceHex: "#242536",
    borderHex: "#44475a",
    textHex: "#f3e8ff",
    previewGradient: "from-purple-950 via-slate-900 to-fuchsia-950",
    isDark: true
  },
  {
    id: "matrix",
    name: "Matrix Green Terminal",
    description: "Hacker green monospace CRT aesthetic",
    bgClass: "bg-[#030d03] text-green-400 font-mono",
    cardClass: "bg-[#081a08] border-green-500/40 text-green-300 font-mono",
    accentClass: "bg-green-500 text-black font-extrabold",
    accentColor: "#22c55e",
    bgHex: "#030d03",
    surfaceHex: "#081a08",
    borderHex: "#14532d",
    textHex: "#bbf7d0",
    previewGradient: "from-green-950 via-black to-emerald-950",
    isDark: true
  },
  {
    id: "sunset",
    name: "Sunset Amber",
    description: "Warm copper, amber gold, and dark mahogany palette",
    bgClass: "bg-[#1c120c] text-amber-100",
    cardClass: "bg-[#2e1d13] border-amber-800/50 text-amber-100",
    accentClass: "bg-amber-500 text-black font-bold",
    accentColor: "#f59e0b",
    bgHex: "#1c120c",
    surfaceHex: "#2b1b12",
    borderHex: "#78350f",
    textHex: "#fef3c7",
    previewGradient: "from-amber-950 via-orange-950 to-amber-900",
    isDark: true
  },
  {
    id: "light",
    name: "Clean Minimal Light",
    description: "Crisp white background with high-contrast typography",
    bgClass: "bg-slate-50 text-slate-800",
    cardClass: "bg-white border-slate-200 text-slate-800",
    accentClass: "bg-blue-600 text-white",
    accentColor: "#2563eb",
    bgHex: "#f8fafc",
    surfaceHex: "#ffffff",
    borderHex: "#e2e8f0",
    textHex: "#0f172a",
    previewGradient: "from-slate-100 via-blue-50 to-slate-200",
    isDark: false
  }
];

export const DEFAULT_THEME_PRESET = THEME_PRESETS[0];

export function resolveThemePreset(presetId?: string | null): ThemePreset {
  if (!presetId) return DEFAULT_THEME_PRESET;
  const normalized = String(presetId).trim().toLowerCase();
  return THEME_PRESETS.find((p) => p.id === normalized) || DEFAULT_THEME_PRESET;
}

export function getThemeMode(presetId?: string | null): ThemeMode {
  return resolveThemePreset(presetId).isDark ? "dark" : "light";
}

export function isDarkTheme(themeOrPreset?: string | null): boolean {
  return resolveThemePreset(themeOrPreset).isDark;
}

export function readStoredThemePreset(
  storage: Pick<Storage, "getItem"> | null = typeof localStorage !== "undefined" ? localStorage : null
): string {
  if (!storage) return "dark";
  const preset = storage.getItem("vibecoder_theme_preset");
  if (preset && THEME_PRESETS.some((p) => p.id === preset)) {
    return preset;
  }
  const base = storage.getItem("vibecoder_theme");
  return base === "light" ? "light" : "dark";
}

export function applyThemePresetToDocument(presetId?: string | null): ThemePreset {
  const preset = resolveThemePreset(presetId);
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.classList.toggle("dark", preset.isDark);
    root.dataset.themePreset = preset.id;
    root.style.setProperty("--studio-bg", preset.bgHex);
    root.style.setProperty("--studio-surface", preset.surfaceHex);
    root.style.setProperty("--studio-border", preset.borderHex);
    root.style.setProperty("--studio-accent", preset.accentColor);
    root.style.setProperty("--studio-text", preset.textHex);
  }
  return preset;
}
