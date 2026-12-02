import test from "node:test";
import assert from "node:assert/strict";
import {
  estimateTokenCount,
  compressPipelinedContext,
  compressMessageHistory,
  compressWorkspaceFileContext,
  calculateWorkspaceCompressionRatio
} from "./tokenOptimizationService.ts";

test("calculateWorkspaceCompressionRatio returns accurate compaction labels", () => {
  assert.equal(calculateWorkspaceCompressionRatio(0, 100), "0% Saved");
  assert.equal(calculateWorkspaceCompressionRatio(1000, 1200), "Direct Context");
  assert.equal(calculateWorkspaceCompressionRatio(10000, 1500), "85% Compacted");
  assert.equal(calculateWorkspaceCompressionRatio(50000, 50), "99% Compacted");
});

test("compressWorkspaceFileContext injects active and mentioned files without duplicating paths", () => {
  const files = [
    { path: "src/App.tsx", language: "tsx", content: "export default function App() { return null; }" },
    { path: "src/utils/math.ts", language: "ts", content: "export const add = (a: number, b: number) => a + b;" },
    { path: "README.md", language: "markdown", content: "# Project docs" }
  ];

  const result = compressWorkspaceFileContext("Please update math.ts helper", files, "src/App.tsx");
  assert.equal(result.injectedFilesCount, 2);
  assert.ok(result.workspaceSummary.includes("--- FILE: src/App.tsx ---"));
  assert.ok(result.workspaceSummary.includes("--- FILE: src/utils/math.ts ---"));
  assert.ok(result.tokensEstimated >= estimateTokenCount("App"));
});

test("compressMessageHistory preserves recent turns and compacts older file-operator turns", () => {
  const messages = [
    { id: "1", role: "user" as const, content: "Create header", timestamp: "10:00" },
    {
      id: "2",
      role: "assistant" as const,
      content: `<create_file path="src/Header.tsx">${"const x = 1;\n".repeat(60)}</create_file>`,
      timestamp: "10:01"
    },
    { id: "3", role: "user" as const, content: "Turn 2", timestamp: "10:02" },
    { id: "4", role: "assistant" as const, content: "Done 2", timestamp: "10:03" },
    { id: "5", role: "user" as const, content: "Turn 3", timestamp: "10:04" },
    { id: "6", role: "assistant" as const, content: "Done 3", timestamp: "10:05" }
  ];

  const compressed = compressMessageHistory(messages, 2);
  assert.equal(compressed.length, 6);
  assert.ok(compressed[1].content.includes("src/Header.tsx"));
  assert.ok(compressed[1].content.length < messages[1].content.length);
  assert.equal(compressed[5].content, "Done 3");
});

test("compressPipelinedContext extracts file updates and interface contracts", () => {
  const longOutput = `
<create_file path="src/types.ts">
export interface UserProfile { id: string; email: string; }
</create_file>
• Built clean data model
${"// padding line\n".repeat(120)}
`;
  const { compressedContext, metrics } = compressPipelinedContext(longOutput, "UI/UX Architect");
  assert.ok(compressedContext.includes("[Handover to UI/UX Architect]"));
  assert.ok(compressedContext.includes("src/types.ts"));
  assert.ok(metrics.reductionPercentage > 0);
});
