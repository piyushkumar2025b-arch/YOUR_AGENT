import test from "node:test";
import assert from "node:assert/strict";
import { formatGeminiMessages } from "./geminiServerService";
import { filterActiveFreeChatModels } from "./openRouterModelService";

test("formatGeminiMessages strips leading assistant turns so contents always starts with user", () => {
  const { contents, systemInstruction } = formatGeminiMessages([
    { role: "system", content: "You are a concise coding assistant." },
    { role: "assistant", content: "Hi! I am your AI Developer Agent." },
    { role: "user", content: "Build a todo counter" }
  ]);

  assert.equal(contents.length, 1);
  assert.equal(contents[0].role, "user");
  assert.equal(contents[0].parts[0].text, "Build a todo counter");
  assert.ok(systemInstruction.includes("You are a concise coding assistant."));
});

test("formatGeminiMessages merges consecutive same-role messages and handles model-only input safely", () => {
  const onlyAssistant = formatGeminiMessages([
    { role: "assistant", content: "Welcome message only" }
  ]);
  assert.equal(onlyAssistant.contents.length, 1);
  assert.equal(onlyAssistant.contents[0].role, "user");
  assert.equal(onlyAssistant.contents[0].parts[0].text, "Hello");

  const merged = formatGeminiMessages([
    { role: "user", content: "First part" },
    { role: "user", content: "Second part" },
    { role: "assistant", content: "Ack" },
    { role: "user", content: "Followup" }
  ]);
  assert.equal(merged.contents.length, 3);
  assert.equal(merged.contents[0].role, "user");
  assert.ok(merged.contents[0].parts[0].text.includes("First part"));
  assert.ok(merged.contents[0].parts[0].text.includes("Second part"));
  assert.equal(merged.contents[1].role, "model");
  assert.equal(merged.contents[2].role, "user");
});

test("filterActiveFreeChatModels excludes audio/media models and prioritizes active free chat models", () => {
  const filtered = filterActiveFreeChatModels([
    { id: "google/lyria-3-pro-preview", pricing: { prompt: "0", completion: "0" } },
    { id: "google/lyria-3-clip-preview", pricing: { prompt: "0", completion: "0" } },
    { id: "openai/gpt-4o", pricing: { prompt: "0.000005", completion: "0.000015" } },
    { id: "baidu/ernie-5.5-flash-preview:free", pricing: { prompt: "0", completion: "0" } },
    { id: "google/gemma-4-31b-it:free", pricing: { prompt: "0", completion: "0" } },
    { id: "nvidia/nemotron-3.5-lightning:free", pricing: { prompt: "0", completion: "0" } }
  ]);

  assert.equal(filtered.includes("google/lyria-3-pro-preview"), false);
  assert.equal(filtered.includes("google/lyria-3-clip-preview"), false);
  assert.equal(filtered.includes("openai/gpt-4o"), false);
  assert.equal(filtered[0], "google/gemma-4-31b-it:free");
  assert.equal(filtered[1], "nvidia/nemotron-3.5-lightning:free");
  assert.equal(filtered[2], "baidu/ernie-5.5-flash-preview:free");
});
