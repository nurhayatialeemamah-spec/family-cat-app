import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { fetchFamilyPosts } from "@/lib/posts/queries";
import { ProfileManager } from "@/components/profile/ProfileManager";
import { FeedSkeleton } from "@/components/ui/Skeleton";

async function ProfileContent() {
  const context = await getFamilyContext();
  const supabase = await createClient();

  const [{ posts }, { count: deviceCount }, { count: accountCount }] =
    await Promise.all([
      fetchFamilyPosts(supabase, context.actorId, { page: 0, pageSize: 50 }),
      supabase
        .from("device_profiles")
        .select("*", { count: "exact", head: true }),
      supabase
        .from("family_members")
        .select("*", { count: "exact", head: true }),
    ]);

  const myPosts = posts.filter((p) =>
    context.isAuthenticated
      ? p.author_id === context.userId
      : context.deviceId
        ? p.device_id === context.deviceId
        : true
  );

  return (
    <ProfileManager
      isAuthenticated={context.isAuthenticated}
      userId={context.userId}
      actorId={context.actorId}
      email={context.email}
      initialName={context.displayName}
      initialAvatarUrl={context.avatarUrl}
      roleLabel={context.member?.role ?? "member"}
      familyCount={(deviceCount ?? 0) + (accountCount ?? 0)}
      myPosts={myPosts}
    />
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}
