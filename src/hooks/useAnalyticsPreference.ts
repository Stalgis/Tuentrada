import { useCallback, useEffect, useRef, useState } from "react";
import { CLARITY_AVAILABLE, isAnalyticsEnabled, setAnalyticsEnabled } from "../lib/clarity";

export type AnalyticsPreference = {
  /** Si hay analítica en este build. Sin ella no se muestra el switch. */
  available: boolean;
  /** `null` mientras se lee la preferencia guardada. */
  enabled: boolean | null;
  setEnabled: (enabled: boolean) => void;
};

/** Switch "Compartir datos de uso" de Perfil. */
export const useAnalyticsPreference = (): AnalyticsPreference => {
  const [enabled, setEnabledState] = useState<boolean | null>(null);
  // Si el usuario toca el switch antes de que termine la lectura inicial, la
  // lectura no tiene que pisar lo que eligió.
  const touchedRef = useRef(false);

  useEffect(() => {
    if (!CLARITY_AVAILABLE) return;
    let active = true;
    isAnalyticsEnabled().then((value) => {
      if (active && !touchedRef.current) setEnabledState(value);
    });
    return () => {
      active = false;
    };
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    touchedRef.current = true;
    setEnabledState(next);
    setAnalyticsEnabled(next);
  }, []);

  return { available: CLARITY_AVAILABLE, enabled, setEnabled };
};
