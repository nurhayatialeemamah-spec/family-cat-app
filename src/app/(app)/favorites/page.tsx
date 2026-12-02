import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { fetchFamilyPosts } from "@/lib/posts/queries";
import { FavoritesGallery } from "@/components/favorites/FavoritesGallery";
import { FeedSkeleton } from "@/components/ui/Skeleton";
import type { Cat } from "@/types/database";

async function FavoritesContent() {
  const context = await getFamilyContext();
  const supabase = await createClient();

  const [{ data: favRows }, { posts }, { data: cats }] = await Promise.all([
    supabase
      .from("post_favorites")
      .select("post_id")
      .eq("actor_id", context.actorId),
    fetchFamilyPosts(supabase, context.actorId, { page: 0, pageSize: 50 }),
    supabase.from("cats").select("*").order("name", { ascending: true }),
  ]);

  const favIds = new Set((favRows ?? []).map((r) => r.post_id as string));
  const favoritePosts = posts.filter((p) => favIds.has(p.id));
  const availableCats = (cats as Cat[] | null) ?? [];

  return (
    <FavoritesGallery
      initialPosts={favoritePosts}
      currentUserId={context.userId}
      currentActorId={context.actorId}
      currentDeviceId={context.deviceProfile ? context.deviceId : null}
      isOwner={context.member?.role === "owner"}
      availableCats={availableCats}
    />
  );
}

export default function FavoritesPage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <FavoritesContent />
    </Suspense>
  );
}
