"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ImagePlus,
  Camera,
  X,
  PawPrint,
  Plus,
  Loader2,
  Send,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Cat } from "@/types/database";
import { CameraCaptureModal } from "./CameraCaptureModal";

interface SelectedPhoto {
  id: string;
  file: File;
  previewUrl: string;
}

interface CreatePostFormProps {
  userId: string;
  initialCats: Cat[];
}

const MAX_PHOTOS = 10;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export function CreatePostForm({ userId, initialCats }: CreatePostFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [photos, setPhotos] = useState<SelectedPhoto[]>([]);
  const [caption, setCaption] = useState("");
  const [cats, setCats] = useState<Cat[]>(initialCats);
  const [selectedCatIds, setSelectedCatIds] = useState<string[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [addingCat, setAddingCat] = useState(false);
  const [showAddCat, setShowAddCat] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setError(null);
    const remainingSlots = MAX_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setError(`อัปโหลดได้สูงสุด ${MAX_PHOTOS} รูปต่อโพสต์`);
      return;
    }

    const accepted: SelectedPhoto[] = [];
    for (const file of files.slice(0, remainingSlots)) {
      if (!file.type.startsWith("image/")) {
        setError("กรุณาเลือกไฟล์รูปภาพเท่านั้น");
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        setError(`ไฟล์ ${file.name} มีขนาดเกิน 10MB`);
        continue;
      }
      accepted.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setPhotos((prev) => [...prev, ...accepted]);
    e.target.value = "";
  }

  function handleCapturedPhoto(file: File) {
    if (photos.length >= MAX_PHOTOS) {
      setError(`อัปโหลดได้สูงสุด ${MAX_PHOTOS} รูปต่อโพสต์`);
      return;
    }
    setError(null);
    setPhotos((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
      },
    ]);
  }

  function removePhoto(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((p) => p.id !== id);
    });
  }

  function toggleCat(catId: string) {
    setSelectedCatIds((prev) =>
      prev.includes(catId)
        ? prev.filter((id) => id !== catId)
        : [...prev, catId]
    );
  }

  async function handleQuickAddCat() {
    const trimmed = newCatName.trim();
    if (!trimmed) return;

    setAddingCat(true);
    setError(null);

    const supabase = createClient();
    const { data, error: catError } = await supabase
      .from("cats")
      .insert({
        name: trimmed,
        created_by: userId,
      })
      .select("*")
      .single();

    if (catError || !data) {
      setError("เพิ่มชื่อน้องแมวไม่สำเร็จ");
      setAddingCat(false);
      return;
    }

    const created = data as Cat;
    setCats((prev) => [...prev, created]);
    setSelectedCatIds((prev) => [...prev, created.id]);
    setNewCatName("");
    setShowAddCat(false);
    setAddingCat(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (photos.length === 0) {
      setError("กรุณาเลือกรูปภาพอย่างน้อย 1 รูป");
      return;
    }

    setSubmitting(true);
    setError(null);

    const supabase = createClient();
    let createdPostId: string | null = null;
    const uploadedPaths: string[] = [];

    try {
      const { data: postData, error: postError } = await supabase
        .from("posts")
        .insert({
          author_id: userId,
          caption: caption.trim() || null,
        })
        .select("id")
        .single();

      if (postError || !postData) {
        throw new Error(postError?.message ?? "สร้างโพสต์ไม่สำเร็จ");
      }

      const postId: string = postData.id;
      createdPostId = postId;

      const photoRows: Array<{
        post_id: string;
        storage_path: string;
        public_url: string;
        display_order: number;
      }> = [];

      for (let i = 0; i < photos.length; i++) {
        const item = photos[i];
        const ext = item.file.name.split(".").pop()?.toLowerCase() || "jpg";
        const storagePath = `${userId}/${postId}/${crypto.randomUUID()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("cat-photos")
          .upload(storagePath, item.file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) {
          throw new Error(`อัปโหลดรูปที่ ${i + 1} ไม่สำเร็จ: ${uploadError.message}`);
        }

        uploadedPaths.push(storagePath);

        const {
          data: { publicUrl },
        } = supabase.storage.from("cat-photos").getPublicUrl(storagePath);

        photoRows.push({
          post_id: postId,
          storage_path: storagePath,
          public_url: publicUrl,
          display_order: i,
        });
      }

      const { error: photosInsertError } = await supabase
        .from("post_photos")
        .insert(photoRows);

      if (photosInsertError) {
        throw new Error(photosInsertError.message);
      }

      if (selectedCatIds.length > 0) {
        const catRows = selectedCatIds.map((catId) => ({
          post_id: postId,
          cat_id: catId,
        }));
        const { error: catsError } = await supabase
          .from("post_cats")
          .insert(catRows);

        if (catsError) {
          throw new Error(catsError.message);
        }
      }

      photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      router.push("/");
      router.refresh();
    } catch (err) {
      if (uploadedPaths.length > 0) {
        await supabase.storage.from("cat-photos").remove(uploadedPaths);
      }
      if (createdPostId) {
        await supabase.from("posts").delete().eq("id", createdPostId);
      }
      setError(
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการโพสต์รูป"
      );
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-amber-100 bg-white p-5 shadow-xs"
    >
      <div>
        <h1 className="text-lg font-bold text-zinc-900">โพสต์รูปน้องแมว</h1>
        <p className="text-xs text-zinc-500">
          เลือกได้สูงสุด {MAX_PHOTOS} รูป (ไฟล์ละไม่เกิน 10MB)
        </p>
      </div>

      {/* Image Picker & Previews */}
      <div className="space-y-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFilesSelected}
          className="hidden"
        />

        {photos.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5">
            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="group relative aspect-square overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.previewUrl}
                  alt={`ตัวอย่างรูป ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(photo.id)}
                  aria-label="ลบรูปนี้"
                  className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {photos.length < MAX_PHOTOS && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/70 px-4 py-6 text-amber-800 transition hover:bg-amber-100/70"
            >
              <Camera className="h-7 w-7 text-amber-600" />
              <span className="text-sm font-semibold">
                เปิดกล้องถ่ายรูป (มีกรอบ)
              </span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50/30 px-4 py-6 text-amber-800 transition hover:bg-amber-50"
            >
              <ImagePlus className="h-7 w-7 text-amber-500" />
              <span className="text-sm font-medium">
                {photos.length === 0
                  ? "เลือกรูปจากเครื่อง"
                  : `เพิ่มรูปอีก (${photos.length}/${MAX_PHOTOS})`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Caption */}
      <div>
        <label
          htmlFor="caption"
          className="mb-1.5 block text-sm font-medium text-zinc-700"
        >
          แคปชัน
        </label>
        <textarea
          id="caption"
          rows={3}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="เล่าความน่ารักของน้องแมวในรูปนี้..."
          className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 p-3 text-sm text-zinc-900 outline-none transition focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/20"
        />
      </div>

      {/* Tag Cats */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-zinc-700">
            เลือกน้องแมวในรูป
          </span>
          <button
            type="button"
            onClick={() => setShowAddCat((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 hover:text-amber-700"
          >
            <Plus className="h-3.5 w-3.5" />
            เพิ่มชื่อน้องแมว
          </button>
        </div>

        {showAddCat && (
          <div className="flex gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="ชื่อน้องแมว เช่น ถุงเงิน"
              className="flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={handleQuickAddCat}
              disabled={addingCat || !newCatName.trim()}
              className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              {addingCat ? "..." : "เพิ่ม"}
            </button>
          </div>
        )}

        {cats.length === 0 ? (
          <p className="text-xs text-zinc-400">
            ยังไม่มีรายชื่อน้องแมว กด &ldquo;เพิ่มชื่อน้องแมว&rdquo; ด้านบนได้เลย
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {cats.map((cat) => {
              const selected = selectedCatIds.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCat(cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? "bg-amber-500 text-white shadow-xs"
                      : "bg-amber-50 text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                  }`}
                >
                  <PawPrint className="h-3 w-3" />
                  {cat.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-600">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || photos.length === 0}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-amber-500/25 transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            กำลังอัปโหลดรูป...
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            แชร์รูปให้ครอบครัว
          </>
        )}
      </button>

      {cameraOpen && (
        <CameraCaptureModal
          onClose={() => setCameraOpen(false)}
          onCapture={handleCapturedPhoto}
        />
      )}
    </form>
  );
}
