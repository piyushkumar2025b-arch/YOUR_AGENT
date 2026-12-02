import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWorkspaceSqlTables,
  evaluateWhereCondition,
  mergeJoinedRows
} from "./sqlEngine.ts";

test("evaluateWhereCondition handles AND, OR, LIKE, comparisons, and quoted keywords", () => {
  const row = { id: 1, name: "Alice & Bob", tier: "Pro", spent_total: 420.5, email: null };

  assert.equal(evaluateWhereCondition("tier = 'Pro' AND spent_total >= 400", row), true);
  assert.equal(evaluateWhereCondition("tier = 'Free' OR spent_total > 400", row), true);
  assert.equal(evaluateWhereCondition("tier = 'Free' AND spent_total > 400", row), false);
  assert.equal(evaluateWhereCondition("name LIKE '%Bob%'", row), true);
  assert.equal(evaluateWhereCondition("email IS NULL", row), true);
  assert.equal(evaluateWhereCondition("email IS NOT NULL", row), false);
  assert.equal(evaluateWhereCondition("name = 'Alice OR Bob'", { name: "Alice OR Bob" }), true);
});

test("mergeJoinedRows preserves left primary columns and provides table-prefixed aliases", () => {
  const merged = mergeJoinedRows(
    { id: 101, status: "paid", customer_id: 1 },
    { id: 1, name: "Elena", status: "active" },
    "orders",
    "customers"
  );

  assert.equal(merged.id, 101);
  assert.equal(merged.status, "paid");
  assert.equal(merged["customers.id"], 1);
  assert.equal(merged["customers.status"], "active");
  assert.equal(merged.name, "Elena");
});

test("buildWorkspaceSqlTables extracts workspace_files and package_dependencies", () => {
  const tables = buildWorkspaceSqlTables([
    { path: "src/App.tsx", content: "export default function App() {}", language: "typescript" },
    {
      path: "package.json",
      content: JSON.stringify({ dependencies: { react: "^19.0.0" }, devDependencies: { vite: "^6.0.0" } }),
      language: "json"
    }
  ]);

  assert.equal(tables.length, 2);
  assert.equal(tables[0].name, "workspace_files");
  assert.equal(tables[0].rows.length, 2);
  assert.equal(tables[1].name, "package_dependencies");
  assert.equal(tables[1].rows.length, 2);
});
