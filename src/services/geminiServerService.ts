import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  GEMINI_ACTIVE_TEXT_MODELS,
  GEMINI_EMBEDDING_MODEL
} from "../utils/embeddingMath.ts";

export interface ChatTurnMessage {
  role: string;
  content: any;
}

export interface GeminiDirectResult {
  replyText: string;
  modelUsed: string;
}

export interface GeminiEmbeddingResult {
  embeddings: number[][];
  dimensions: number;
  modelUsed: string;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim() || "";
  return Boolean(key && !key.includes("Placeholder") && !key.includes("YOUR_"));
}

export function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
    const err: any = new Error("GEMINI_API_KEY is not configured on the server.");
    err.statusCode = 503;
    throw err;
  }

  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!.trim(),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}

const HIGH_QUALITY_DIRECTIVES =
  "CRITICAL QUALITY DIRECTIVES:\n" +
  "- High-Density & Precision: Provide clean, production-grade solutions without unnecessary conversational filler.\n" +
  "- Complete Implementation: Never truncate or leave code placeholders like '// ... rest of code'. Include all imports and types.\n" +
  "- Token Efficiency: Output concise, high-value code.";

export function formatGeminiMessages(messages: ChatTurnMessage[]) {
  const systemMessage = (messages || []).find((m) => m.role === "system");
  const chatMessages = (messages || []).filter((m) => m.role !== "system").slice(-8);

  const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
  let totalCharsBefore = 0;
  let totalCharsAfter = 0;

  for (let i = 0; i < chatMessages.length; i++) {
    const msg = chatMessages[i];
    const isLatestTurn = i >= chatMessages.length - 2;
    const role: "user" | "model" =
      msg.role === "assistant" || msg.role === "model" ? "model" : "user";

    let textContent =
      typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content);
    if (!textContent || !textContent.trim()) continue;

    totalCharsBefore += textContent.length;
    textContent = textContent
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]{4,}/g, "  ")
      .trim();

    if (!isLatestTurn && textContent.length > 1200) {
      textContent =
        textContent.slice(0, 700) +
        "\n\n[...context condensed to preserve token quota...]\n\n" +
        textContent.slice(-400);
    } else if (textContent.length > 12000) {
      textContent =
        textContent.slice(0, 12000) +
        "\n\n[...context truncated to preserve token efficiency...]";
    }

    totalCharsAfter += textContent.length;

    if (contents.length > 0 && contents[contents.length - 1].role === role) {
      contents[contents.length - 1].parts[0].text += `\n\n${textContent}`;
    } else {
      contents.push({
        role,
        parts: [{ text: textContent }]
      });
    }
  }

  // Gemini generateContent requires conversations to begin with a user turn (e.g. strip initial assistant greeting)
  while (contents.length > 0 && contents[0].role === "model") {
    contents.shift();
  }

  if (contents.length === 0) {
    contents.push({
      role: "user",
      parts: [{ text: "Hello" }]
    });
  }

  const sysText = systemMessage
    ? typeof systemMessage.content === "string"
      ? systemMessage.content
      : JSON.stringify(systemMessage.content)
    : "";

  const systemInstruction = sysText
    ? `${sysText.replace(/\n{3,}/g, "\n\n")}\n\n${HIGH_QUALITY_DIRECTIVES}`
    : HIGH_QUALITY_DIRECTIVES;

  return {
    contents,
    systemInstruction,
    tokensSaved: Math.max(0, Math.round((totalCharsBefore - totalCharsAfter) / 4))
  };
}

function buildGeminiConfig(systemInstruction: string, requestedMaxTokens: number) {
  const isShortReply = requestedMaxTokens > 0 && requestedMaxTokens <= 512;
  const config: Record<string, any> = {
    systemInstruction
  };

  if (isShortReply) {
    // Prevent Gemini 4 default thinking from consuming a tiny maxOutputTokens budget (e.g. ping checks)
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    config.maxOutputTokens = 1024;
  } else {
    config.maxOutputTokens =
      requestedMaxTokens && requestedMaxTokens > 0
        ? Math.min(Math.max(requestedMaxTokens, 4096), 8192)
        : 4096;
  }

  return config;
}

