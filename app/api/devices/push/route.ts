import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as {
    token?: string;
    platform?: string;
  } | null;
  const token = body?.token?.trim();
  const platform = body?.platform === "ios" || body?.platform === "android" ? body.platform : "web";
  if (!token || token.length > 4096) {
    return NextResponse.json({ error: "Missing device token." }, { status: 400 });
  }

  const { error } = await supabase.from("push_tokens").upsert(
    {
      user_id: user.id,
      token,
      platform,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,token" },
  );
  if (error) {
    return NextResponse.json(
      {
        error: /push_tokens|schema cache/i.test(error.message)
          ? "Run supabase/migrations/020_store_readiness.sql first."
          : error.message,
      },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true });
}
