// Dynamic OpenRouter Model Cache and Fallback Provider
let cachedFreeModels: string[] = [];
let lastFetchTime = 0;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const STATIC_FALLBACK_MODELS = [
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "liquid/lfm-3-1.7b:free",
  "baidu/ernie-5.5-flash-preview:free",
  "openrouter/free"
];

const PREFERRED_FREE_CHAT_ORDER = [
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "liquid/lfm-3-1.7b:free",
  "openrouter/free"
];

const NON_CHAT_MODEL_RE = /(lyria|embedding|embed|whisper|tts|audio-gen|flux|dall-e|image-gen|moderation)/i;

export function filterActiveFreeChatModels(rawModels: any[]): string[] {
  if (!Array.isArray(rawModels)) return [...STATIC_FALLBACK_MODELS];

  const liveFree = rawModels
    .filter((m: any) => {
      const id = String(m?.id || "");
      if (!id || NON_CHAT_MODEL_RE.test(id)) return false;
      const isFree = id.endsWith(":free") || id === "openrouter/free" || (m?.pricing?.prompt === "0" && m?.pricing?.completion === "0");
      return isFree;
    })
    .map((m: any) => String(m.id));

  if (liveFree.length === 0) return [...STATIC_FALLBACK_MODELS];

  const unique = Array.from(new Set(liveFree));
  return unique.sort((a, b) => {
    const idxA = PREFERRED_FREE_CHAT_ORDER.indexOf(a);
    const idxB = PREFERRED_FREE_CHAT_ORDER.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return 0;
  });
}

export async function getActiveFreeModels(userAuthHeader?: string): Promise<string[]> {
  const now = Date.now();
  if (cachedFreeModels.length > 0 && now - lastFetchTime < CACHE_TTL_MS) {
    return cachedFreeModels;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      try {
        controller.abort("Model fetch timeout");
      } catch {}
    }, 4000);

    const userKey = userAuthHeader && userAuthHeader.startsWith("Bearer ")
      ? userAuthHeader.replace("Bearer ", "").trim()
      : undefined;

    const headers: Record<string, string> = {
      "HTTP-Referer": "https://ai.studio/build",
      "X-Title": "OpenRouter Model Provider"
    };
    if (userKey) {
      headers["Authorization"] = `Bearer ${userKey}`;
    }

    const res = await fetch("https://openrouter.ai/api/v1/models", {
      method: "GET",
      headers,
      signal: controller.signal
    });

    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (Array.isArray(data?.data)) {
        const filtered = filterActiveFreeChatModels(data.data);
        if (filtered.length > 0) {
          cachedFreeModels = filtered;
          lastFetchTime = now;
          return cachedFreeModels;
        }
      }
    }
  } catch (e) {
    // Non-blocking silent fallback to curated static list
  }

  if (cachedFreeModels.length === 0) {
    cachedFreeModels = [...STATIC_FALLBACK_MODELS];
  }
  return cachedFreeModels;
}
