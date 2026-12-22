import * as Clarity from "@microsoft/react-native-clarity";
import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import * as Updates from "expo-updates";
import { Platform } from "react-native";
import {
  ANALYTICS_OPT_OUT_KEY,
  clarityUserId,
  isClarityAvailable,
  parseOptOut,
  screenNameFor,
} from "./analytics";
import { env } from "./env";
import { IS_EXPO_GO } from "./expoRuntime";

// Único archivo que importa el SDK de Clarity. Todo es best-effort: la
// analítica nunca puede romper la app, así que cada llamada va protegida y en
// web, Expo Go o sin projectId no se hace nada.

/** Clarity puede usarse en este binario (plataforma + projectId), sin mirar el opt-out. */
export const CLARITY_AVAILABLE = isClarityAvailable({
  projectId: env.clarityProjectId,
  platform: Platform.OS,
  isExpoGo: IS_EXPO_GO,
});

let initialized = false;
let initializing: Promise<void> | null = null;
// Usuario de la sesión de la app. Se aplica también cuando Clarity arranca una
// sesión nueva, porque `initialize` es asíncrono y el login puede llegar antes.
let currentUserId: string | null = null;
// Entre `startNewSession` y su callback la sesión vieja sigue activa: si en ese
// hueco entra otro usuario, no hay que escribirle el id a la sesión anterior.
let newSessionPending = false;

const safely = (label: string, fn: () => unknown) => {
  try {
    const result = fn();
    if (result instanceof Promise) {
      result.catch((error) => {
        if (__DEV__) console.warn(`[clarity] ${label}`, error);
      });
    }
  } catch (error) {
    if (__DEV__) console.warn(`[clarity] ${label}`, error);
  }
};

const applyUserId = () => {
  if (currentUserId) safely("setCustomUserId", () => Clarity.setCustomUserId(currentUserId!));
};

const readOptOut = async (): Promise<boolean> => {
  try {
    return parseOptOut(await SecureStore.getItemAsync(ANALYTICS_OPT_OUT_KEY));
  } catch {
    // Si no se puede leer la preferencia, no grabamos: ante la duda, privacidad.
    return true;
  }
};

export const isAnalyticsEnabled = async (): Promise<boolean> =>
  CLARITY_AVAILABLE && !(await readOptOut());

/** Inicializa Clarity una sola vez, salvo que el usuario haya hecho opt-out. */
export const initClarity = (): Promise<void> => {
  if (!CLARITY_AVAILABLE || initialized) return Promise.resolve();
  if (initializing) return initializing;

  initializing = (async () => {
    if (await readOptOut()) return;
    safely("initialize", () => {
      Clarity.initialize(env.clarityProjectId!, {
        logLevel: __DEV__ ? Clarity.LogLevel.Verbose : Clarity.LogLevel.None,
      });
      initialized = true;
      Clarity.setOnSessionStartedCallback(() => {
        const version = Constants.expoConfig?.version;
        if (version) safely("setCustomTag", () => Clarity.setCustomTag("app_version", version));
        // `preview` usa el entorno production de EAS: sin esta etiqueta las
        // pruebas del equipo se mezclarían con las sesiones de Productores.
        const canal = Updates.channel || "desconocido";
        safely("setCustomTag", () => Clarity.setCustomTag("canal", canal));
        if (!newSessionPending) applyUserId();
      });
    });
  })().finally(() => {
    initializing = null;
  });

  return initializing;
};

export const trackScreen = (routeName: string | null | undefined) => {
  const name = screenNameFor(routeName);
  if (!initialized || !name) return;
  safely("setCurrentScreenName", () => Clarity.setCurrentScreenName(name));
};

/** Evento propio con nombre fijo (ver `ANALYTICS_EVENTS`); nunca datos. */
export const trackEvent = (name: string) => {
  if (!initialized) return;
  safely("sendCustomEvent", () => Clarity.sendCustomEvent(name));
};

/** Asocia la sesión al usuario logueado. Sólo el id: nunca email ni nombre. */
export const identify = (userId: string | null | undefined) => {
  currentUserId = clarityUserId(userId);
  if (initialized && !newSessionPending) applyUserId();
};

/**
 * Al cerrar sesión se arranca una sesión de Clarity nueva, para que lo que
 * haga el próximo usuario no quede grabado bajo el id del anterior.
 */
export const clearIdentity = () => {
  currentUserId = null;
  if (!initialized) return;
  newSessionPending = true;
  safely("startNewSession", () =>
    Clarity.startNewSession(() => {
      newSessionPending = false;
      applyUserId();
    }),
  );
};

/** Switch "Compartir datos de uso": persiste la preferencia y la aplica ya. */
export const setAnalyticsEnabled = async (enabled: boolean): Promise<void> => {
  if (!CLARITY_AVAILABLE) return;
  try {
    if (enabled) {
      await SecureStore.deleteItemAsync(ANALYTICS_OPT_OUT_KEY);
    } else {
      await SecureStore.setItemAsync(ANALYTICS_OPT_OUT_KEY, "true");
    }
  } catch (error) {
    if (__DEV__) console.warn("[clarity] guardar preferencia", error);
  }

  if (!enabled) {
    if (initialized) {
      safely("consent", () => Clarity.consent(false, false));
      safely("pause", () => Clarity.pause());
    }
    return;
  }

  if (!initialized) {
    await initClarity();
    applyUserId();
    return;
  }
  safely("consent", () => Clarity.consent(false, true));
  safely("resume", () => Clarity.resume());
};
