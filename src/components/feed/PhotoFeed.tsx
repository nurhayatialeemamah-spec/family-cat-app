"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Cat, PostWithRelations } from "@/types/database";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/StateDisplay";
import { useLanguage } from "@/hooks/useAppSettings";
import { PostCard } from "./PostCard";

interface PhotoFeedProps {
  initialPosts: PostWithRelations[];
  initialHasMore: boolean;
  currentUserId: string;
  currentActorId: string;
  currentDeviceId: string | null;
  currentDisplayName: string;
  currentAvatarUrl: string | null;
  isOwner: boolean;
  availableCats: Cat[];
}

export function PhotoFeed({
  initialPosts,
  initialHasMore,
  currentUserId,
  currentActorId,
  currentDeviceId,
  currentDisplayName,
  currentAvatarUrl,
  isOwner,
  availableCats,
}: PhotoFeedProps) {
  const router = useRouter();
  const { lang } = useLanguage();
  const [posts, setPosts] = useState<PostWithRelations[]>(initialPosts);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [page, setPage] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasNewPosts, setHasNewPosts] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("family-feed-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts" },
        (payload) => {
          const newDeviceId = (payload.new as { device_id?: string | null })
            .device_id;
          if (!currentDeviceId || newDeviceId !== currentDeviceId) {
            setHasNewPosts(true);
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "posts" },
        (payload) => {
          const deletedId = (payload.old as { id?: string }).id;
          if (deletedId) {
            setPosts((prev) => prev.filter((p) => p.id !== deletedId));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentDeviceId]);

  async function handleRefreshFeed() {
    setHasNewPosts(false);
    const res = await fetch("/api/posts?page=0&limit=10");
    if (res.ok) {
      const data = (await res.json()) as {
        posts: PostWithRelations[];
        hasMore: boolean;
      };
      setPosts(data.posts);
      setHasMore(data.hasMore);
      setPage(0);
    }
    router.refresh();
  }

  async function handleLoadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setError(null);

    const nextPage = page + 1;
    try {
      const res = await fetch(`/api/posts?page=${nextPage}&limit=10`);
      if (!res.ok) {
        throw new Error(
          lang === "th"
            ? "โหลดโพสต์เพิ่มเติมไม่สำเร็จ"
            : "Failed to load more posts"
        );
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
        err instanceof Error
          ? err.message
          : lang === "th"
            ? "เกิดข้อผิดพลาดในการโหลดข้อมูล"
            : "Something went wrong"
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

  const greetingCard = (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-ms-border bg-ms-surface p-4 shadow-xs">
      <div className="flex min-w-0 items-center gap-3">
        {currentAvatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={currentAvatarUrl}
            alt={currentDisplayName}
            className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-ms-sage"
          />
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ms-cream text-xs font-bold text-ms-forest">
            {currentDisplayName.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-ms-charcoal">
            {lang === "th"
              ? `สวัสดี, ${currentDisplayName}`
              : `Hello, ${currentDisplayName}`}
          </p>
          <p className="truncate text-xs text-ms-muted">
            {lang === "th"
              ? "วันนี้มีรูปน่ารักๆ มาฝากครอบครัวไหม?"
              : "Any cute moments to share today?"}
          </p>
        </div>
      </div>

      <Link href="/upload" className="shrink-0">
        <Button size="sm">
          <Camera className="h-4 w-4" />
          {lang === "th" ? "แชร์รูป" : "Share"}
        </Button>
      </Link>
    </div>
  );

  if (posts.length === 0) {
    return (
      <div className="space-y-4">
        {greetingCard}
        <EmptyState
          icon={<Camera className="h-6 w-6" />}
          title={
            lang === "th"
              ? "ยังไม่มีช่วงเวลาดีๆ ในฟีด"
              : "No moments shared yet"
          }
          description={
            lang === "th"
              ? "มาเริ่มต้นแชร์ภาพหรือวิดีโอสั้นๆ ของน้องแมวและครอบครัวกันเลย"
              : "Start sharing your first cat photo or short video with the family."
          }
          action={
            <Link href="/upload">
              <Button>
                <Camera className="h-4 w-4" />
                {lang === "th" ? "แชร์ช่วงเวลาแรก" : "Share First Moment"}
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {greetingCard}
      {hasNewPosts && (
        <button
          type="button"
          onClick={handleRefreshFeed}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ms-forest px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-90"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {lang === "th"
            ? "มีโพสต์ใหม่จากครอบครัว! แตะเพื่อรีเฟรช"
            : "New family moments! Tap to refresh"}
        </button>
      )}

      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          currentUserId={currentUserId}
          currentActorId={currentActorId}
          currentDeviceId={currentDeviceId}
          isOwner={isOwner}
          availableCats={availableCats}
          onPostUpdated={handlePostUpdated}
          onPostDeleted={handlePostDeleted}
        />
      ))}

      {error && <ErrorState message={error} onRetry={handleLoadMore} />}

      {hasMore && (
        <div className="pt-2 text-center">
          <Button
            variant="secondary"
            size="md"
            loading={loadingMore}
            onClick={handleLoadMore}
          >
            {loadingMore
              ? lang === "th"
                ? "กำลังโหลด..."
                : "Loading..."
              : lang === "th"
                ? "โหลดเพิ่มเติม"
                : "Load More"}
          </Button>
        </div>
      )}
    </div>
  );
}
