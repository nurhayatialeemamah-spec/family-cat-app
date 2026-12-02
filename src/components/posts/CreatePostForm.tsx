"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ImagePlus,
  Camera,
  X,
  PawPrint,
  Plus,
  Send,
  Film,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Cat, MediaType } from "@/types/database";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { useLanguage, useToast } from "@/hooks/useAppSettings";
import { CameraCaptureModal } from "./CameraCaptureModal";

interface SelectedMedia {
  id: string;
  file: File;
  previewUrl: string;
  mediaType: MediaType;
}

interface CreatePostFormProps {
  userId: string;
  deviceId: string | null;
  hasDeviceProfile: boolean;
  initialCats: Cat[];
}

const MAX_MEDIA = 10;
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

export function CreatePostForm({
  userId,
  deviceId,
  hasDeviceProfile,
  initialCats,
}: CreatePostFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const [media, setMedia] = useState<SelectedMedia[]>([]);
  const [caption, setCaption] = useState("");
  const [cats, setCats] = useState<Cat[]>(initialCats);
  const [selectedCatIds, setSelectedCatIds] = useState<string[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [addingCat, setAddingCat] = useState(false);
  const [showAddCat, setShowAddCat] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStepLabel, setUploadStepLabel] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setError(null);
    const remainingSlots = MAX_MEDIA - media.length;
    if (remainingSlots <= 0) {
      setError(
        lang === "th"
          ? `อัปโหลดได้สูงสุด ${MAX_MEDIA} ไฟล์ต่อโพสต์`
          : `Maximum ${MAX_MEDIA} files per post`
      );
      return;
    }

    const accepted: SelectedMedia[] = [];
    for (const file of files.slice(0, remainingSlots)) {
      const isImage = file.type.startsWith("image/");
      const isVideo = file.type.startsWith("video/");
      if (!isImage && !isVideo) {
        setError(
          lang === "th"
            ? "กรุณาเลือกไฟล์รูปภาพหรือวิดีโอเท่านั้น"
            : "Please select image or video files only"
        );
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        setError(
          lang === "th"
            ? `ไฟล์ ${file.name} มีขนาดเกิน 25MB`
            : `File ${file.name} exceeds 25MB`
        );
        continue;
      }
      accepted.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        mediaType: isVideo ? "video" : "image",
      });
    }

    setMedia((prev) => [...prev, ...accepted]);
    e.target.value = "";
  }

  function handleCapturedPhoto(file: File) {
    if (media.length >= MAX_MEDIA) {
      setError(
        lang === "th"
          ? `อัปโหลดได้สูงสุด ${MAX_MEDIA} ไฟล์ต่อโพสต์`
          : `Maximum ${MAX_MEDIA} files per post`
      );
      return;
    }
    setError(null);
    setMedia((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        mediaType: "image",
      },
    ]);
  }

  function removeMedia(id: string) {
    setMedia((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((p) => p.id !== id);
    });
  }

  function moveMedia(index: number, direction: -1 | 1) {
    setMedia((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(targetIndex, 0, item);
      return next;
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
        owner_device_id: hasDeviceProfile ? deviceId : null,
      })
      .select("*")
      .single();

    if (catError || !data) {
      setError(
        lang === "th" ? "เพิ่มชื่อน้องแมวไม่สำเร็จ" : "Failed to add cat"
      );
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
    if (submitting) return;

    if (media.length === 0) {
      setError(
        lang === "th"
          ? "กรุณาเลือกรูปภาพหรือวิดีโออย่างน้อย 1 ไฟล์"
          : "Please select at least 1 photo or video"
      );
      return;
    }

    setSubmitting(true);
    setUploadProgress(5);
    setUploadStepLabel(
      lang === "th" ? "กำลังเตรียมโพสต์..." : "Preparing post..."
    );
    setError(null);

    const supabase = createClient();
    let createdPostId: string | null = null;
    const uploadedPaths: string[] = [];

    try {
      const { data: postData, error: postError } = await supabase
        .from("posts")
        .insert({
          author_id: userId,
          device_id: hasDeviceProfile ? deviceId : null,
          caption: caption.trim() || null,
        })
        .select("id")
        .single();

      if (postError || !postData) {
        throw new Error(postError?.message ?? "สร้างโพสต์ไม่สำเร็จ");
      }

      const postId: string = postData.id;
      createdPostId = postId;

      const mediaRows: Array<{
        post_id: string;
        storage_path: string;
        public_url: string;
        media_type: MediaType;
        display_order: number;
      }> = [];

      for (let i = 0; i < media.length; i++) {
        const item = media[i];
        setUploadStepLabel(
          lang === "th"
            ? `กำลังอัปโหลดไฟล์ที่ ${i + 1} / ${media.length}...`
            : `Uploading ${i + 1} / ${media.length}...`
        );

        const ext =
          item.file.name.split(".").pop()?.toLowerCase() ||
          (item.mediaType === "video" ? "mp4" : "jpg");
        const storagePath = `${userId}/${postId}/${crypto.randomUUID()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("cat-photos")
          .upload(storagePath, item.file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) {
          throw new Error(
            `อัปโหลดไฟล์ที่ ${i + 1} ไม่สำเร็จ: ${uploadError.message}`
          );
        }

        uploadedPaths.push(storagePath);

        const {
          data: { publicUrl },
        } = supabase.storage.from("cat-photos").getPublicUrl(storagePath);

        mediaRows.push({
          post_id: postId,
          storage_path: storagePath,
          public_url: publicUrl,
          media_type: item.mediaType,
          display_order: i,
        });

        setUploadProgress(Math.round(((i + 1) / media.length) * 85) + 10);
      }

      const { error: photosInsertError } = await supabase
        .from("post_photos")
        .insert(mediaRows);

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

      setUploadProgress(100);
      media.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      showToast(
        lang === "th" ? "แชร์ช่วงเวลาเรียบร้อยแล้ว!" : "Moment shared!"
      );
      router.push("/");
      router.refresh();
    } catch (err) {
      if (uploadedPaths.length > 0) {
        await supabase.storage.from("cat-photos").remove(uploadedPaths);
      }
      if (createdPostId) {
        await supabase.from("posts").delete().eq("id", createdPostId);
      }
      const message =
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการโพสต์";
      setError(message);
      showToast(message, "error");
      setSubmitting(false);
      setUploadProgress(0);
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <h1 className="text-lg font-bold text-ms-charcoal">
            {lang === "th" ? "แชร์ช่วงเวลาดีๆ" : "Share a Moment"}
          </h1>
          <p className="text-xs text-ms-muted">
            {lang === "th"
              ? `เลือกรูปภาพหรือวิดีโอสั้นได้สูงสุด ${MAX_MEDIA} ไฟล์ (ไม่เกิน 25MB/ไฟล์)`
              : `Select up to ${MAX_MEDIA} photos or short videos (max 25MB each)`}
          </p>
        </div>

        {/* Media Picker & Previews */}
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={handleFilesSelected}
            className="hidden"
          />

          {media.length > 0 && (
            <div className="grid grid-cols-3 gap-2.5">
              {media.map((item, idx) => (
                <div
                  key={item.id}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-ms-border bg-ms-bg"
                >
                  {item.mediaType === "video" ? (
                    <div className="relative h-full w-full">
                      <video
                        src={item.previewUrl}
                        className="h-full w-full object-cover"
                        muted
                      />
                      <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] text-white">
                        <Film className="h-3 w-3" />
                        Video
                      </span>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt={`ตัวอย่าง ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                    {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeMedia(item.id)}
                    aria-label="ลบไฟล์นี้"
                    className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  {media.length > 1 && (
                    <div className="absolute right-1.5 bottom-1.5 flex gap-1">
                      <button
                        type="button"
                        onClick={() => moveMedia(idx, -1)}
                        disabled={idx === 0}
                        aria-label="เลื่อนไปทางซ้าย"
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white disabled:opacity-35"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveMedia(idx, 1)}
                        disabled={idx === media.length - 1}
                        aria-label="เลื่อนไปทางขวา"
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-black/65 text-white disabled:opacity-35"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {media.length < MAX_MEDIA && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ms-sage bg-ms-bg px-4 py-6 text-ms-forest transition hover:bg-ms-cream/50"
              >
                <Camera className="h-7 w-7" />
                <span className="text-sm font-semibold">
                  {lang === "th"
                    ? "เปิดกล้องถ่ายรูป (มีกรอบ)"
                    : "Camera (with Frames)"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ms-border bg-ms-bg/60 px-4 py-6 text-ms-charcoal transition hover:bg-ms-cream/40"
              >
                <ImagePlus className="h-7 w-7 text-ms-forest" />
                <span className="text-sm font-medium">
                  {media.length === 0
                    ? lang === "th"
                      ? "เลือกรูป / วิดีโอจากเครื่อง"
                      : "Choose Photos / Videos"
                    : lang === "th"
                      ? `เพิ่มไฟล์อีก (${media.length}/${MAX_MEDIA})`
                      : `Add More (${media.length}/${MAX_MEDIA})`}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Caption */}
        <Textarea
          id="caption"
          label={lang === "th" ? "แคปชัน" : "Caption"}
          rows={3}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder={
            lang === "th"
              ? "เล่าเรื่องราวหรือความน่ารักของช่วงเวลานี้..."
              : "Write a warm caption for your family..."
          }
        />

        {/* Tag Cats */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ms-charcoal">
              {lang === "th" ? "แท็กน้องแมวในโพสต์" : "Tag Our Cats"}
            </span>
            <button
              type="button"
              onClick={() => setShowAddCat((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-ms-forest hover:underline"
            >
              <Plus className="h-3.5 w-3.5" />
              {lang === "th" ? "เพิ่มชื่อน้องแมว" : "Add Cat"}
            </button>
          </div>

          {showAddCat && (
            <div className="flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder={
                  lang === "th" ? "ชื่อน้องแมว เช่น ถุงเงิน" : "Cat name"
                }
                className="flex-1 rounded-xl border border-ms-border bg-ms-bg px-3 py-2 text-sm text-ms-charcoal outline-none focus:border-ms-forest"
              />
              <Button
                type="button"
                size="sm"
                loading={addingCat}
                disabled={!newCatName.trim()}
                onClick={handleQuickAddCat}
              >
                {lang === "th" ? "เพิ่ม" : "Add"}
              </Button>
            </div>
          )}

          {cats.length === 0 ? (
            <p className="text-xs text-ms-muted">
              {lang === "th"
                ? "ยังไม่มีรายชื่อน้องแมว กด “เพิ่มชื่อน้องแมว” ด้านบนได้เลย"
                : "No cats yet. Click “Add Cat” above."}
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
                        ? "bg-ms-forest text-white shadow-xs"
                        : "bg-ms-cream/70 text-ms-charcoal hover:bg-ms-cream"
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

        {/* Upload Progress */}
        {submitting && (
          <div className="space-y-1.5 rounded-xl bg-ms-bg p-3">
            <div className="flex justify-between text-xs font-medium text-ms-charcoal">
              <span>{uploadStepLabel}</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-ms-cream">
              <div
                className="h-full bg-ms-forest transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-600">
            {error}
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          loading={submitting}
          disabled={media.length === 0}
          className="w-full"
        >
          <Send className="h-4 w-4" />
          {submitting
            ? lang === "th"
              ? "กำลังอัปโหลด..."
              : "Uploading..."
            : lang === "th"
              ? "แชร์ให้ครอบครัว"
              : "Share with Family"}
        </Button>

        {cameraOpen && (
          <CameraCaptureModal
            onClose={() => setCameraOpen(false)}
            onCapture={handleCapturedPhoto}
          />
        )}
      </form>
    </Card>
  );
}
