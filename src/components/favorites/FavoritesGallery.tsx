"use client";

import { useState } from "react";
import { Bookmark, Film, Heart, X } from "lucide-react";
import type { Cat, PostWithRelations } from "@/types/database";
import { EmptyState } from "@/components/ui/StateDisplay";
import { PostCard } from "@/components/feed/PostCard";
import { useLanguage } from "@/hooks/useAppSettings";

interface FavoritesGalleryProps {
  initialPosts: PostWithRelations[];
  currentUserId: string;
  currentActorId: string;
  currentDeviceId: string | null;
  isOwner: boolean;
  availableCats: Cat[];
}

export function FavoritesGallery({
  initialPosts,
  currentUserId,
  currentActorId,
  currentDeviceId,
  isOwner,
  availableCats,
}: FavoritesGalleryProps) {
  const { lang } = useLanguage();
  const [posts, setPosts] = useState<PostWithRelations[]>(initialPosts);
  const [activePost, setActivePost] = useState<PostWithRelations | null>(null);

  if (posts.length === 0) {
    return (
      <EmptyState
        icon={<Bookmark className="h-6 w-6" />}
        title={
          lang === "th"
            ? "ยังไม่มีโพสต์ที่บันทึกไว้"
            : "No saved favorites yet"
        }
        description={
          lang === "th"
            ? "กดไอคอนบุ๊กมาร์กที่มุมขวาของโพสต์เพื่อเก็บภาพโปรดไว้ดูย้อนหลัง"
            : "Tap the bookmark icon on any post to save it here."
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Bookmark className="h-5 w-5 text-ms-forest" />
        <h1 className="text-lg font-bold text-ms-charcoal">
          {lang === "th"
            ? `รายการโปรด (${posts.length})`
            : `Favorites (${posts.length})`}
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {posts.map((post) => {
          const thumb = post.photos[0];
          return (
            <button
              key={post.id}
              type="button"
              onClick={() => setActivePost(post)}
              className="group relative aspect-square overflow-hidden rounded-2xl border border-ms-border bg-ms-cream text-left"
            >
              {thumb ? (
                thumb.media_type === "video" ? (
                  <>
                    <video
                      src={thumb.public_url}
                      className="h-full w-full object-cover"
                      muted
                    />
                    <span className="absolute top-2 right-2 rounded-lg bg-black/60 p-1 text-white">
                      <Film className="h-3.5 w-3.5" />
                    </span>
                  </>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumb.public_url}
                    alt={post.caption ?? "รูปโปรด"}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                )
              ) : null}

              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-2.5 py-2 text-[11px] text-white">
                <span className="truncate font-medium">
                  {post.device_profile?.display_name ||
                    post.author.display_name ||
                    "MY SPACE"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Heart className="h-3 w-3 fill-white" />
                  {post.likes_count}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {activePost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setActivePost(null)}
        >
          <div
            className="relative w-full max-w-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActivePost(null)}
              aria-label="ปิด"
              className="mb-2 ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-ms-surface text-ms-charcoal shadow-md"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            <PostCard
              post={activePost}
              currentUserId={currentUserId}
              currentActorId={currentActorId}
              currentDeviceId={currentDeviceId}
              isOwner={isOwner}
              availableCats={availableCats}
              onPostDeleted={(deletedId) => {
                setPosts((prev) => prev.filter((p) => p.id !== deletedId));
                setActivePost(null);
              }}
              onPostUpdated={(updated) => {
                setPosts((prev) =>
                  prev.map((p) => (p.id === updated.id ? updated : p))
                );
                setActivePost(updated);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