export async function generateGeminiChat(
  messages: ChatTurnMessage[],
  maxTokens: number = 4096
): Promise<GeminiDirectResult & { tokensSaved: number }> {
  const ai = getGeminiClient();
  const { contents, systemInstruction, tokensSaved } = formatGeminiMessages(messages);
  const config = buildGeminiConfig(systemInstruction, maxTokens);

  let lastError: any = null;

  for (const candidate of GEMINI_ACTIVE_TEXT_MODELS) {
    try {
      // Do not pass temperature/topP/topK on Gemini 4 series
      const response = await ai.models.generateContent({
        model: candidate,
        contents,
        config
      });

      const replyText = response.text?.trim();
      if (replyText) {
        return {
          replyText,
          modelUsed: `Gemini Direct (${candidate})`,
          tokensSaved
        };
      }
    } catch (err: any) {
      lastError = err;
      console.warn(`[Gemini SDK] Candidate ${candidate} skipped:`, err?.message || err);
    }
  }

  throw lastError || new Error("Gemini SDK candidates exhausted or rate limited.");
}

export async function streamGeminiChat(
  messages: ChatTurnMessage[],
  onChunk: (text: string) => void,
  maxTokens: number = 4096,
  abortSignal?: AbortSignal
): Promise<string | null> {
  if (!isGeminiConfigured()) return null;

  const ai = getGeminiClient();
  const { contents, systemInstruction } = formatGeminiMessages(messages);
  const config = buildGeminiConfig(systemInstruction, maxTokens);

  for (const candidate of GEMINI_ACTIVE_TEXT_MODELS) {
    if (abortSignal?.aborted) return null;
    try {
      const stream = await ai.models.generateContentStream({
        model: candidate,
        contents,
        config
      });

      let emitted = false;
      for await (const chunk of stream) {
        if (abortSignal?.aborted) break;
        const text = chunk.text;
        if (text) {
          emitted = true;
          onChunk(text);
        }
      }

      if (emitted) {
        return candidate;
      }
    } catch (err: any) {
      if (abortSignal?.aborted) return null;
      console.warn(`[Gemini SDK Stream] ${candidate} skipped:`, err?.message || err);
    }
  }

  return null;
}

export async function generateGeminiVision(params: {
  imageBase64: string;
  mimeType: string;
  prompt: string;
  componentName: string;
}): Promise<{ code: string; modelUsed: string }> {
  const ai = getGeminiClient();
  const cleanData = params.imageBase64.replace(/^data:[^;]+;base64,/, "");

  const promptText =
    `You are an elite Senior Frontend Architect specializing in React 18+, TypeScript, Lucide React icons, and Tailwind CSS.\n\n` +
    `Task: ${params.prompt}\nComponent Name: ${params.componentName}\n\n` +
    `Strict Requirements:\n` +
    `1. Provide a single, complete, copy-paste ready React component.\n` +
    `2. Do NOT leave placeholders, incomplete blocks, or '// ... remaining code'.\n` +
    `3. Use Tailwind CSS with clean spacing, neutral backgrounds, and high contrast.\n` +
    `4. Format code inside markdown \`\`\`tsx code blocks.`;

  let lastError: any = null;
  for (const candidate of GEMINI_ACTIVE_TEXT_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model: candidate,
        contents: [
          {
            role: "user",
            parts: [
              { text: promptText },
              {
                inlineData: {
                  mimeType: params.mimeType,
                  data: cleanData
                }
              }
            ]
          }
        ],
        config: {
          maxOutputTokens: 4096
        }
      });

      const code = response.text?.trim();
      if (code) {
        return { code, modelUsed: candidate };
      }
    } catch (err: any) {
      lastError = err;
      console.warn(`[Gemini Vision SDK] ${candidate} skipped:`, err?.message || err);
    }
  }

  throw lastError || new Error("Gemini Vision failed across active candidates.");
}

export async function generateGeminiEmbeddings(params: {
  texts: string[];
  model?: string;
  taskType?: string;
  outputDimensionality?: number;
}): Promise<GeminiEmbeddingResult> {
  const ai = getGeminiClient();
  const targetModel =
    params.model && params.model === GEMINI_EMBEDDING_MODEL
      ? params.model
      : GEMINI_EMBEDDING_MODEL;

  const config: Record<string, any> = {};
  if (params.taskType) {
    config.taskType = params.taskType;
  }
  if (
    typeof params.outputDimensionality === "number" &&
    params.outputDimensionality >= 64 &&
    params.outputDimensionality <= 3072
  ) {
    config.outputDimensionality = Math.round(params.outputDimensionality);
  }

  const response = await ai.models.embedContent({
    model: targetModel,
    contents: params.texts,
    config: Object.keys(config).length > 0 ? config : undefined
  });

  const embeddings = (response.embeddings || [])
    .map((entry: any) => (Array.isArray(entry?.values) ? entry.values : []))
    .filter((vec: number[]) => vec.length > 0);

  if (embeddings.length === 0) {
    throw new Error("Gemini embedContent returned no embedding vectors.");
  }

  return {
    embeddings,
    dimensions: embeddings[0].length,
    modelUsed: targetModel
  };
}

export { Type };
