"use client";

import { useState } from "react";
import Link from "next/link";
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
import { ConfirmModal } from "@/components/ui/Modal";
import { useLanguage, useToast } from "@/hooks/useAppSettings";
import { PhotoCarousel } from "./PhotoCarousel";

interface PostCardProps {
  post: PostWithRelations;
  currentUserId: string;
  currentActorId: string;
  currentDeviceId: string | null;
  isOwner: boolean;
  availableCats: Cat[];
  onPostUpdated?: (updated: PostWithRelations) => void;
  onPostDeleted?: (postId: string) => void;
}

export function PostCard({
  post,
  currentUserId,
  currentActorId,
  currentDeviceId,
  isOwner,
  availableCats,
  onPostUpdated,
  onPostDeleted,
}: PostCardProps) {
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const canEdit =
    post.device_id && currentDeviceId
      ? post.device_id === currentDeviceId
      : post.author_id === currentUserId;
  const canDelete = canEdit || isOwner;

  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption ?? "");
  const [editCatIds, setEditCatIds] = useState<string[]>(
    post.cats.map((c) => c.id)
  );
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Likes & Favorites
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
    post.device_profile?.display_name ||
    post.author.display_name ||
    post.author.email.split("@")[0] ||
    "สมาชิกครอบครัว";
  const authorAvatar = post.device_profile?.avatar_url || post.author.avatar_url;
  const initials = authorName.slice(0, 2).toUpperCase();

  async function handleToggleLike() {
    if (likePending) return;
    setLikePending(true);

    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((c) => (nextLiked ? c + 1 : Math.max(0, c - 1)));

    const supabase = createClient();
    const { error } = nextLiked
      ? await supabase.from("post_likes").insert({
          post_id: post.id,
          user_id: currentUserId,
          actor_id: currentActorId,
        })
      : await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", post.id)
          .eq("actor_id", currentActorId);

    if (error) {
      setLiked(!nextLiked);
      setLikesCount((c) => (!nextLiked ? c + 1 : Math.max(0, c - 1)));
      showToast(
        lang === "th" ? "กดหัวใจไม่สำเร็จ" : "Failed to update like",
        "error"
      );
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
      ? await supabase.from("post_favorites").insert({
          post_id: post.id,
          user_id: currentUserId,
          actor_id: currentActorId,
        })
      : await supabase
          .from("post_favorites")
          .delete()
          .eq("post_id", post.id)
          .eq("actor_id", currentActorId);

    if (error) {
      setFavorited(!nextFav);
      showToast(
        lang === "th" ? "บันทึกรายการโปรดไม่สำเร็จ" : "Failed to save favorite",
        "error"
      );
    } else {
      showToast(
        nextFav
          ? lang === "th"
            ? "บันทึกในรายการโปรดแล้ว"
            : "Saved to favorites"
          : lang === "th"
            ? "นำออกจากรายการโปรดแล้ว"
            : "Removed from favorites",
        "info"
      );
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
          device_id,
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
          ),
          device_profile:device_profiles!post_comments_device_id_fkey (
            device_id,
            display_name,
            avatar_url,
            role,
            created_at,
            updated_at
          )
        `
        )
        .eq("post_id", post.id)
        .order("created_at", { ascending: true });

      const normalized = ((data ?? []) as unknown as Array<
        Omit<PostComment, "author" | "device_profile"> & {
          author: PostComment["author"] | PostComment["author"][];
          device_profile:
            | PostComment["device_profile"]
            | PostComment["device_profile"][];
        }
      >).map((row) => ({
        ...row,
        author: Array.isArray(row.author) ? row.author[0] : row.author,
        device_profile: Array.isArray(row.device_profile)
          ? row.device_profile[0]
          : row.device_profile,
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
        device_id: currentDeviceId,
        content: trimmed,
      })
      .select(
        `
        id,
        post_id,
        author_id,
        device_id,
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
        ),
        device_profile:device_profiles!post_comments_device_id_fkey (
          device_id,
          display_name,
          avatar_url,
          role,
          created_at,
          updated_at
        )
      `
      )
      .single();

    if (!error && data) {
      const raw = data as unknown as Omit<
        PostComment,
        "author" | "device_profile"
      > & {
        author: PostComment["author"] | PostComment["author"][];
        device_profile:
          | PostComment["device_profile"]
          | PostComment["device_profile"][];
      };
      const newComment: PostComment = {
        ...raw,
        author: Array.isArray(raw.author) ? raw.author[0] : raw.author,
        device_profile: Array.isArray(raw.device_profile)
          ? raw.device_profile[0]
          : raw.device_profile,
      };
      setComments((prev) => [...prev, newComment]);
      setCommentsCount((c) => c + 1);
      setCommentText("");
    } else {
      showToast(
        lang === "th" ? "ส่งความคิดเห็นไม่สำเร็จ" : "Failed to post comment",
        "error"
      );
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
    const supabase = createClient();
    const trimmedCaption = editCaption.trim() || null;

    const { error: updateError } = await supabase
      .from("posts")
      .update({ caption: trimmedCaption })
      .eq("id", post.id);

    if (updateError) {
      showToast(
        lang === "th" ? "บันทึกการแก้ไขไม่สำเร็จ" : "Failed to update post",
        "error"
      );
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

    showToast(lang === "th" ? "แก้ไขโพสต์เรียบร้อย" : "Post updated");
    setSaving(false);
    setEditing(false);
  }

  async function handleConfirmDeletePost() {
    setDeleting(true);
    const supabase = createClient();
    const storagePaths = post.photos.map((p) => p.storage_path).filter(Boolean);

    if (storagePaths.length > 0) {
      const { error: storageError } = await supabase.storage
        .from("cat-photos")
        .remove(storagePaths);

      if (storageError) {
        showToast(
          lang === "th" ? "ลบไฟล์ไม่สำเร็จ" : "Failed to delete media files",
          "error"
        );
        setDeleting(false);
        return;
      }
    }

    const { error: deleteError } = await supabase
      .from("posts")
      .delete()
      .eq("id", post.id);

    if (deleteError) {
      showToast(
        lang === "th" ? "ลบโพสต์ไม่สำเร็จ" : "Failed to delete post",
        "error"
      );
      setDeleting(false);
      return;
    }

    setConfirmDeleteOpen(false);
    showToast(lang === "th" ? "ลบโพสต์เรียบร้อย" : "Post deleted");
    onPostDeleted?.(post.id);
  }

  return (
    <>
      <article className="overflow-hidden rounded-2xl border border-ms-border bg-ms-surface shadow-xs transition">
        {/* Author Header */}
        <header className="relative flex items-center justify-between px-4 py-3.5">
          <Link
            href={`/family/${encodeURIComponent(post.device_id || post.author_id)}`}
            className="group flex items-center gap-3"
          >
            {authorAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={authorAvatar}
                alt={authorName}
                className="h-9 w-9 rounded-full object-cover ring-1 ring-ms-sage"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ms-cream text-xs font-bold text-ms-forest">
                {initials}
              </div>
            )}
            <div>
              <p className="text-sm font-semibold text-ms-charcoal group-hover:text-ms-forest">
                {authorName}
              </p>
              <p className="text-[11px] text-ms-muted">
                {formatRelativeTime(post.created_at)}
              </p>
            </div>
          </Link>

          {(canEdit || canDelete) && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                disabled={deleting}
                aria-label="ตัวเลือกโพสต์"
                className="flex h-8 w-8 items-center justify-center rounded-full text-ms-muted hover:bg-ms-cream"
              >
                {deleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MoreHorizontal className="h-4.5 w-4.5" />
                )}
              </button>

              {menuOpen && (
                <div className="absolute right-0 z-20 mt-1 w-36 overflow-hidden rounded-xl border border-ms-border bg-ms-surface py-1 shadow-lg">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditCaption(post.caption ?? "");
                        setEditCatIds(post.cats.map((c) => c.id));
                        setEditing(true);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-ms-charcoal hover:bg-ms-cream/60"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {lang === "th" ? "แก้ไขโพสต์" : "Edit post"}
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setConfirmDeleteOpen(true);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {lang === "th" ? "ลบโพสต์" : "Delete post"}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </header>

        {/* Photos / Videos */}
        <PhotoCarousel photos={post.photos} />

        {/* Interactions, Cats, Caption & Comments */}
        <div className="space-y-2.5 px-4 py-3.5">
          <div className="flex items-center justify-between text-ms-muted">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={handleToggleLike}
                disabled={likePending}
                className="inline-flex items-center gap-1.5 text-xs font-medium transition hover:text-rose-500 active:scale-95"
                aria-label="กดหัวใจ"
              >
                <Heart
                  className={`h-5 w-5 transition-transform duration-200 ${
                    liked ? "scale-110 fill-rose-500 text-rose-500" : ""
                  }`}
                />
                <span>{likesCount}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleComments}
                className="inline-flex items-center gap-1.5 text-xs font-medium transition hover:text-ms-forest"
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
              className="transition hover:text-ms-forest active:scale-95"
            >
              <Bookmark
                className={`h-5 w-5 transition ${
                  favorited ? "fill-ms-forest text-ms-forest" : ""
                }`}
              />
            </button>
          </div>

          {editing ? (
            <div className="space-y-3 rounded-xl border border-ms-border bg-ms-bg p-3">
              <textarea
                rows={3}
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                placeholder={
                  lang === "th" ? "แก้ไขแคปชัน..." : "Edit caption..."
                }
                className="w-full rounded-lg border border-ms-border bg-ms-surface p-2.5 text-sm text-ms-charcoal outline-none focus:border-ms-forest"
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
                            ? "bg-ms-forest text-white"
                            : "bg-ms-surface text-ms-charcoal ring-1 ring-ms-border"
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
                  className="inline-flex items-center gap-1 rounded-lg border border-ms-border bg-ms-surface px-3 py-1.5 text-xs font-medium text-ms-muted"
                >
                  <X className="h-3.5 w-3.5" />
                  {lang === "th" ? "ยกเลิก" : "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  disabled={saving}
                  className="inline-flex items-center gap-1 rounded-lg bg-ms-forest px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  {saving
                    ? lang === "th"
                      ? "กำลังบันทึก..."
                      : "Saving..."
                    : lang === "th"
                      ? "บันทึก"
                      : "Save"}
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
                      className="inline-flex items-center gap-1 rounded-full bg-ms-cream/70 px-2.5 py-0.5 text-xs font-medium text-ms-forest"
                    >
                      <PawPrint className="h-3 w-3" />
                      {cat.name}
                    </span>
                  ))}
                </div>
              )}

              {post.caption && (
                <p className="whitespace-pre-line text-sm leading-relaxed text-ms-charcoal">
                  {post.caption}
                </p>
              )}
            </>
          )}

          {/* Comments Drawer */}
          {commentsOpen && (
            <div className="mt-2 space-y-3 border-t border-ms-border pt-3">
              {loadingComments ? (
                <p className="text-xs text-ms-muted">
                  {lang === "th"
                    ? "กำลังโหลดความคิดเห็น..."
                    : "Loading comments..."}
                </p>
              ) : comments.length === 0 ? (
                <p className="text-xs text-ms-muted">
                  {lang === "th"
                    ? "ยังไม่มีความคิดเห็น มาคอมเมนต์แรกกันเลย"
                    : "No comments yet. Be the first!"}
                </p>
              ) : (
                <ul className="space-y-2">
                  {comments.map((c) => {
                    const name =
                      c.device_profile?.display_name ||
                      c.author?.display_name ||
                      c.author?.email?.split("@")[0] ||
                      "สมาชิก";
                    const canDeleteComment =
                      (c.device_id && currentDeviceId
                        ? c.device_id === currentDeviceId
                        : c.author_id === currentUserId) || isOwner;
                    return (
                      <li
                        key={c.id}
                        className="flex items-start justify-between gap-2 rounded-xl bg-ms-bg px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-ms-charcoal">
                            {name}{" "}
                          </span>
                          <span className="text-ms-charcoal/90">
                            {c.content}
                          </span>
                          <p className="mt-0.5 text-[10px] text-ms-muted">
                            {formatRelativeTime(c.created_at)}
                          </p>
                        </div>
                        {canDeleteComment && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(c.id)}
                            aria-label="ลบความคิดเห็น"
                            className="text-ms-muted hover:text-red-500"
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
                  placeholder={
                    lang === "th"
                      ? "เขียนความคิดเห็น..."
                      : "Write a comment..."
                  }
                  className="flex-1 rounded-xl border border-ms-border bg-ms-bg px-3 py-2 text-xs text-ms-charcoal outline-none focus:border-ms-forest focus:bg-ms-surface"
                />
                <button
                  type="submit"
                  disabled={postingComment || !commentText.trim()}
                  aria-label="ส่งความคิดเห็น"
                  className="flex items-center justify-center rounded-xl bg-ms-forest px-3 py-2 text-white disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
      </article>

      <ConfirmModal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDeletePost}
        loading={deleting}
        title={lang === "th" ? "ยืนยันการลบโพสต์" : "Delete Post"}
        description={
          lang === "th"
            ? "ต้องการลบโพสต์และไฟล์รูปภาพ/วิดีโอทั้งหมดในโพสต์นี้ใช่ไหม? การกระทำนี้ไม่สามารถย้อนกลับได้"
            : "Delete this post and all its media files? This cannot be undone."
        }
        confirmLabel={lang === "th" ? "ลบโพสต์" : "Delete"}
        cancelLabel={lang === "th" ? "ยกเลิก" : "Cancel"}
      />
    </>
  );
}
