import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { FamilyManager } from "@/components/family/FamilyManager";
import type { FamilyInvite, FamilyMember, Profile } from "@/types/database";

async function FamilyContent() {
  const context = await getFamilyContext();
  const supabase = await createClient();
  const isOwner = context.member?.role === "owner";

  const [{ data: memberRows }, invitesRes] = await Promise.all([
    supabase
      .from("family_members")
      .select(
        `
        user_id,
        role,
        joined_at,
        profile:profiles!family_members_user_id_fkey (
          id,
          email,
          display_name,
          avatar_url,
          created_at,
          updated_at
        )
      `
      )
      .order("joined_at", { ascending: true }),
    isOwner
      ? supabase
          .from("family_invites")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20)
      : Promise.resolve({ data: [] }),
  ]);

  const members: FamilyMember[] = (
    (memberRows ?? []) as unknown as Array<{
      user_id: string;
      role: FamilyMember["role"];
      joined_at: string;
      profile: Profile | Profile[] | null;
    }>
  ).map((row) => ({
    user_id: row.user_id,
    role: row.role,
    joined_at: row.joined_at,
    profile: Array.isArray(row.profile)
      ? row.profile[0]
      : (row.profile ?? undefined),
  }));

  return (
    <FamilyManager
      currentUserId={context.userId}
      isOwner={isOwner}
      initialMembers={members}
      initialInvites={(invitesRes.data as FamilyInvite[] | null) ?? []}
    />
  );
}

export default function FamilyPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-amber-100 bg-white" />
      }
    >
      <FamilyContent />
    </Suspense>
  );
}
