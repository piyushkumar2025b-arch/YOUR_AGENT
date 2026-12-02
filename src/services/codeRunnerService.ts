import { fetchWithAuth } from "../utils/apiAuth";

export interface CodeExecutionRequest {
  filePath: string;
  code: string;
  language?: string;
  stdinParams?: string;
  apiKey?: string;
  selectedModel?: string;
  allowAiFallback?: boolean;
}

export interface CodeExecutionResponse {
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTimeMs: number;
  memoryUsageMb: string;
  runnerType: "local_node" | "local_python" | "sandbox_node" | "sandbox_python" | "sandbox_bash" | "openrouter_ai" | "ai_analysis" | "browser_eval" | "simulated_ai_analysis" | "sandbox_unavailable";
  isSimulated?: boolean;
  modelUsed?: string;
  explanation?: string;
}

/**
 * Detect language from file path or extension
 */
export function detectLanguageFromPath(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase() || "";
  switch (ext) {
    case "js":
    case "mjs":
    case "cjs":
      return "javascript";
    case "ts":
    case "tsx":
      return "typescript";
    case "py":
    case "pyw":
      return "python";
    case "cpp":
    case "cc":
    case "cxx":
    case "h":
    case "hpp":
      return "cpp";
    case "c":
      return "c";
    case "java":
      return "java";
    case "go":
      return "go";
    case "rs":
      return "rust";
    case "php":
      return "php";
    case "rb":
      return "ruby";
    case "sh":
    case "bash":
    case "zsh":
      return "bash";
    case "sql":
      return "sql";
    case "html":
    case "htm":
      return "html";
    case "css":
      return "css";
    case "json":
      return "json";
    case "cs":
      return "csharp";
    case "kt":
      return "kotlin";
    case "swift":
      return "swift";
    case "r":
      return "r";
    case "dart":
      return "dart";
    default:
      return ext || "plaintext";
  }
}

/**
 * Execute any code file. Uses server-side Linux namespace sandbox for Node/TS/Python/Shell;
 * when allowAiFallback is explicitly enabled by the user (e.g. in AI Runner), falls back to
 * OpenRouter/Gemini analysis for compiled/external languages (C++, Java, Go, Rust, etc.).
 */
