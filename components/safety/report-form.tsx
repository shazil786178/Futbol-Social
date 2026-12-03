"use client";

import { useActionState } from "react";
import Link from "next/link";
import { reportContent } from "@/app/safety/actions";

export function ReportForm({
  signedIn,
  targetType,
  targetId,
}: {
  signedIn: boolean;
  targetType: string;
  targetId: string;
}) {
  const [state, action, pending] = useActionState(
    async (_prev: { error?: string; ok?: boolean }, formData: FormData) => reportContent(formData),
    {},
  );

  if (!signedIn) {
    return (
      <p className="text-sm text-[var(--beige-muted)]">
        <Link href="/login?next=/report" className="text-[var(--sky)]">
          Sign in
        </Link>{" "}
        to send a report.
      </p>
    );
  }

  if (state.ok) {
    return <p className="text-sm text-[var(--beige)]">Report received. Thank you.</p>;
  }

  return (
    <form action={action} className="max-w-lg space-y-4">
      <input type="hidden" name="target_type" value={targetType} />
      <input type="hidden" name="target_id" value={targetId} />
      <label className="block text-sm text-[var(--beige-muted)]">
        Reason
        <select name="reason" required className="fs-field mt-1 w-full">
          <option value="">Choose</option>
          <option>Harassment</option>
          <option>Spam</option>
          <option>Hate</option>
          <option>Copyright</option>
          <option>Other</option>
        </select>
      </label>
      <label className="block text-sm text-[var(--beige-muted)]">
        Details
        <textarea name="details" rows={4} maxLength={1000} className="fs-field mt-1 w-full" placeholder="What happened, and where?" />
      </label>
      {state.error ? <p className="text-sm text-[var(--live)]">{state.error}</p> : null}
      <button type="submit" disabled={pending} className="fs-btn-primary text-sm">
        {pending ? "Sending…" : "Send report"}
      </button>
    </form>
  );
}
