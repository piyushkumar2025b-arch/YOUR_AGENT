export function normalizeContentParts(content: unknown): string {
  if (typeof content === "string") {
    return content;
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object") {
          const obj = part as Record<string, unknown>;
          if (typeof obj.text === "string") return obj.text;
          if (typeof obj.content === "string") return obj.content;
        }
        return "";
      })
      .filter(Boolean)
      .join("");
  }
  return "";
}

/**
 * Extracts visible assistant output from an OpenAI/OpenRouter choice or message object,
 * gracefully falling back to `reasoning` / `reasoning_content` when `.content` is empty.
 */
export function extractChatAssistantText(payload: any): string {
  if (!payload || typeof payload !== "object") return "";

  const message =
    payload.choices?.[0]?.message ??
    payload.message ??
    (typeof payload.content !== "undefined" || typeof payload.reasoning !== "undefined" || typeof payload.reasoning_content !== "undefined"
      ? payload
      : null);

  if (!message || typeof message !== "object") {
    const choiceText = payload.choices?.[0]?.text;
    return typeof choiceText === "string" && choiceText.trim() ? choiceText : "";
  }

  const primary = normalizeContentParts(message.content);
  if (primary.trim()) {
    return primary;
  }

  const reasoning = normalizeContentParts(message.reasoning ?? message.reasoning_content);
  if (reasoning.trim()) {
    return reasoning;
  }

  return "";
}

/**
 * Extracts incremental text delta from an OpenAI/OpenRouter SSE stream chunk.
 */
export function extractStreamDeltaText(parsedChunk: any): { text: string; errorMessage?: string } {
  if (!parsedChunk || typeof parsedChunk !== "object") {
    return { text: "" };
  }

  if (parsedChunk.error) {
    const errMsg =
      typeof parsedChunk.error === "string"
        ? parsedChunk.error
        : parsedChunk.error?.message || "Upstream stream error";
    return { text: "", errorMessage: String(errMsg) };
  }

  const delta = parsedChunk.choices?.[0]?.delta;
  if (!delta || typeof delta !== "object") {
    const msgFallback = extractChatAssistantText(parsedChunk);
    return { text: msgFallback };
  }

  const primaryDelta = normalizeContentParts(delta.content);
  if (primaryDelta) {
    return { text: primaryDelta };
  }

  const reasoningDelta = normalizeContentParts(delta.reasoning ?? delta.reasoning_content);
  if (reasoningDelta) {
    return { text: reasoningDelta };
  }

  return { text: "" };
}
