export interface EmbeddingModelInfo {
  id: string;
  name: string;
  provider: "Google Gemini" | "OpenRouter";
  dimensions: number;
  maxInputTokens: number;
  multimodal: boolean;
  description: string;
}

export const GEMINI_ACTIVE_TEXT_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
] as const;

export const GEMINI_EMBEDDING_MODEL = "gemini-embedding-2" as const;

export const EMBEDDING_MODELS_CATALOG: EmbeddingModelInfo[] = [
  {
    id: "gemini-embedding-2",
    name: "Google: Gemini Embedding 2 (Multimodal)",
    provider: "Google Gemini",
    dimensions: 3072,
    maxInputTokens: 8192,
    multimodal: true,
    description: "Unified text, image, and audio embedding model via @google/genai embedContent."
  },
  {
    id: "openai/text-embedding-3-small",
    name: "OpenAI: Text Embedding 3 Small",
    provider: "OpenRouter",
    dimensions: 1536,
    maxInputTokens: 8191,
    multimodal: false,
    description: "High-throughput, low-latency semantic text embedding model via OpenRouter."
  },
  {
    id: "openai/text-embedding-3-large",
    name: "OpenAI: Text Embedding 3 Large",
    provider: "OpenRouter",
    dimensions: 3072,
    maxInputTokens: 8191,
    multimodal: false,
    description: "High-dimensional semantic precision embedding model for dense retrieval."
  },
  {
    id: "qwen/qwen3-embedding-8b",
    name: "Qwen: Qwen3 Embedding 8B",
    provider: "OpenRouter",
    dimensions: 4096,
    maxInputTokens: 32768,
    multimodal: false,
    description: "Multilingual & code-retrieval specialized embedding model via OpenRouter."
  },
  {
    id: "baai/bge-m3",
    name: "BAAI: BGE-M3 Multilingual",
    provider: "OpenRouter",
    dimensions: 1024,
    maxInputTokens: 8192,
    multimodal: false,
    description: "Dense + multi-granularity multilingual retrieval model."
  }
];

export function l2Normalize(vector: number[]): number[] {
  if (!Array.isArray(vector) || vector.length === 0) return [];
  let sumSq = 0;
  for (let i = 0; i < vector.length; i++) {
    const v = Number.isFinite(vector[i]) ? vector[i] : 0;
    sumSq += v * v;
  }
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return vector.map(() => 0);
  return vector.map((v) => (Number.isFinite(v) ? v / norm : 0));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || b.length === 0) {
    return 0;
  }
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < len; i++) {
    const va = Number.isFinite(a[i]) ? a[i] : 0;
    const vb = Number.isFinite(b[i]) ? b[i] : 0;
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  if (denom === 0) return 0;
  const raw = dot / denom;
  return Math.max(-1, Math.min(1, raw));
}

export function chunkTextForEmbedding(
  text: string,
  maxChars: number = 1200,
  overlapChars: number = 150
): string[] {
  const cleaned = (text || "").trim();
  if (!cleaned) return [];
  const safeMax = Math.max(64, Math.floor(maxChars));
  const safeOverlap = Math.max(0, Math.min(safeMax - 1, Math.floor(overlapChars)));
  if (cleaned.length <= safeMax) return [cleaned];

  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < cleaned.length) {
    const end = Math.min(cleaned.length, cursor + safeMax);
    const slice = cleaned.slice(cursor, end).trim();
    if (slice) chunks.push(slice);
    if (end >= cleaned.length) break;
    cursor = Math.max(cursor + 1, end - safeOverlap);
  }
  return chunks;
}

export function rankBySimilarity<T>(
  queryVector: number[],
  items: Array<{ item: T; vector: number[] }>,
  topK: number = 10
): Array<{ item: T; score: number }> {
  if (!Array.isArray(queryVector) || queryVector.length === 0 || !Array.isArray(items)) {
    return [];
  }
  const safeK = Math.max(1, Math.floor(topK));
  return items
    .map((entry) => ({
      item: entry.item,
      score: cosineSimilarity(queryVector, entry.vector)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, safeK);
}
