"use client";

import { useState } from "react";
import Link from "next/link";
import { Camera, Loader2 } from "lucide-react";
import type { Cat, PostWithRelations } from "@/types/database";
import { PostCard } from "./PostCard";

interface PhotoFeedProps {
  initialPosts: PostWithRelations[];
  initialHasMore: boolean;
  currentUserId: string;
  isOwner: boolean;
  availableCats: Cat[];
}

export function PhotoFeed({
  initialPosts,
  initialHasMore,
  currentUserId,
  isOwner,
  availableCats,
}: PhotoFeedProps) {
  const [posts, setPosts] = useState<PostWithRelations[]>(initialPosts);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLoadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setError(null);

    const nextPage = page + 1;
    try {
      const res = await fetch(`/api/posts?page=${nextPage}&limit=10`);
      if (!res.ok) {
        throw new Error("โหลดโพสต์เพิ่มเติมไม่สำเร็จ");
      }
      const data = (await res.json()) as {
        posts: PostWithRelations[];
        hasMore: boolean;
      };

      setPosts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const fresh = data.posts.filter((p) => !existingIds.has(p.id));
        return [...prev, ...fresh];
      });
      setHasMore(data.hasMore);
      setPage(nextPage);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการโหลดข้อมูล"
      );
    } finally {
      setLoadingMore(false);
    }
  }

  function handlePostUpdated(updated: PostWithRelations) {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  function handlePostDeleted(postId: string) {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  if (posts.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-amber-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
          <Camera className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-zinc-900">
          ยังไม่มีรูปน้องแมวในฟีด
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          มาเริ่มต้นแชร์ภาพความน่ารักของน้องแมวในบ้านกันเลย!
        </p>
        <Link
          href="/upload"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-amber-500/25 transition hover:bg-amber-600"
        >
          <Camera className="h-4 w-4" />
          โพสต์รูปแรก
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          currentUserId={currentUserId}
          isOwner={isOwner}
          availableCats={availableCats}
          onPostUpdated={handlePostUpdated}
          onPostDeleted={handlePostDeleted}
        />
      ))}

      {error && (
        <p className="text-center text-xs text-red-600">{error}</p>
      )}

      {hasMore && (
        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-white px-5 py-2.5 text-sm font-medium text-amber-800 shadow-xs transition hover:bg-amber-50 disabled:opacity-60"
          >
            {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
            {loadingMore ? "กำลังโหลด..." : "โหลดรูปเพิ่มเติม"}
          </button>
        </div>
      )}
    </div>
  );
}
