import { NextResponse } from "next/server";
import { arenaDemoEnabled } from "@/lib/arena/demo";
import { openDemoCorner } from "@/lib/arena/engine";
import type { PitchSide } from "@/lib/arena/types";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";

function authorized(request: Request) {
  if (arenaDemoEnabled()) return true;
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  if (auth === `Bearer ${secret}`) return true;
  const url = new URL(request.url);
  return url.searchParams.get("secret") === secret;
}

/**
 * Opens one fake corner. Local dev and ARENA_DEMO=1 can call it openly.
 * A Vercel preview can also call it with the existing CRON_SECRET.
 */
export async function POST(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasAdminClient()) {
    return NextResponse.json(
      { error: "Set SUPABASE_SERVICE_ROLE_KEY before opening a demo corner." },
      { status: 503 },
    );
  }

  const url = new URL(request.url);
  let matchId = url.searchParams.get("match");
  let side = url.searchParams.get("side");
  if (!matchId) {
    try {
      const body = (await request.json()) as { match?: string; side?: string };
      matchId = body.match ?? null;
      side = side ?? body.side ?? null;
    } catch {
      /* query string only */
    }
  }

  if (!matchId) {
    return NextResponse.json({ error: "Pass ?match=<match id>" }, { status: 400 });
  }
  const attacking: PitchSide = side === "away" ? "away" : "home";
  const result = await openDemoCorner(createAdminClient(), matchId, attacking);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, roundId: result.roundId, side: attacking });
}
