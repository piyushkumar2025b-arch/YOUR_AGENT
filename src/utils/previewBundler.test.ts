import test from "node:test";
import assert from "node:assert/strict";
import {
  stripLocalAssetTags,
  orderWorkspaceJsFiles,
  transformCodeForBrowser,
  buildLocalhostPreviewHtml
} from "./previewBundler";
import { templates } from "../templates";

test("stripLocalAssetTags removes relative local script and stylesheet tags while preserving CDN scripts", () => {
  const html = `
    <header>Hi</header>
    <link rel="stylesheet" href="styles.css">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter&display=swap">
    <script type="module" src="script.js"></script>
    <script src="./components/app.js"></script>
    <script src="https://cdn.tailwindcss.com"></script>
  `;
  const cleaned = stripLocalAssetTags(html);

  assert.equal(cleaned.includes('href="styles.css"'), false);
  assert.equal(cleaned.includes('src="script.js"'), false);
  assert.equal(cleaned.includes('src="./components/app.js"'), false);
  assert.equal(cleaned.includes("https://fonts.googleapis.com"), true);
  assert.equal(cleaned.includes("https://cdn.tailwindcss.com"), true);
});

test("transformCodeForBrowser inlines JSON imports with assertions and removes relative ES module syntax", () => {
  const files = templates[0].files;
  const dashboardCode = files.find((f) => f.path === "components/dashboard.js")!.content;
  const transformed = transformCodeForBrowser(dashboardCode, files);

  assert.equal(transformed.includes("assert"), false);
  assert.equal(transformed.includes("export function"), false);
  assert.equal(transformed.includes("function renderDashboard"), true);
  assert.equal(transformed.includes("const sampleData = "), true);
  assert.equal(transformed.includes("12450"), true);
});

test("orderWorkspaceJsFiles puts utilities and components before entry script.js", () => {
  const ordered = orderWorkspaceJsFiles(
    templates[0].files.filter((f) => f.path.endsWith(".js"))
  );
  const paths = ordered.map((f) => f.path);

  assert.ok(paths.indexOf("utils/helpers.js") < paths.indexOf("script.js"));
  assert.ok(paths.indexOf("components/dashboard.js") < paths.indexOf("script.js"));
  assert.equal(paths[paths.length - 1], "script.js");
});

test("buildLocalhostPreviewHtml produces zero local script/link tags and includes DOMContentLoaded guard", () => {
  const html = buildLocalhostPreviewHtml(templates[0].files);

  assert.equal(html.includes('src="script.js"'), false);
  assert.equal(html.includes('href="styles.css"'), false);
  assert.equal(html.includes("document.readyState !== 'loading'"), true);
  assert.equal(html.includes("function renderDashboard"), true);
  assert.equal(html.includes("Diversified Studio Sandbox"), true);
  assert.equal(html.includes('class="bg-slate-950'), true);
});
