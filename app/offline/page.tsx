import { PageShell } from "@/components/layout/page-shell";
import { privateMeta } from "@/lib/seo/site";

export const metadata = privateMeta("Offline", "/offline");

export default function OfflinePage() {
  return (
    <PageShell>
      <p className="fs-kicker">No connection</p>
      <h1 className="fs-display mt-2 text-4xl text-[var(--beige)]">You are offline</h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--beige-muted)]">
        Live scores and chat need a connection. This page stays on the phone so the app
        still opens. Try again when you are back on a network.
      </p>
    </PageShell>
  );
}
