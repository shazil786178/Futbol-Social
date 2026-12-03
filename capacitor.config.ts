import type { CapacitorConfig } from "@capacitor/cli";

/**
 * App id is a placeholder. Confirm com.futbolsocial.app before the first
 * store upload — it cannot be changed later on that listing.
 *
 * The shell loads the hosted site. Set CAPACITOR_SERVER_URL when you want a
 * preview or a local dev server instead of production.
 */
const serverUrl =
  process.env.CAPACITOR_SERVER_URL?.replace(/\/$/, "") ||
  "https://futbol-social.vercel.app";

const config: CapacitorConfig = {
  appId: "com.futbolsocial.app",
  appName: "Futbol Social",
  webDir: "native/www",
  server: {
    url: serverUrl,
    androidScheme: "https",
    allowNavigation: ["futbol-social.vercel.app", "*.supabase.co"],
  },
  android: {
    appendUserAgent: "FutbolSocialApp",
  },
  ios: {
    appendUserAgent: "FutbolSocialApp",
    contentInset: "automatic",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 800,
      backgroundColor: "#0a0f1a",
      showSpinner: false,
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
