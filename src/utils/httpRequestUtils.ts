export interface KeyValueItem {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export type HttpBodyType = "json" | "raw" | "none";

/**
 * Determines whether a target URL should be called directly as a same-origin API route
 * (e.g. `/api/health`) rather than routed through the external SSRF-guarded proxy.
 * Protocol-relative URLs (`//example.com`) always return false.
 */
export function isSameOriginApiUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  return false;
}

export function compileHttpHeaders(
  headers: KeyValueItem[],
  auth: {
    authType: "none" | "bearer" | "basic" | "apikey";
    bearerToken?: string;
    basicUser?: string;
    basicPass?: string;
    apiKeyHeader?: string;
    apiKeyValue?: string;
  }
): Record<string, string> {
  const compiled: Record<string, string> = {};
  headers
    .filter((h) => h.enabled && h.key.trim())
    .forEach((h) => {
      compiled[h.key.trim()] = h.value;
    });

  if (auth.authType === "bearer" && auth.bearerToken?.trim()) {
    compiled["Authorization"] = `Bearer ${auth.bearerToken.trim()}`;
  } else if (auth.authType === "basic" && (auth.basicUser || auth.basicPass)) {
    compiled["Authorization"] = `Basic ${btoa(`${auth.basicUser || ""}:${auth.basicPass || ""}`)}`;
  } else if (auth.authType === "apikey" && auth.apiKeyHeader?.trim() && auth.apiKeyValue?.trim()) {
    compiled[auth.apiKeyHeader.trim()] = auth.apiKeyValue.trim();
  }

  return compiled;
}

export function parseHttpRequestBody(
  method: string,
  bodyContent: string,
  bodyType: HttpBodyType
): any {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(method.toUpperCase())) {
    return undefined;
  }
  if (bodyType === "none" || !bodyContent.trim()) {
    return undefined;
  }
  if (bodyType === "json") {
    try {
      return JSON.parse(bodyContent);
    } catch {
      return bodyContent;
    }
  }
  return bodyContent;
}
