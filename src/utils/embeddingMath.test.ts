import test from "node:test";
import assert from "node:assert/strict";
import {
  cosineSimilarity,
  l2Normalize,
  chunkTextForEmbedding,
  rankBySimilarity,
  EMBEDDING_MODELS_CATALOG,
  GEMINI_EMBEDDING_MODEL
} from "./embeddingMath";

test("cosineSimilarity computes expected values for identical, orthogonal, and opposite vectors", () => {
  assert.equal(Math.round(cosineSimilarity([1, 2, 3], [1, 2, 3]) * 1e6) / 1e6, 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(Math.round(cosineSimilarity([1, 0], [-1, 0]) * 1e6) / 1e6, -1);
  assert.equal(cosineSimilarity([], [1, 2]), 0);
  assert.equal(cosineSimilarity([0, 0], [0, 0]), 0);
});

test("l2Normalize produces unit-length vector and handles zero vector safely", () => {
  const norm = l2Normalize([3, 4]);
  assert.ok(Math.abs(norm[0] - 0.6) < 1e-6);
  assert.ok(Math.abs(norm[1] - 0.8) < 1e-6);
  assert.deepEqual(l2Normalize([0, 0, 0]), [0, 0, 0]);
});

test("chunkTextForEmbedding splits long documents with bounded overlap", () => {
  assert.deepEqual(chunkTextForEmbedding(""), []);
  assert.deepEqual(chunkTextForEmbedding("short text", 100, 20), ["short text"]);
  const text = "a".repeat(250);
  const chunks = chunkTextForEmbedding(text, 100, 20);
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].length, 100);
  assert.equal(chunks[1].length, 100);
  assert.equal(chunks[2].length, 90);
});

test("rankBySimilarity orders results descending by cosine similarity and limits to topK", () => {
  const query = [1, 0, 0];
  const ranked = rankBySimilarity(
    query,
    [
      { item: "orthogonal", vector: [0, 1, 0] },
      { item: "best", vector: [0.95, 0.05, 0] },
      { item: "opposite", vector: [-1, 0, 0] },
      { item: "medium", vector: [0.5, 0.5, 0] }
    ],
    2
  );
  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].item, "best");
  assert.equal(ranked[1].item, "medium");
  assert.ok(ranked[0].score > ranked[1].score);
});

test("embedding model catalog includes gemini-embedding-2", () => {
  assert.equal(GEMINI_EMBEDDING_MODEL, "gemini-embedding-2");
  assert.ok(EMBEDDING_MODELS_CATALOG.some((m) => m.id === "gemini-embedding-2"));
});
