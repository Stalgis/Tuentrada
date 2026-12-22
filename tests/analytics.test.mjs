import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  ANALYTICS_EVENTS,
  SCREEN_LABELS,
  clarityUserId,
  isClarityAvailable,
  loginFailureCategory,
  parseOptOut,
  screenNameFor,
  shouldEnableClarity,
} from "../src/lib/analytics.ts";

const base = { projectId: "abc123", platform: "ios", isExpoGo: false, optedOut: false };

test("se activa en iOS y Android con projectId y sin opt-out", () => {
  assert.equal(shouldEnableClarity(base), true);
  assert.equal(shouldEnableClarity({ ...base, platform: "android" }), true);
});

test("no se activa en web ni en plataformas sin SDK", () => {
  assert.equal(shouldEnableClarity({ ...base, platform: "web" }), false);
  assert.equal(shouldEnableClarity({ ...base, platform: "windows" }), false);
});

test("no se activa en Expo Go", () => {
  assert.equal(shouldEnableClarity({ ...base, isExpoGo: true }), false);
});

test("sin projectId queda apagado", () => {
  for (const projectId of [undefined, null, "", "   "]) {
    assert.equal(shouldEnableClarity({ ...base, projectId }), false, String(projectId));
  }
});

test("el opt-out apaga Clarity pero no cambia la disponibilidad", () => {
  const gate = { ...base, optedOut: true };
  assert.equal(shouldEnableClarity(gate), false);
  assert.equal(isClarityAvailable(gate), true);
});

test("sólo 'true' guardado es opt-out: sin valor = activado por defecto", () => {
  assert.equal(parseOptOut("true"), true);
  for (const raw of [null, undefined, "", "false", "TRUE", "1"]) {
    assert.equal(parseOptOut(raw), false, String(raw));
  }
});

test("el nombre de pantalla ignora espacios y vacíos", () => {
  assert.equal(screenNameFor(" Dashboard "), "Operación");
  assert.equal(screenNameFor(""), null);
  assert.equal(screenNameFor(undefined), null);
});

test("customUserId válido entre 1 y 255 caracteres", () => {
  assert.equal(clarityUserId("42"), "42");
  assert.equal(clarityUserId(" 42 "), "42");
  assert.equal(clarityUserId("x".repeat(255)), "x".repeat(255));
  assert.equal(clarityUserId("x".repeat(256)), null);
  assert.equal(clarityUserId(""), null);
  assert.equal(clarityUserId(undefined), null);
});

test("las pantallas salen con el nombre que ve el Productor", () => {
  assert.equal(screenNameFor("Venue"), "Pagos");
  assert.equal(screenNameFor("Dashboard"), "Operación");
  assert.equal(screenNameFor("Analytics"), "Ventas");
  assert.equal(screenNameFor("EventDetail"), "Detalle de evento");
});

test("una ruta sin traducir sale con su nombre interno", () => {
  assert.equal(screenNameFor("PantallaNueva"), "PantallaNueva");
});

test("toda ruta de RootNavigator tiene nombre para Clarity", () => {
  const source = readFileSync(
    new URL("../src/navigation/RootNavigator.tsx", import.meta.url),
    "utf8",
  );
  const routes = [...source.matchAll(/\.Screen\s+name="([^"]+)"|^\s+name="([^"]+)"/gm)]
    .map((m) => m[1] ?? m[2]);
  assert.ok(routes.length >= 10, `se encontraron sólo ${routes.length} rutas`);
  const missing = routes.filter((r) => !(r in SCREEN_LABELS));
  assert.deepEqual(missing, [], "agregar a SCREEN_LABELS en src/lib/analytics.ts");
});

test("los errores de login se agrupan sin mandar el mensaje", () => {
  const named = (name) => Object.assign(new Error("detalle privado"), { name });
  assert.equal(loginFailureCategory(named("AuthCredentialsError")), "credenciales");
  assert.equal(loginFailureCategory(named("PasswordManagedByProviderError")), "credenciales");
  assert.equal(loginFailureCategory(named("AuthServerError")), "servidor");
  assert.equal(loginFailureCategory(named("AuthResponseError")), "servidor");
  assert.equal(loginFailureCategory(new TypeError("Network request failed")), "red");
  assert.equal(loginFailureCategory(new Error("x")), "otro");
  assert.equal(loginFailureCategory("no es un error"), "otro");
});

test("nombres de eventos fijos", () => {
  assert.equal(ANALYTICS_EVENTS.loginOk, "login_ok");
  assert.equal(ANALYTICS_EVENTS.biometricFailed, "biometria_fallida");
  assert.equal(ANALYTICS_EVENTS.loginFailed("red"), "login_fallido_red");
});
