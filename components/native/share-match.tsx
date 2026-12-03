"use client";

import { absoluteUrl } from "@/lib/seo/site";

export function ShareMatch({ title, path }: { title: string; path: string }) {
  const url = absoluteUrl(path);

  async function share() {
    const payload = { title, text: `${title} on Futbol Social`, url };
    try {
      const { Capacitor } = await import("@capacitor/core");
      if (Capacitor.isNativePlatform()) {
        const { Share } = await import("@capacitor/share");
        const { Haptics, ImpactStyle } = await import("@capacitor/haptics");
        await Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
        await Share.share(payload);
        return;
      }
    } catch {
      /* Web or plugins unavailable — fall through. */
    }
    if (navigator.share) {
      await navigator.share(payload).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url).catch(() => undefined);
  }

  return (
    <button type="button" onClick={() => void share()} className="text-[var(--sky)] hover:text-[var(--beige)]">
      Share
    </button>
  );
}
