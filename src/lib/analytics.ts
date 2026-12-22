// Reglas de la analítica de uso (Microsoft Clarity), sin imports nativos para
// poder testearlas en node. El SDK sólo se toca desde `clarity.ts`.

/** Plataformas donde existe el SDK nativo de Clarity. En web es otro producto. */
const SUPPORTED_PLATFORMS = new Set(["ios", "android"]);

export type ClarityGate = {
  projectId: string | null | undefined;
  platform: string;
  /** En Expo Go no hay código nativo propio: el SDK no corre. */
  isExpoGo: boolean;
  /** El usuario apagó "Compartir datos de uso" en Perfil. */
  optedOut: boolean;
};

/** Si la plataforma y la configuración permiten usar Clarity, opt-out aparte. */
export const isClarityAvailable = ({
  projectId,
  platform,
  isExpoGo,
}: Omit<ClarityGate, "optedOut">): boolean =>
  Boolean(projectId?.trim()) && SUPPORTED_PLATFORMS.has(platform) && !isExpoGo;

export const shouldEnableClarity = (gate: ClarityGate): boolean =>
  isClarityAvailable(gate) && !gate.optedOut;

// Clave en SecureStore. Se guarda el opt-out (y no el opt-in) para que la
// ausencia del valor —instalación nueva— signifique "activado por defecto".
export const ANALYTICS_OPT_OUT_KEY = "analytics_opt_out";

/** Sólo el valor exacto que escribimos cuenta como opt-out; lo demás, no. */
export const parseOptOut = (raw: string | null | undefined): boolean =>
  raw === "true";

// Nombre que ve el Productor para cada ruta de `RootNavigator`. Clarity muestra
// estos y no los internos: "Venue" es en realidad la pestaña Pagos, y quien
// mire las grabaciones tiene que reconocer la pantalla sin leer el código.
export const SCREEN_LABELS: Readonly<Record<string, string>> = {
  Login: "Login",
  Dashboard: "Operación",
  Events: "Eventos",
  EventsList: "Eventos",
  Analytics: "Ventas",
  Venue: "Pagos",
  Tabs: "Operación",
  ExecutiveDashboard: "Dashboard ejecutivo",
  Profile: "Perfil",
  EventDetail: "Detalle de evento",
  FunctionDetail: "Detalle de función",
  SalesHistory: "Historial de ventas",
};

/**
 * Nombre de pantalla para Clarity: el que ve el Productor, a partir sólo del
 * nombre de la ruta, nunca de sus `params`, así ningún id de evento o función
 * termina en el panel. Una ruta nueva sin traducir sale con su nombre interno
 * (mejor eso que perderla); el test de cobertura avisa que falta.
 */
export const screenNameFor = (
  routeName: string | null | undefined,
): string | null => {
  const name = routeName?.trim();
  if (!name) return null;
  return SCREEN_LABELS[name] ?? name;
};

// Eventos propios de Clarity. Son los únicos: responden dónde se traba el
// login, que las grabaciones no muestran (el diálogo biométrico es del sistema
// operativo). Nombres fijos y sin mensajes de error, para no mandar datos.
export type LoginFailureCategory = "credenciales" | "servidor" | "red" | "otro";

export const ANALYTICS_EVENTS = {
  loginOk: "login_ok",
  biometricFailed: "biometria_fallida",
  loginFailed: (category: LoginFailureCategory) => `login_fallido_${category}`,
} as const;

/**
 * Agrupa un error de login por su `name`, sin importar las clases: así este
 * módulo no arrastra `authApi` (que usa fetch y env) a los tests.
 */
export const loginFailureCategory = (error: unknown): LoginFailureCategory => {
  const name = error instanceof Error ? error.name : "";
  switch (name) {
    case "AuthCredentialsError":
    case "PasswordManagedByProviderError":
      return "credenciales";
    case "AuthServerError":
    case "AuthResponseError":
      return "servidor";
    // fetch de React Native rechaza con TypeError cuando no hay red.
    case "TypeError":
      return "red";
    default:
      return "otro";
  }
};

// Clarity acepta un customUserId de 1 a 255 caracteres; fuera de eso lo
// rechaza. Validamos antes en vez de mandar algo que se descarte en silencio.
const MAX_CUSTOM_USER_ID = 255;

export const clarityUserId = (id: string | null | undefined): string | null => {
  const value = id?.trim();
  if (!value || value.length > MAX_CUSTOM_USER_ID) return null;
  return value;
};
