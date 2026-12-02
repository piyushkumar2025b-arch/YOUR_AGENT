import test from "node:test";
import assert from "node:assert/strict";
import {
  isSameOriginApiUrl,
  compileHttpHeaders,
  parseHttpRequestBody
} from "./httpRequestUtils";

test("isSameOriginApiUrl identifies relative endpoints and rejects external/protocol-relative URLs", () => {
  assert.equal(isSameOriginApiUrl("/api/health"), true);
  assert.equal(isSameOriginApiUrl("  /api/jokes/random?category=dad  "), true);
  assert.equal(isSameOriginApiUrl("//evil.com/steal"), false);
  assert.equal(isSameOriginApiUrl("https://jsonplaceholder.typicode.com/users"), false);
  assert.equal(isSameOriginApiUrl("http://127.0.0.1:3000/api/health"), false);
  assert.equal(isSameOriginApiUrl(""), false);
});

test("compileHttpHeaders merges enabled headers and bearer/apikey auth cleanly", () => {
  const headers = [
    { id: "1", key: "Accept", value: "application/json", enabled: true },
    { id: "2", key: "X-Disabled", value: "ignored", enabled: false }
  ];

  const bearer = compileHttpHeaders(headers, { authType: "bearer", bearerToken: "tok123" });
  assert.deepEqual(bearer, { Accept: "application/json", Authorization: "Bearer tok123" });

  const apikey = compileHttpHeaders(headers, {
    authType: "apikey",
    apiKeyHeader: "x-api-key",
    apiKeyValue: "secret"
  });
  assert.deepEqual(apikey, { Accept: "application/json", "x-api-key": "secret" });
});

test("parseHttpRequestBody skips body on GET/none and parses JSON on POST", () => {
  assert.equal(parseHttpRequestBody("GET", '{"a":1}', "json"), undefined);
  assert.equal(parseHttpRequestBody("POST", '{"a":1}', "none"), undefined);
  assert.deepEqual(parseHttpRequestBody("POST", '{"a":1}', "json"), { a: 1 });
  assert.equal(parseHttpRequestBody("POST", "plain text", "raw"), "plain text");
});
