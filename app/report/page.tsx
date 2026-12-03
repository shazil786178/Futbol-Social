import { PageShell } from "@/components/layout/page-shell";
import { ReportForm } from "@/components/safety/report-form";
import { privateMeta } from "@/lib/seo/site";
import { createClient } from "@/lib/supabase/server";

export const metadata = privateMeta("Report content", "/report");

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; id?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <PageShell>
      <p className="fs-kicker">Safety</p>
      <h1 className="fs-display mt-2 text-4xl text-[var(--beige)]">Report content</h1>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-[var(--beige-muted)]">
        Tell us about harassment, spam, hate, or a copyright problem. Reports are visible
        only to you and the people who run Futbol Social.
      </p>
      <div className="mt-8">
        <ReportForm
          signedIn={Boolean(user)}
          targetType={params.type ?? "other"}
          targetId={params.id ?? ""}
        />
      </div>
    </PageShell>
  );
}
