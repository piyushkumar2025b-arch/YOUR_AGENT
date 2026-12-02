import test from "node:test";
import assert from "node:assert/strict";
import {
  FEATURED_TAB_METADATA,
  SECONDARY_TOOL_METADATA,
  EXTENDED_LAB_METADATA,
  ADDITIONAL_CATALOG_METADATA,
  ALL_CATALOG_METADATA,
  FEATURED_TAB_ID_SET,
  FEATURED_CATEGORY_FILTERS,
  filterFeaturedTabs,
  resolveActiveSecondaryTab,
  filterCatalogTabs
} from "./workspaceTabCatalog";

test("featured tabs are strictly curated to most-used developer tools", () => {
  assert.ok(FEATURED_TAB_METADATA.length >= 10 && FEATURED_TAB_METADATA.length <= 15);

  const expectedCore = [
    "editor",
    "preview",
    "agents",
    "skills",
    "chat",
    "github",
    "firebase",
    "supabase",
    "api-client",
    "sql-studio",
    "code-analyzer",
    "diff-inspector",
    "actions",
    "settings"
  ];
  for (const id of expectedCore) {
    assert.ok(FEATURED_TAB_ID_SET.has(id), `Expected ${id} to be featured`);
  }

  const excludedNovelty = [
    "jokes",
    "animal-agent",
    "gaming",
    "opentrivia-agent",
    "advice-agent",
    "picsum-agent",
    "nasa-agent",
    "story",
    "music"
  ];
  for (const id of excludedNovelty) {
    assert.equal(FEATURED_TAB_ID_SET.has(id), false, `Expected ${id} not to clutter featured bar`);
  }
});

test("all catalog tab IDs are unique and preserve all secondary tools and labs", () => {
  const ids = ALL_CATALOG_METADATA.map((t) => t.id);
  const uniqueIds = new Set(ids);
  assert.equal(ids.length, uniqueIds.size);
  assert.equal(
    ALL_CATALOG_METADATA.length,
    FEATURED_TAB_METADATA.length + SECONDARY_TOOL_METADATA.length + EXTENDED_LAB_METADATA.length
  );
  assert.equal(
    ADDITIONAL_CATALOG_METADATA.length,
    SECONDARY_TOOL_METADATA.length + EXTENDED_LAB_METADATA.length
  );
});

test("featured category filters never return empty tab lists", () => {
  for (const filter of FEATURED_CATEGORY_FILTERS) {
    const matched = filterFeaturedTabs(FEATURED_TAB_METADATA, filter.id);
    assert.ok(matched.length > 0, `Filter ${filter.id} should match at least one featured tab`);
  }
});

test("resolveActiveSecondaryTab returns matching item only for non-featured tabs", () => {
  assert.equal(resolveActiveSecondaryTab("editor", FEATURED_TAB_ID_SET, ADDITIONAL_CATALOG_METADATA), null);
  assert.equal(resolveActiveSecondaryTab("api-client", FEATURED_TAB_ID_SET, ADDITIONAL_CATALOG_METADATA), null);

  const secondary = resolveActiveSecondaryTab("jokes", FEATURED_TAB_ID_SET, ADDITIONAL_CATALOG_METADATA);
  assert.ok(secondary);
  assert.equal(secondary.id, "jokes");
  assert.equal(secondary.tier, "secondary");

  const lab = resolveActiveSecondaryTab("load-benchmark", FEATURED_TAB_ID_SET, ADDITIONAL_CATALOG_METADATA);
  assert.ok(lab);
  assert.equal(lab.id, "load-benchmark");
  assert.equal(lab.tier, "lab");
});

test("filterCatalogTabs supports category filters and search across all tools", () => {
  const onlyLabs = filterCatalogTabs(ADDITIONAL_CATALOG_METADATA, ALL_CATALOG_METADATA, "lab", "");
  assert.equal(onlyLabs.length, EXTENDED_LAB_METADATA.length);
  assert.ok(onlyLabs.every((t) => t.tier === "lab"));

  const searchGithub = filterCatalogTabs(ADDITIONAL_CATALOG_METADATA, ALL_CATALOG_METADATA, "all", "github");
  assert.ok(searchGithub.some((t) => t.id === "github"));
  assert.ok(searchGithub.some((t) => t.id === "cicd-architect"));

  const searchTrivia = filterCatalogTabs(ADDITIONAL_CATALOG_METADATA, ALL_CATALOG_METADATA, "all", "trivia");
  assert.ok(searchTrivia.some((t) => t.id === "opentrivia-agent"));
});
