"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { blockUser } from "@/app/safety/actions";

export function BlockAndReport({
  userId,
  username,
  signedIn,
}: {
  userId: string;
  username: string;
  signedIn: boolean;
}) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!signedIn) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
      <button
        type="button"
        disabled={pending || done}
        className="text-[var(--beige-dim)] hover:text-[var(--beige)]"
        onClick={() => {
          setError(null);
          start(async () => {
            const res = await blockUser(userId);
            if (res.error) setError(res.error);
            else setDone(true);
          });
        }}
      >
        {done ? "Blocked" : pending ? "Blocking…" : `Block @${username}`}
      </button>
      <Link href={`/report?type=user&id=${userId}`} className="text-[var(--beige-dim)] hover:text-[var(--sky)]">
        Report @{username}
      </Link>
      {error ? <span className="text-[var(--live)]">{error}</span> : null}
    </div>
  );
}
