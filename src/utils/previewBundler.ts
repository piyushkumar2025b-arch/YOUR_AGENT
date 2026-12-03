import { VirtualFile } from "../types";

function isExternalAssetRef(ref: string): boolean {
  const trimmed = ref.trim().toLowerCase();
  return (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  );
}

/**
 * Strips workspace-local <script src="..."> and <link rel="stylesheet" href="..."> tags
 * from HTML markup so sandboxed `about:srcdoc` iframes never attempt blocked cross-origin
 * fetches against the host origin (e.g. http://localhost:3000/script.js).
 * External CDN tags (https://, http://, //) are preserved.
 */
export function stripLocalAssetTags(html: string): string {
  if (!html) return "";

  let out = html.replace(
    /<script\b([^>]*)\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))([^>]*)>\s*<\/script>/gi,
    (fullMatch, _pre, dq, sq, bare) => {
      const src = dq ?? sq ?? bare ?? "";
      return isExternalAssetRef(src) ? fullMatch : "";
    }
  );

  out = out.replace(
    /<link\b([^>]*)\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))([^>]*)\/?>/gi,
    (fullMatch, pre, dq, sq, bare, post) => {
      const attrs = `${pre} ${post}`.toLowerCase();
      if (!attrs.includes("stylesheet") && !attrs.includes("modulepreload") && !attrs.includes("preload")) {
        return fullMatch;
      }
      const href = dq ?? sq ?? bare ?? "";
      return isExternalAssetRef(href) ? fullMatch : "";
    }
  );

  return out;
}

/**
 * Orders JS/TS workspace files so shared utilities and components load before
 * entry scripts (`script.js`, `main.*`, `index.*`, `App.*`).
 */
export function orderWorkspaceJsFiles(files: VirtualFile[]): VirtualFile[] {
  const rank = (path: string): number => {
    const lower = path.toLowerCase();
    const base = lower.split("/").pop() || lower;
    if (lower.includes("util") || lower.includes("helper") || lower.includes("lib/") || lower.includes("config")) {
      return 0;
    }
    if (lower.includes("data/") || lower.includes("store")) {
      return 1;
    }
    if (lower.includes("component")) {
      return 2;
    }
    if (/^(script|main|index|app)\.(js|jsx|ts|tsx)$/.test(base)) {
      return 4;
    }
    return 3;
  };

  return [...files].sort((a, b) => rank(a.path) - rank(b.path));
}

function findMatchingJsonContent(importPath: string, files: VirtualFile[]): string | null {
  const cleanTarget = importPath.replace(/^(\.\.?\/)+/, "").toLowerCase();
  const baseTarget = cleanTarget.split("/").pop() || cleanTarget;

  const jsonFiles = files.filter((f) => f.path.toLowerCase().endsWith(".json"));
  const exact = jsonFiles.find((f) => f.path.toLowerCase() === cleanTarget || f.path.toLowerCase().endsWith(`/${cleanTarget}`));
  const byName = exact || jsonFiles.find((f) => (f.path.toLowerCase().split("/").pop() || "") === baseTarget);
  if (!byName) return null;

  try {
    const parsed = JSON.parse(byName.content);
    return JSON.stringify(parsed);
  } catch {
    return "{}";
  }
}

/**
 * Rewrites ES module imports/exports so multi-file JavaScript, JSX, and TypeScript
 * workspace snippets execute cleanly inside the browser Babel sandbox.
 */
