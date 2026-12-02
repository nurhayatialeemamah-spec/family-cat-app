import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { fetchFamilyPosts } from "@/lib/posts/queries";
import { PhotoFeed } from "@/components/feed/PhotoFeed";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import type { Cat } from "@/types/database";

async function FeedContent() {
  const context = await getFamilyContext();
  const supabase = await createClient();

  const [{ posts, hasMore }, { data: cats }] = await Promise.all([
    fetchFamilyPosts(supabase, context.actorId, { page: 0, pageSize: 10 }),
    supabase.from("cats").select("*").order("name", { ascending: true }),
  ]);

  return (
    <PhotoFeed
      initialPosts={posts}
      initialHasMore={hasMore}
      currentUserId={context.userId}
      currentActorId={context.actorId}
      currentDeviceId={context.deviceProfile ? context.deviceId : null}
      currentDisplayName={context.displayName}
      currentAvatarUrl={context.avatarUrl}
      isOwner={context.member?.role === "owner"}
      availableCats={(cats as Cat[] | null) ?? []}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <FeedContent />
    </Suspense>
  );
}
