import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { FamilyManager } from "@/components/family/FamilyManager";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import type {
  DeviceProfile,
  FamilyInvite,
  FamilyMember,
  Profile,
} from "@/types/database";

async function FamilyContent() {
  const context = await getFamilyContext();
  const supabase = await createClient();
  const isOwner = context.member?.role === "owner";

  const [
    { data: memberRows },
    { data: deviceRows },
    { data: postRows },
    invitesRes,
  ] = await Promise.all([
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
    supabase
      .from("device_profiles")
      .select("*")
      .order("created_at", { ascending: true }),
    supabase.from("posts").select("author_id, device_id"),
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

  const postCountsByAuthor: Record<string, number> = {};
  const postCountsByDevice: Record<string, number> = {};
  for (const row of postRows ?? []) {
    const a = row.author_id as string | null;
    const d = row.device_id as string | null;
    if (a) postCountsByAuthor[a] = (postCountsByAuthor[a] ?? 0) + 1;
    if (d) postCountsByDevice[d] = (postCountsByDevice[d] ?? 0) + 1;
  }

  return (
    <FamilyManager
      currentUserId={context.userId}
      currentDeviceId={context.deviceId}
      isOwner={isOwner}
      initialMembers={members}
      initialDeviceMembers={(deviceRows as DeviceProfile[] | null) ?? []}
      initialInvites={(invitesRes.data as FamilyInvite[] | null) ?? []}
      postCountsByAuthor={postCountsByAuthor}
      postCountsByDevice={postCountsByDevice}
    />
  );
}

export default function FamilyPage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <FamilyContent />
    </Suspense>
  );
}
