import { Suspense } from "react";
import { Bookmark } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { fetchFamilyPosts } from "@/lib/posts/queries";
import { PostCard } from "@/components/feed/PostCard";
import { EmptyState } from "@/components/ui/StateDisplay";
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

  if (favoritePosts.length === 0) {
    return (
      <EmptyState
        icon={<Bookmark className="h-6 w-6" />}
        title="ยังไม่มีโพสต์ที่บันทึกไว้"
        description="กดไอคอนบุ๊กมาร์กที่มุมขวาของโพสต์เพื่อเก็บภาพโปรดไว้ดูย้อนหลัง"
      />
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-bold text-ms-charcoal">
        รายการโปรด ({favoritePosts.length})
      </h1>
      {favoritePosts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          currentUserId={context.userId}
          currentActorId={context.actorId}
          currentDeviceId={context.deviceProfile ? context.deviceId : null}
          isOwner={context.member?.role === "owner"}
          availableCats={availableCats}
        />
      ))}
    </div>
  );
}

export default function FavoritesPage() {
  return (
    <Suspense fallback={<FeedSkeleton />}>
      <FavoritesContent />
    </Suspense>
  );
}
