"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const REASONS = ["Harassment", "Spam", "Hate", "Copyright", "Other"] as const;

export async function reportContent(formData: FormData): Promise<{ error?: string; ok?: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to report." };

  const reason = formData.get("reason")?.toString() ?? "";
  const details = formData.get("details")?.toString().trim() || null;
  const targetType = formData.get("target_type")?.toString() ?? "other";
  const targetId = formData.get("target_id")?.toString().trim() || null;
  const allowed = new Set(["user", "message", "clip", "post", "other"]);
  if (!REASONS.includes(reason as (typeof REASONS)[number])) {
    return { error: "Choose a reason." };
  }
  if (!allowed.has(targetType)) return { error: "Unknown report type." };

  const { error } = await supabase.from("content_reports").insert({
    reporter_id: user.id,
    target_type: targetType,
    target_id: targetId,
    reason,
    details,
  });
  if (error) {
    return {
      error: /content_reports|schema cache/i.test(error.message)
        ? "Run supabase/migrations/019_store_readiness.sql, then try again."
        : error.message,
    };
  }
  return { ok: true };
}

export async function blockUser(blockedId: string): Promise<{ error?: string; ok?: boolean }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in to block." };
  if (user.id === blockedId) return { error: "You cannot block yourself." };

  const { error } = await supabase.from("user_blocks").insert({
    blocker_id: user.id,
    blocked_id: blockedId,
  });
  if (error && error.code !== "23505") {
    return {
      error: /user_blocks|schema cache/i.test(error.message)
        ? "Run supabase/migrations/019_store_readiness.sql, then try again."
        : error.message,
    };
  }
  revalidatePath("/matches");
  return { ok: true };
}

