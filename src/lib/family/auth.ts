import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FamilyMember, Profile } from "@/types/database";

export interface FamilyContext {
  userId: string;
  email: string;
  profile: Profile | null;
  member: FamilyMember;
}

export async function getFamilyContext(): Promise<FamilyContext> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [{ data: member }, { data: profile }] = await Promise.all([
    supabase
      .from("family_members")
      .select("user_id, role, joined_at")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("id, email, display_name, avatar_url, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  if (!member) {
    redirect("/join");
  }

  return {
    userId: user.id,
    email: user.email ?? "",
    profile: (profile as Profile | null) ?? null,
    member: member as FamilyMember,
  };
}
