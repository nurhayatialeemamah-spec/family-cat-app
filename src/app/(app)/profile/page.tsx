import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { fetchFamilyPosts } from "@/lib/posts/queries";
import { ProfileManager } from "@/components/profile/ProfileManager";
import { FeedSkeleton } from "@/components/ui/Skeleton";

async function ProfileContent() {
  const context = await getFamilyContext();
  const supabase = await createClient();

  const { posts } = await fetchFamilyPosts(supabase, context.actorId, {
    page: 0,
    pageSize: 50,
  });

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
