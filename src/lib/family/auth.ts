import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { FamilyMember, Profile } from "@/types/database";

export const GUEST_USER_ID = "00000000-0000-0000-0000-000000000000";

export interface FamilyContext {
  isAuthenticated: boolean;
  userId: string;
  email: string;
  profile: Profile | null;
  member: FamilyMember | null;
}

export async function getFamilyContext(): Promise<FamilyContext> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      isAuthenticated: false,
      userId: GUEST_USER_ID,
      email: "family@mycats.local",
      profile: {
        id: GUEST_USER_ID,
        email: "family@mycats.local",
        display_name: "ครอบครัว MY CATS",
        avatar_url: null,
        created_at: "",
        updated_at: "",
      },
      member: {
        user_id: GUEST_USER_ID,
        role: "owner",
        joined_at: "",
      },
    };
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

  const defaultMember: FamilyMember = {
    user_id: user.id,
    role: "member",
    joined_at: "",
  };

  return {
    isAuthenticated: true,
    userId: user.id,
    email: user.email ?? "",
    profile: (profile as Profile | null) ?? null,
    member: (member as FamilyMember | null) ?? defaultMember,
  };
}
