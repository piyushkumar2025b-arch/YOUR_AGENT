import test from "node:test";
import assert from "node:assert/strict";
import { ensureSessionToken, getAuthHeaders, setAuthToken } from "./apiAuth.ts";

test("ensureSessionToken clears inFlightSessionPromise after /api/auth/me succeeds so subsequent logins acquire fresh tokens", async () => {
  const originalFetch = globalThis.fetch;
  let meCallCount = 0;

  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/api/auth/me")) {
      meCallCount++;
      return new Response(
        JSON.stringify({ authenticated: true, token: `token.usr_${meCallCount}.sig` }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response(JSON.stringify({ error: "Unexpected fetch" }), { status: 500 });
  }) as typeof fetch;

  try {
    setAuthToken("");
    const first = await ensureSessionToken();
    assert.equal(first, "token.usr_1.sig");

    // Simulate logout or 401 token clear
    setAuthToken("");
    const second = await ensureSessionToken();
    assert.equal(second, "token.usr_2.sig");
    assert.equal(meCallCount, 2);
  } finally {
    setAuthToken("");
    globalThis.fetch = originalFetch;
  }
});

test("getAuthHeaders sets session headers and prioritizes user OpenRouter key in Authorization", () => {
  setAuthToken("token.usr_guest_1.sig");
  const guestHeaders = getAuthHeaders();
  assert.equal(guestHeaders["X-Session-Id"], "token.usr_guest_1.sig");
  assert.equal(guestHeaders["Authorization"], "Bearer token.usr_guest_1.sig");

  const customHeaders = getAuthHeaders("sk-or-v1-test123");
  assert.equal(customHeaders["Authorization"], "Bearer sk-or-v1-test123");
  assert.equal(customHeaders["X-OpenRouter-Key"], "sk-or-v1-test123");
  assert.equal(customHeaders["X-Session-Id"], "token.usr_guest_1.sig");
  setAuthToken("");
});
