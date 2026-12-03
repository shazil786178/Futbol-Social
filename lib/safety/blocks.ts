import { createClient } from "@/lib/supabase/server";

export async function listBlockedIds(userId: string): Promise<Set<string>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_blocks")
    .select("blocked_id")
    .eq("blocker_id", userId);
  if (error || !data) return new Set();
  return new Set(data.map((row) => row.blocked_id as string));
}