export async function executeCodeFile(req: CodeExecutionRequest): Promise<CodeExecutionResponse> {
  const language = req.language || detectLanguageFromPath(req.filePath);
  const startTime = performance.now();

  try {
    const res = await fetchWithAuth(
      "/api/exec-code",
      {
        method: "POST",
        body: JSON.stringify({
          filePath: req.filePath,
          code: req.code,
          language,
          stdinParams: req.stdinParams || "",
          model: req.selectedModel || "google/gemini-2.5-flash",
          allowAiFallback: Boolean(req.allowAiFallback)
        })
      },
      req.apiKey
    );

    if (res.ok) {
      const data: CodeExecutionResponse = await res.json();
      return data;
    }

    const errData = await res.json().catch(() => null);
    if (res.status < 500 || !["javascript", "typescript"].includes(language)) {
      return {
        stdout: "",
        stderr: errData?.error || `Execution failed with HTTP status ${res.status}.`,
        exitCode: 1,
        executionTimeMs: Math.round(performance.now() - startTime),
        memoryUsageMb: "0 MB",
        runnerType: errData?.runnerType || "local_node",
        isSimulated: false,
        explanation: errData?.error || "Execution failed."
      };
    }
  } catch (err: any) {
    if (!["javascript", "typescript"].includes(language)) {
      return {
        stdout: "",
        stderr: `Execution error: ${err?.message || "Failed to reach execution service."}`,
        exitCode: 1,
        executionTimeMs: Math.round(performance.now() - startTime),
        memoryUsageMb: "0 MB",
        runnerType: "local_node",
        isSimulated: false,
        explanation: err?.message || "Execution service error."
      };
    }
  }

  // Step 3: Browser fallback for JS/TS using a sandboxed Web Worker with 5s hard timeout
  if (["javascript", "typescript"].includes(language)) {
    return new Promise((resolve) => {
      let resolved = false;
      const workerCode = `
        // Sandbox: disable network & script loading APIs to prevent exfiltration
      self.fetch = undefined;
      self.XMLHttpRequest = undefined;
      self.WebSocket = undefined;
      self.EventSource = undefined;
      self.importScripts = undefined;

      self.onmessage = function(e) {
          const { code, filePath, stdinParams } = e.data;
          const outputLogs = [];
          const customConsole = {
            log: function(...args) { outputLogs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')); },
            error: function(...args) { outputLogs.push('ERROR: ' + args.join(' ')); },
            warn: function(...args) { outputLogs.push('WARN: ' + args.join(' ')); }
          };
          try {
            const runner = new Function('console', 'process', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', code);
            runner(customConsole, { env: {}, argv: [filePath, ...(stdinParams ? stdinParams.split(' ') : [])] }, undefined, undefined, undefined, undefined, undefined);
            self.postMessage({ success: true, logs: outputLogs });
          } catch (err) {
            self.postMessage({ success: false, error: err && err.message ? err.message : String(err) });
          }
        };
      `;

      let worker: Worker | null = null;
      try {
        const blob = new Blob([workerCode], { type: "application/javascript" });
        const workerUrl = URL.createObjectURL(blob);
        worker = new Worker(workerUrl);

        const timer = setTimeout(() => {
          if (!resolved) {
            resolved = true;
            if (worker) {
              worker.terminate();
              URL.revokeObjectURL(workerUrl);
            }
            resolve({
              stdout: "",
              stderr: "Execution timed out (5s limit exceeded). Infinite loop or heavy computation detected.",
              exitCode: 124,
              executionTimeMs: 5000,
              memoryUsageMb: "8.2 MB",
              runnerType: "browser_eval",
              explanation: "Worker terminated due to execution timeout."
            });
          }
        }, 5000);

        worker.onmessage = (e) => {
          if (resolved) return;
          resolved = true;
          clearTimeout(timer);
          if (worker) {
            worker.terminate();
            URL.revokeObjectURL(workerUrl);
          }
          if (e.data.success) {
            resolve({
              stdout: e.data.logs.join("\n") || "Code executed cleanly with no console output.",
              stderr: "",
              exitCode: 0,
              executionTimeMs: Math.round(performance.now() - startTime),
              memoryUsageMb: "8.2 MB",
              runnerType: "browser_eval",
              explanation: "Executed locally in browser Web Worker (client preview environment - non-isolated OS sandbox)."
            });
          } else {
            resolve({
              stdout: "",
              stderr: e.data.error || "JavaScript execution error",
              exitCode: 1,
              executionTimeMs: Math.round(performance.now() - startTime),
              memoryUsageMb: "8.2 MB",
              runnerType: "browser_eval",
              explanation: "Runtime error encountered during evaluation."
            });
          }
        };

        worker.onerror = (err) => {
          if (resolved) return;
          resolved = true;
          clearTimeout(timer);
          if (worker) {
            worker.terminate();
            URL.revokeObjectURL(workerUrl);
          }
          resolve({
            stdout: "",
            stderr: err.message || "Worker runtime error",
            exitCode: 1,
            executionTimeMs: Math.round(performance.now() - startTime),
            memoryUsageMb: "8.2 MB",
            runnerType: "browser_eval",
            explanation: "Worker runtime error."
          });
        };

        worker.postMessage({
          code: req.code,
          filePath: req.filePath,
          stdinParams: req.stdinParams
        });
      } catch (workerErr: any) {
        resolve({
          stdout: "",
          stderr: workerErr.message || "Unable to spawn execution worker",
          exitCode: 1,
          executionTimeMs: Math.round(performance.now() - startTime),
          memoryUsageMb: "8.2 MB",
          runnerType: "browser_eval",
          explanation: "Worker initialization failed."
        });
      }
    });
  }

  return {
    stdout: "No native compiler available for this language in browser environment.",
    stderr: "[Notice: Simulated / AI Analysis — Code was not executed on a native runtime.]",
    exitCode: 0,
    executionTimeMs: Math.round(performance.now() - startTime),
    memoryUsageMb: "12.0 MB",
    runnerType: "simulated_ai_analysis",
    isSimulated: true,
    modelUsed: req.selectedModel || "google/gemini-2.5-flash",
    explanation: `[SIMULATED / AI ANALYSIS] Execution of ${req.filePath} analyzed via AI model.`
  };
}
