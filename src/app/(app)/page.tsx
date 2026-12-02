import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { fetchFamilyPosts } from "@/lib/posts/queries";
import { PhotoFeed } from "@/components/feed/PhotoFeed";
import type { Cat } from "@/types/database";

async function FeedContent() {
  const context = await getFamilyContext();
  const supabase = await createClient();

  const [{ posts, hasMore }, { data: cats }] = await Promise.all([
    fetchFamilyPosts(supabase, context.userId, { page: 0, pageSize: 10 }),
    supabase.from("cats").select("*").order("name", { ascending: true }),
  ]);

  return (
    <PhotoFeed
      initialPosts={posts}
      initialHasMore={hasMore}
      currentUserId={context.userId}
      isOwner={context.member?.role === "owner"}
      availableCats={(cats as Cat[] | null) ?? []}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-72 animate-pulse rounded-2xl border border-amber-100 bg-white" />
          <div className="h-72 animate-pulse rounded-2xl border border-amber-100 bg-white" />
        </div>
      }
    >
      <FeedContent />
    </Suspense>
  );
}