export function transformCodeForBrowser(code: string, files: VirtualFile[] = []): string {
  let cleaned = code || "";

  // Strip TypeScript type-only imports
  cleaned = cleaned.replace(/import\s+type\s+[\s\S]*?from\s*["'][^"']+["'];?/g, "");

  // Inline local JSON module imports (with optional `assert { type: 'json' }` or `with { type: 'json' }`)
  cleaned = cleaned.replace(
    /import\s+([A-Za-z_$][A-Za-z0-9_$]*)\s+from\s*["']([^"']+\.json)["'](?:\s*(?:assert|with)\s*\{[^}]*\})?\s*;?/gi,
    (_m, varName, jsonPath) => {
      const resolved = findMatchingJsonContent(jsonPath, files) ?? "{}";
      return `const ${varName} = ${resolved};`;
    }
  );

  // Rewrite React imports for UMD runtime
  cleaned = cleaned.replace(
    /import\s+React\s*,\s*\{([^}]+)\}\s*from\s*["']react["'];?/g,
    "const {$1} = React;"
  );
  cleaned = cleaned.replace(/import\s*\{([^}]+)\}\s*from\s*["']react["'];?/g, "const {$1} = React;");
  cleaned = cleaned.replace(/import\s+React\s+from\s*["']react["'];?/g, "const React = window.React;");

  // Shim lucide-react icons via Lucide UMD data attributes
  cleaned = cleaned.replace(/import\s*\{([^}]+)\}\s*from\s*["']lucide-react["'];?/g, (_match, icons) => {
    const iconList = icons
      .split(",")
      .map((i: string) => i.trim().split(/\s+as\s+/).pop()?.trim() || "")
      .filter(Boolean);
    return iconList
      .map(
        (iconName: string) =>
          `const ${iconName} = (props) => React.createElement('span', { className: 'inline-flex items-center justify-center ' + ((props && props.className) || '') }, React.createElement('i', { 'data-lucide': '${iconName.toLowerCase()}' }));`
      )
      .join("\n");
  });

  // Shim Framer Motion / Motion imports
  cleaned = cleaned.replace(
    /import\s*\{([^}]+)\}\s*from\s*["'](?:motion\/react|framer-motion)["'];?/g,
    "const { motion, AnimatePresence } = window.Motion || { motion: { div: 'div', button: 'button', span: 'span', section: 'section' }, AnimatePresence: ({children}) => children };"
  );

  // Strip remaining static ES imports (both single-line and multi-line) and bare side-effect imports
  cleaned = cleaned.replace(
    /import\s+[\s\S]*?\s+from\s*["'][^"']+["'](?:\s*(?:assert|with)\s*\{[^}]*\})?\s*;?/g,
    ""
  );
  cleaned = cleaned.replace(/import\s+["'][^"']+["']\s*;?/g, "");

  // Rewrite ES exports for shared script scope
  cleaned = cleaned.replace(/export\s+default\s+async\s+function\s+([A-Za-z0-9_$]+)/g, "async function $1\nwindow.App = $1;");
  cleaned = cleaned.replace(/export\s+default\s+function\s+([A-Za-z0-9_$]+)/g, "function $1\nwindow.App = $1;");
  cleaned = cleaned.replace(/export\s+default\s+([A-Za-z0-9_$]+)\s*;?/g, "window.App = $1;");
  cleaned = cleaned.replace(/export\s+\{[^}]*\}\s*;?/g, "");
  cleaned = cleaned.replace(/export\s+(const|let|var|async\s+function|function|class|interface|type)\s+/g, "$1 ");

  // Prevent nested </script> literals from prematurely terminating the container tag
  cleaned = cleaned.replace(/<\/script>/gi, "<\\/script>");

  return cleaned;
}

/**
 * Generates the complete sandboxed HTML document for UniversalPreview's localhost iframe.
 */
