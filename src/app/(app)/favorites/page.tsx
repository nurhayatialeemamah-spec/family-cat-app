import { Suspense } from "react";
import { Bookmark } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/family/auth";
import { fetchFamilyPosts } from "@/lib/posts/queries";
import { PostCard } from "@/components/feed/PostCard";
import type { Cat } from "@/types/database";

async function FavoritesContent() {
  const context = await getFamilyContext();
  const supabase = await createClient();

  if (!context.isAuthenticated) {
    return (
      <div className="rounded-3xl border border-dashed border-amber-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
          <Bookmark className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-base font-semibold text-zinc-900">
          รายการโปรดของคุณ
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          เข้าสู่ระบบเพื่อบันทึกและดูรูปน้องแมวที่คุณชื่นชอบ
        </p>
      </div>
    );
  }

  const [{ data: favRows }, { posts }, { data: cats }] = await Promise.all([
    supabase
      .from("post_favorites")
      .select("post_id")
      .eq("user_id", context.userId),
    fetchFamilyPosts(supabase, context.userId, { page: 0, pageSize: 50 }),
    supabase.from("cats").select("*").order("name", { ascending: true }),
  ]);

  const favIds = new Set((favRows ?? []).map((r) => r.post_id as string));
  const favoritePosts = posts.filter((p) => favIds.has(p.id));
  const availableCats = (cats as Cat[] | null) ?? [];

  if (favoritePosts.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-amber-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
          <Bookmark className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-base font-semibold text-zinc-900">
          ยังไม่มีโพสต์ที่บันทึกไว้
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          กดไอคอนบุ๊กมาร์กที่มุมขวาของโพสต์เพื่อเก็บภาพโปรดไว้ดูย้อนหลัง
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-bold text-zinc-900">
        รายการโปรด ({favoritePosts.length})
      </h1>
      {favoritePosts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          currentUserId={context.userId}
          isOwner={context.member?.role === "owner"}
          availableCats={availableCats}
        />
      ))}
    </div>
  );
}

export default function FavoritesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-amber-100 bg-white" />
      }
    >
      <FavoritesContent />
    </Suspense>
  );
}
