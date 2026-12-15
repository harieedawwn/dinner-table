import { useCallback, useEffect, useRef } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

export interface PwaUpdateState {
  needRefresh: boolean;
  applyUpdate: () => Promise<void>;
}

/**
 * Registers the PWA Service Worker with `updateViaCache: 'none'`,
 * re-checks for updates whenever `document.visibilityState === 'visible'` (for iOS Safari PWA),
 * and exposes `{ needRefresh, applyUpdate }` for a non-disruptive 1-tap update button.
 */
export function usePwaUpdate(): PwaUpdateState {
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW(swUrl, initialRegistration) {
      if (initialRegistration) {
        registrationRef.current = initialRegistration;
      }

      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        navigator.serviceWorker
          .register(swUrl, {
            scope: import.meta.env.BASE_URL,
            updateViaCache: "none",
          })
          .then((reg) => {
            registrationRef.current = reg;
          })
          .catch(() => {
            // Keep existing registration if re-applying updateViaCache fails
          });
      }
    },
  });

  useEffect(() => {
    if (typeof document === "undefined") return;

    const checkUpdateOnVisible = () => {
      if (document.visibilityState === "visible") {
        void registrationRef.current?.update().catch(() => {
          // Ignore transient offline errors when checking for SW updates
        });
      }
    };

    document.addEventListener("visibilitychange", checkUpdateOnVisible);
    return () => {
      document.removeEventListener("visibilitychange", checkUpdateOnVisible);
    };
  }, []);

  const applyUpdate = useCallback(async () => {
    await updateServiceWorker(true);
  }, [updateServiceWorker]);

  return {
    needRefresh,
    applyUpdate,
  };
}
