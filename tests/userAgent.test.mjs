import assert from "node:assert/strict";
import test from "node:test";
import { buildUserAgent, withUserAgent } from "../src/lib/userAgent.ts";

test("arma el token fijo + versión real + plataforma", () => {
  assert.equal(buildUserAgent("1.3.1", "ios"), "TuEntradaApp/1.3.1 (iOS)");
  assert.equal(buildUserAgent("1.3.1", "android"), "TuEntradaApp/1.3.1 (Android)");
});

test("plataforma desconocida se usa tal cual", () => {
  assert.equal(buildUserAgent("1.3.1", "windows"), "TuEntradaApp/1.3.1 (windows)");
});

test("sin versión cae a un placeholder, nunca al build de iOS", () => {
  for (const version of [null, undefined, "", "   "]) {
    assert.equal(
      buildUserAgent(version, "ios"),
      "TuEntradaApp/0.0.0 (iOS)",
      `version ${String(version)}`,
    );
  }
});

test("inyecta el User-Agent conservando los headers del caller", () => {
  const init = withUserAgent(
    { method: "POST", headers: { Authorization: "Bearer x", "x-api-key": "k" } },
    "TuEntradaApp/1.3.1 (iOS)",
  );
  const headers = new Headers(init.headers);
  assert.equal(headers.get("User-Agent"), "TuEntradaApp/1.3.1 (iOS)");
  assert.equal(headers.get("Authorization"), "Bearer x");
  assert.equal(headers.get("x-api-key"), "k");
  assert.equal(init.method, "POST");
});

test("no pisa un User-Agent que el caller ya haya puesto", () => {
  const init = withUserAgent(
    { headers: { "User-Agent": "Custom/9.9" } },
    "TuEntradaApp/1.3.1 (iOS)",
  );
  const headers = new Headers(init.headers);
  assert.equal(headers.get("User-Agent"), "Custom/9.9");
});
