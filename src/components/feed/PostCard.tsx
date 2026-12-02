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
  Send,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Cat, PostComment, PostWithRelations } from "@/types/database";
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

  // Likes & Favorites (optimistic state)
  const [liked, setLiked] = useState(post.liked_by_me);
  const [likesCount, setLikesCount] = useState(post.likes_count);
  const [likePending, setLikePending] = useState(false);

  const [favorited, setFavorited] = useState(post.favorited_by_me);
  const [favPending, setFavPending] = useState(false);

  // Comments
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentsCount, setCommentsCount] = useState(post.comments_count);
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  const authorName =
    post.author.display_name ||
    post.author.email.split("@")[0] ||
    "สมาชิกครอบครัว";
  const initials = authorName.slice(0, 2).toUpperCase();

  async function handleToggleLike() {
    if (likePending) return;
    setLikePending(true);

    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((c) => (nextLiked ? c + 1 : Math.max(0, c - 1)));

    const supabase = createClient();
    const { error } = nextLiked
      ? await supabase
          .from("post_likes")
          .insert({ post_id: post.id, user_id: currentUserId })
      : await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", post.id)
          .eq("user_id", currentUserId);

    if (error) {
      setLiked(!nextLiked);
      setLikesCount((c) => (!nextLiked ? c + 1 : Math.max(0, c - 1)));
    }
    setLikePending(false);
  }

  async function handleToggleFavorite() {
    if (favPending) return;
    setFavPending(true);

    const nextFav = !favorited;
    setFavorited(nextFav);

    const supabase = createClient();
    const { error } = nextFav
      ? await supabase
          .from("post_favorites")
          .insert({ post_id: post.id, user_id: currentUserId })
      : await supabase
          .from("post_favorites")
          .delete()
          .eq("post_id", post.id)
          .eq("user_id", currentUserId);

    if (error) {
      setFavorited(!nextFav);
    }
    setFavPending(false);
  }

  async function handleToggleComments() {
    const nextOpen = !commentsOpen;
    setCommentsOpen(nextOpen);

    if (nextOpen && !commentsLoaded) {
      setLoadingComments(true);
      const supabase = createClient();
      const { data } = await supabase
        .from("post_comments")
        .select(
          `
          id,
          post_id,
          author_id,
          content,
          created_at,
          updated_at,
          author:profiles!post_comments_author_id_fkey (
            id,
            email,
            display_name,
            avatar_url,
            created_at,
            updated_at
          )
        `
        )
        .eq("post_id", post.id)
        .order("created_at", { ascending: true });

      const normalized = ((data ?? []) as unknown as Array<
        Omit<PostComment, "author"> & {
          author: PostComment["author"] | PostComment["author"][];
        }
      >).map((row) => ({
        ...row,
        author: Array.isArray(row.author) ? row.author[0] : row.author,
      }));

      setComments(normalized);
      setCommentsLoaded(true);
      setLoadingComments(false);
    }
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || postingComment) return;

    setPostingComment(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("post_comments")
      .insert({
        post_id: post.id,
        author_id: currentUserId,
        content: trimmed,
      })
      .select(
        `
        id,
        post_id,
        author_id,
        content,
        created_at,
        updated_at,
        author:profiles!post_comments_author_id_fkey (
          id,
          email,
          display_name,
          avatar_url,
          created_at,
          updated_at
        )
      `
      )
      .single();

    if (!error && data) {
      const raw = data as unknown as Omit<PostComment, "author"> & {
        author: PostComment["author"] | PostComment["author"][];
      };
      const newComment: PostComment = {
        ...raw,
        author: Array.isArray(raw.author) ? raw.author[0] : raw.author,
      };
      setComments((prev) => [...prev, newComment]);
      setCommentsCount((c) => c + 1);
      setCommentText("");
    }
    setPostingComment(false);
  }

  async function handleDeleteComment(commentId: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from("post_comments")
      .delete()
      .eq("id", commentId);

    if (!error) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setCommentsCount((c) => Math.max(0, c - 1));
    }
  }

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

      {/* Interactions, Cats, Caption & Comments */}
      <div className="space-y-2.5 px-4 py-3">
        <div className="flex items-center justify-between text-zinc-600">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleToggleLike}
              disabled={likePending}
              className="inline-flex items-center gap-1.5 text-xs font-medium transition hover:text-rose-500 active:scale-95"
              aria-label="กดหัวใจ"
            >
              <Heart
                className={`h-5 w-5 transition ${
                  liked ? "fill-rose-500 text-rose-500" : ""
                }`}
              />
              <span>{likesCount}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleComments}
              className="inline-flex items-center gap-1.5 text-xs font-medium transition hover:text-amber-600"
              aria-label="แสดงความคิดเห็น"
            >
              <MessageCircle className="h-5 w-5" />
              <span>{commentsCount}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleFavorite}
            disabled={favPending}
            aria-label="บันทึกรายการโปรด"
            className="transition hover:text-amber-500 active:scale-95"
          >
            <Bookmark
              className={`h-5 w-5 transition ${
                favorited ? "fill-amber-500 text-amber-500" : ""
              }`}
            />
          </button>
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

        {/* Comments Drawer */}
        {commentsOpen && (
          <div className="mt-2 space-y-3 border-t border-zinc-100 pt-3">
            {loadingComments ? (
              <p className="text-xs text-zinc-400">กำลังโหลดความคิดเห็น...</p>
            ) : comments.length === 0 ? (
              <p className="text-xs text-zinc-400">
                ยังไม่มีความคิดเห็น มาคอมเมนต์แรกกันเลย
              </p>
            ) : (
              <ul className="space-y-2">
                {comments.map((c) => {
                  const name =
                    c.author?.display_name ||
                    c.author?.email?.split("@")[0] ||
                    "สมาชิก";
                  const canDeleteComment =
                    c.author_id === currentUserId || isOwner;
                  return (
                    <li
                      key={c.id}
                      className="flex items-start justify-between gap-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-zinc-900">
                          {name}{" "}
                        </span>
                        <span className="text-zinc-700">{c.content}</span>
                        <p className="mt-0.5 text-[10px] text-zinc-400">
                          {formatRelativeTime(c.created_at)}
                        </p>
                      </div>
                      {canDeleteComment && (
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.id)}
                          aria-label="ลบความคิดเห็น"
                          className="text-zinc-400 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="เขียนความคิดเห็น..."
                className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50/50 px-3 py-2 text-xs outline-none focus:border-amber-500 focus:bg-white"
              />
              <button
                type="submit"
                disabled={postingComment || !commentText.trim()}
                aria-label="ส่งความคิดเห็น"
                className="flex items-center justify-center rounded-xl bg-amber-500 px-3 py-2 text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
