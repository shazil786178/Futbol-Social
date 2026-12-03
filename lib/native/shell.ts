/** Capacitor appends this token. `?shell=native` lets us preview the store rules in a browser. */
export const NATIVE_UA_TOKEN = "FutbolSocialApp";

export function isNativeShell(userAgent: string | null, shellParam?: string | null) {
  if (shellParam === "native") return true;
  return (userAgent ?? "").includes(NATIVE_UA_TOKEN);
}
