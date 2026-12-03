"use client";

import { useActionState } from "react";
import { deleteAccount } from "@/app/profile/actions";

export function DeleteAccountForm({ username }: { username: string }) {
  const [state, action, pending] = useActionState(
    async (_prev: { error?: string }, formData: FormData) => deleteAccount(formData),
    {},
  );

  return (
    <section className="mt-12 border-t border-[var(--line)] pt-6">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--beige-dim)]">
        Delete account
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-[var(--beige-muted)]">
        This removes @{username}, your predictions, chat, and clips from Futbol Social.
        It cannot be undone.
      </p>
      <form action={action} className="mt-4 max-w-sm space-y-3">
        <label className="block text-sm text-[var(--beige-muted)]">
          Type DELETE to confirm
          <input name="confirm" required autoComplete="off" className="fs-field mt-1 w-full" />
        </label>
        {state.error ? <p className="text-sm text-[var(--live)]">{state.error}</p> : null}
        <button type="submit" disabled={pending} className="fs-btn-ghost text-sm text-[var(--live)]">
          {pending ? "Deleting…" : "Delete my account"}
        </button>
      </form>
    </section>
  );
}
