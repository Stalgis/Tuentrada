// User-Agent propio para que backend identifique la app sin ambigüedad.
// iOS, si no lo definimos, manda algo como `Tuentrada/6 CFNetwork/... Darwin/...`:
// el `6` es el build interno de Apple (no la versión) y CFNetwork/Darwin cambian
// por dispositivo, así que backend ve mil variantes y no puede escribir una regla.
// Mandamos un token fijo + la versión real de la app + la plataforma.

const PLATFORM_LABEL: Record<string, string> = {
  ios: "iOS",
  android: "Android",
  web: "Web",
};

export const buildUserAgent = (
  version: string | null | undefined,
  platform: string,
): string => {
  const safeVersion = version?.trim() ? version.trim() : "0.0.0";
  const label = PLATFORM_LABEL[platform] ?? platform;
  return `TuEntradaApp/${safeVersion} (${label})`;
};

// Añade el User-Agent sin pisar uno que el caller ya haya puesto explícitamente.
// `Headers` normaliza object / Headers / array de tuplas (los callers de hoy pasan
// un objeto plano con Authorization, x-api-key, etc.; el merge los conserva).
export const withUserAgent = (
  init: RequestInit,
  userAgent: string,
): RequestInit => {
  const headers = new Headers(init.headers);
  if (!headers.has("User-Agent")) headers.set("User-Agent", userAgent);
  return { ...init, headers };
};
