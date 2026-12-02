"use client";

import { useState } from "react";
import {
  Heart,
  MessageCircle,
  Bookmark,
  PawPrint,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
  Check,
  Loader2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Cat, PostWithRelations } from "@/types/database";
import { formatRelativeTime } from "@/lib/utils/time";
import { PhotoCarousel } from "./PhotoCarousel";

interface PostCardProps {
  post: PostWithRelations;
  currentUserId: string;
  isOwner: boolean;
  availableCats: Cat[];
  onPostUpdated?: (updated: PostWithRelations) => void;
  onPostDeleted?: (postId: string) => void;
}

export function PostCard({
  post,
  currentUserId,
  isOwner,
  availableCats,
  onPostUpdated,
  onPostDeleted,
}: PostCardProps) {
  const canEdit = post.author_id === currentUserId;
  const canDelete = canEdit || isOwner;

  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption ?? "");
  const [editCatIds, setEditCatIds] = useState<string[]>(
    post.cats.map((c) => c.id)
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const authorName =
    post.author.display_name ||
    post.author.email.split("@")[0] ||
    "สมาชิกครอบครัว";
  const initials = authorName.slice(0, 2).toUpperCase();

  function toggleEditCat(catId: string) {
    setEditCatIds((prev) =>
      prev.includes(catId)
        ? prev.filter((id) => id !== catId)
        : [...prev, catId]
    );
  }

  async function handleSaveEdit() {
    setSaving(true);
    setActionError(null);

    const supabase = createClient();
    const trimmedCaption = editCaption.trim() || null;

    const { error: updateError } = await supabase
      .from("posts")
      .update({ caption: trimmedCaption })
      .eq("id", post.id);

    if (updateError) {
      setActionError("บันทึกการแก้ไขไม่สำเร็จ");
      setSaving(false);
      return;
    }

    // Sync post_cats
    await supabase.from("post_cats").delete().eq("post_id", post.id);
    if (editCatIds.length > 0) {
      await supabase
        .from("post_cats")
        .insert(editCatIds.map((catId) => ({ post_id: post.id, cat_id: catId })));
    }

    const updatedCats = availableCats.filter((c) => editCatIds.includes(c.id));
    onPostUpdated?.({
      ...post,
      caption: trimmedCaption,
      cats: updatedCats,
    });

    setSaving(false);
    setEditing(false);
  }

  async function handleDeletePost() {
    if (!window.confirm("ต้องการลบโพสต์และรูปภาพทั้งหมดในโพสต์นี้ใช่ไหม?")) {
      return;
    }

    setDeleting(true);
    setMenuOpen(false);
    setActionError(null);

    const supabase = createClient();
    const storagePaths = post.photos.map((p) => p.storage_path).filter(Boolean);

    if (storagePaths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from("cat-photos")
        .remove(storagePaths);

      if (storageError) {
        setActionError("ลบไฟล์รูปภาพไม่สำเร็จ");
        setDeleting(false);
        return;
      }
    }

    const { error: deleteError } = await supabase
      .from("posts")
      .delete()
      .eq("id", post.id);

    if (deleteError) {
      setActionError("ลบโพสต์ไม่สำเร็จ");
      setDeleting(false);
      return;
    }

    onPostDeleted?.(post.id);
  }

  return (
    <article className="overflow-hidden rounded-2xl border border-amber-100 bg-white shadow-xs">
      {/* Author Header */}
      <header className="relative flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          {post.author.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.author.avatar_url}
              alt={authorName}
              className="h-9 w-9 rounded-full object-cover ring-1 ring-amber-200"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">
              {initials}
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-zinc-900">{authorName}</p>
            <p className="text-[11px] text-zinc-400">
              {formatRelativeTime(post.created_at)}
            </p>
          </div>
        </div>

        {(canEdit || canDelete) && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              disabled={deleting}
              aria-label="ตัวเลือกโพสต์"
              className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100"
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MoreHorizontal className="h-4.5 w-4.5" />
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 z-20 mt-1 w-36 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 shadow-lg">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditCaption(post.caption ?? "");
                      setEditCatIds(post.cats.map((c) => c.id));
                      setEditing(true);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    แก้ไขโพสต์
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={handleDeletePost}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    ลบโพสต์
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </header>

      {/* Photos */}
      <PhotoCarousel photos={post.photos} />

      {/* Caption, Cats & Counts */}
      <div className="space-y-2.5 px-4 py-3">
        <div className="flex items-center justify-between text-zinc-600">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
              <Heart
                className={`h-4.5 w-4.5 ${
                  post.liked_by_me ? "fill-rose-500 text-rose-500" : ""
                }`}
              />
              {post.likes_count}
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
              <MessageCircle className="h-4.5 w-4.5" />
              {post.comments_count}
            </span>
          </div>
          <Bookmark
            className={`h-4.5 w-4.5 ${
              post.favorited_by_me ? "fill-amber-500 text-amber-500" : ""
            }`}
          />
        </div>

        {actionError && (
          <p className="text-xs text-red-600">{actionError}</p>
        )}

        {editing ? (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/40 p-3">
            <textarea
              rows={3}
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
              placeholder="แก้ไขแคปชัน..."
              className="w-full rounded-lg border border-zinc-200 bg-white p-2.5 text-sm outline-none focus:border-amber-500"
            />

            {availableCats.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {availableCats.map((cat) => {
                  const active = editCatIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleEditCat(cat.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? "bg-amber-500 text-white"
                          : "bg-white text-amber-800 ring-1 ring-amber-200"
                      }`}
                    >
                      <PawPrint className="h-3 w-3" />
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600"
              >
                <X className="h-3.5 w-3.5" />
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={saving}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                {saving ? "กำลังบันทึก..." : "บันทึก"}
              </button>
            </div>
          </div>
        ) : (
          <>
            {post.cats.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {post.cats.map((cat) => (
                  <span
                    key={cat.id}
                    className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200/70"
                  >
                    <PawPrint className="h-3 w-3" />
                    {cat.name}
                  </span>
                ))}
              </div>
            )}

            {post.caption && (
              <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-800">
                {post.caption}
              </p>
            )}
          </>
        )}
      </div>
    </article>
  );
}
