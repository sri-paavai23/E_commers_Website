import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { AdminRecord } from "@/types/database";

export async function getVerifiedAdmin(): Promise<AdminRecord | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: admin } = await supabase
    .from("admins")
    .select("user_id, email, created_at")
    .eq("user_id", user.id)
    .maybeSingle();

  return admin;
}

/**
 * Protects admin Server Components and Server Actions.
 * Refuses anyone who is not signed in or not listed in `public.admins`.
 */
export async function requireAdmin(): Promise<AdminRecord> {
  const admin = await getVerifiedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }
  return admin;
}
