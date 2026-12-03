"use client";

import { useEffect } from "react";

/** Status bar, splash, and push registration. No-ops in a normal browser. */
export function NativeBridge() {
  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        const { Capacitor } = await import("@capacitor/core");
        if (!Capacitor.isNativePlatform() || cancelled) return;

        const { StatusBar, Style } = await import("@capacitor/status-bar");
        const { SplashScreen } = await import("@capacitor/splash-screen");
        await StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
        await StatusBar.setBackgroundColor({ color: "#0a0f1a" }).catch(() => undefined);
        await SplashScreen.hide().catch(() => undefined);

        const { PushNotifications } = await import("@capacitor/push-notifications");
        const perm = await PushNotifications.requestPermissions();
        if (perm.receive !== "granted") return;
        await PushNotifications.register();
        PushNotifications.addListener("registration", (token) => {
          void fetch("/api/devices/push", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: token.value, platform: Capacitor.getPlatform() }),
          }).catch(() => undefined);
        });
      } catch {
        /* Browser builds do not ship a native runtime. */
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