export function buildLocalhostPreviewHtml(files: VirtualFile[]): string {
  const htmlFile = files.find(
    (f) => f.path.toLowerCase().endsWith(".html") || f.path.toLowerCase() === "index.html"
  );
  const cssFiles = files.filter((f) => f.path.toLowerCase().endsWith(".css"));
  const jsFiles = orderWorkspaceJsFiles(
    files.filter(
      (f) =>
        f.path.toLowerCase().endsWith(".js") ||
        f.path.toLowerCase().endsWith(".jsx") ||
        f.path.toLowerCase().endsWith(".ts") ||
        f.path.toLowerCase().endsWith(".tsx")
    )
  );

  const combinedCSS = cssFiles
    .map((f) => `/* File: ${f.path} */\n${f.content.replace(/<\/style>/gi, "<\\/style>")}`)
    .join("\n\n");

  const combinedJS = jsFiles
    .map((f) => `// File: ${f.path}\n${transformCodeForBrowser(f.content, files)}`)
    .join("\n\n");

  let bodyContent = "";
  let bodyClass = "";
  if (htmlFile) {
    bodyContent = htmlFile.content;
    const bodyTagMatch = bodyContent.match(/<body([^>]*)>/i);
    if (bodyTagMatch) {
      const classAttrMatch = bodyTagMatch[1].match(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      if (classAttrMatch) {
        bodyClass = (classAttrMatch[1] ?? classAttrMatch[2] ?? "").replace(/["<>]/g, "").trim();
      }
    }
    if (/<body\b/i.test(bodyContent)) {
      const bodyMatch = bodyContent.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
      if (bodyMatch) {
        bodyContent = bodyMatch[1];
      }
    }
    bodyContent = stripLocalAssetTags(bodyContent);
  } else {
    bodyContent = `
      <div id="root"></div>
      <div id="app"></div>
    `;
  }

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Localhost 3000 Universal Runtime</title>

  <!-- 1. TAILWIND CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>

  <!-- 2. REACT & REACT-DOM 18 CDNs -->
  <script src="https://unpkg.com/react@18/umd/react.development.js" crossorigin></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js" crossorigin></script>

  <!-- 3. BABEL STANDALONE (Transpiles JSX, TSX, ES6 live) -->
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>

  <!-- 4. THREE.JS 3D CANVAS LIBRARY -->
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>

  <!-- 5. CHART.JS & CANVAS-CONFETTI & AXIOS -->
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/axios/dist/axios.min.js"></script>

  <!-- 6. LUCIDE ICONS UMD -->
  <script src="https://unpkg.com/lucide@latest"></script>

  <style>
    html, body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      margin: 0;
      padding: 0;
      min-height: 100vh;
    }
    ${combinedCSS}
  </style>

  <script>
    // Intercept console logs and postMessage to parent IDE
    (function() {
      const origLog = console.log;
      const origWarn = console.warn;
      const origError = console.error;
      const origInfo = console.info;

      function sendLog(type, args) {
        try {
          const msg = Array.from(args).map(a => typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a)).join(' ');
          window.parent.postMessage({
            source: 'workspace-iframe-console',
            logType: type,
            message: msg
          }, '*');
        } catch(e) {}
      }

      console.log = function(...args) { origLog.apply(console, args); sendLog('log', args); };
      console.warn = function(...args) { origWarn.apply(console, args); sendLog('warn', args); };
      console.error = function(...args) { origError.apply(console, args); sendLog('error', args); };
      console.info = function(...args) { origInfo.apply(console, args); sendLog('info', args); };

      window.onerror = function(msg, url, line) {
        sendLog('error', ['Uncaught Error:', msg, 'at line', line]);
      };

      // Ensure DOMContentLoaded callbacks inside deferred Babel blocks still fire when document is already interactive/complete
      const origDocAddEventListener = document.addEventListener.bind(document);
      document.addEventListener = function(type, listener, options) {
        if (type === 'DOMContentLoaded' && document.readyState !== 'loading' && typeof listener === 'function') {
          setTimeout(function() {
            try { listener.call(document, new Event('DOMContentLoaded')); } catch (err) { console.error(err); }
          }, 0);
          return;
        }
        return origDocAddEventListener(type, listener, options);
      };
    })();
  </script>
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ""}>
  ${bodyContent}

  <!-- Injected Multi-File Workspace Engine -->
  <script type="text/babel" data-presets="react,typescript">
    try {
      ${combinedJS}

      // Auto-mount React component if defined
      if (window.App && typeof window.App === 'function') {
        const rootEl = document.getElementById('root') || document.getElementById('app') || document.body;
        if (rootEl && window.ReactDOM && window.ReactDOM.createRoot) {
          window.ReactDOM.createRoot(rootEl).render(React.createElement(window.App));
        }
      }

      // Auto initialize Lucide icons
      if (window.lucide) {
        window.lucide.createIcons();
      }
    } catch(err) {
      const errMsg = (err && err.message) || String(err);
      console.warn("Workspace Execution Error:", errMsg);
      const rootEl = document.getElementById('root') || document.body;
      const errBox = document.createElement('div');
      errBox.style.padding = '16px';
      errBox.style.margin = '16px';
      errBox.style.background = '#fef2f2';
      errBox.style.border = '1px solid #fca5a5';
      errBox.style.borderRadius = '12px';
      errBox.style.color = '#991b1b';
      errBox.style.fontFamily = 'monospace';
      errBox.style.fontSize = '12px';
      errBox.textContent = '';
      const strongEl = document.createElement('strong');
      strongEl.textContent = 'Runtime Render Exception:';
      const preEl = document.createElement('pre');
      preEl.style.whiteSpace = 'pre-wrap';
      preEl.style.marginTop = '6px';
      preEl.textContent = errMsg;
      errBox.appendChild(strongEl);
      errBox.appendChild(preEl);
      rootEl.prepend(errBox);
    }
  </script>
</body>
</html>
  `;
}
