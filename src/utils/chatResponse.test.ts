import test from "node:test";
import assert from "node:assert/strict";
import {
  extractChatAssistantText,
  extractStreamDeltaText,
  normalizeContentParts
} from "./chatResponse.ts";

test("normalizeContentParts extracts strings and array text blocks", () => {
  assert.equal(normalizeContentParts("hello world"), "hello world");
  assert.equal(
    normalizeContentParts([
      { type: "text", text: "Part A " },
      { type: "text", text: "Part B" }
    ]),
    "Part A Part B"
  );
  assert.equal(normalizeContentParts(null), "");
});

test("extractChatAssistantText prefers content and falls back to reasoning fields", () => {
  const normal = {
    choices: [{ message: { role: "assistant", content: "Final answer", reasoning: "Hidden thoughts" } }]
  };
  assert.equal(extractChatAssistantText(normal), "Final answer");

  const reasoningOnly = {
    choices: [{ message: { role: "assistant", content: "   ", reasoning_content: "Reasoned answer" } }]
  };
  assert.equal(extractChatAssistantText(reasoningOnly), "Reasoned answer");

  const reasoningProp = {
    choices: [{ message: { role: "assistant", content: "", reasoning: "Derived answer" } }]
  };
  assert.equal(extractChatAssistantText(reasoningProp), "Derived answer");
});

test("extractStreamDeltaText parses standard deltas, reasoning deltas, and stream errors", () => {
  assert.deepEqual(
    extractStreamDeltaText({ choices: [{ delta: { content: "Hello" } }] }),
    { text: "Hello" }
  );
  assert.deepEqual(
    extractStreamDeltaText({ choices: [{ delta: { content: "", reasoning: "Step 1" } }] }),
    { text: "Step 1" }
  );
  assert.deepEqual(
    extractStreamDeltaText({ error: { message: "Rate limit exceeded" } }),
    { text: "", errorMessage: "Rate limit exceeded" }
  );
});
