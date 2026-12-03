"use server";

import { redirect } from "next/navigation";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function deleteAccount(formData: FormData): Promise<{ error?: string }> {
  if (formData.get("confirm")?.toString().trim() !== "DELETE") {
    return { error: "Type DELETE in capitals to confirm." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile");

  if (!hasAdminClient()) {
    return {
      error: "Deletion needs the service role key on the server. Email us from this account if it is missing.",
    };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { error: error.message };

  await supabase.auth.signOut();
  redirect("/?account=deleted");
}
