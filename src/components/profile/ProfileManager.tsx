"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  User,
  Users,
  ChevronRight,
  Languages,
  Sun,
  Moon,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { saveDeviceProfile } from "@/lib/family/device";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useLanguage, useTheme, useToast } from "@/hooks/useAppSettings";
import type { PostWithRelations } from "@/types/database";

interface ProfileManagerProps {
  isAuthenticated: boolean;
  userId: string;
  actorId: string;
  email: string;
  initialName: string;
  initialAvatarUrl: string | null;
  roleLabel: string;
  familyCount: number;
  myPosts: PostWithRelations[];
}

export function ProfileManager({
  isAuthenticated,
  userId,
  actorId,
  email,
  initialName,
  initialAvatarUrl,
  roleLabel,
  familyCount,
  myPosts,
}: ProfileManagerProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { lang, setLang } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(initialName);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `avatars/${actorId}/${crypto.randomUUID()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("cat-photos")
        .upload(path, file, { upsert: false });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("cat-photos").getPublicUrl(path);

      if (isAuthenticated) {
        const { error: updErr } = await supabase
          .from("profiles")
          .update({ avatar_url: publicUrl })
          .eq("id", userId);
        if (updErr) throw updErr;
      } else {
        await saveDeviceProfile(displayName || "สมาชิกครอบครัว", publicUrl);
      }

      setAvatarUrl(publicUrl);
      showToast(
        lang === "th" ? "อัปเดตรูปโปรไฟล์แล้ว" : "Profile photo updated"
      );
      router.refresh();
    } catch {
      showToast(
        lang === "th"
          ? "อัปโหลดรูปโปรไฟล์ไม่สำเร็จ"
          : "Failed to upload avatar",
        "error"
      );
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  }

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) return;

    setSaving(true);
    try {
      const supabase = createClient();
      if (isAuthenticated) {
        const { error } = await supabase
          .from("profiles")
          .update({ display_name: trimmed })
          .eq("id", userId);
        if (error) throw error;
      } else {
        await saveDeviceProfile(trimmed, avatarUrl);
      }
      showToast(lang === "th" ? "บันทึกชื่อเรียบร้อย" : "Profile updated");
      router.refresh();
    } catch {
      showToast(
        lang === "th" ? "บันทึกข้อมูลไม่สำเร็จ" : "Failed to save profile",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Profile Header & Edit Name */}
      <Card>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="relative">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={displayName}
                className="h-20 w-20 rounded-full object-cover ring-2 ring-ms-sage"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-ms-cream text-ms-forest">
                <User className="h-9 w-9" />
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              aria-label="เปลี่ยนรูปโปรไฟล์"
              className="absolute right-0 bottom-0 flex h-8 w-8 items-center justify-center rounded-full bg-ms-forest text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
            >
              <Camera className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h1 className="text-lg font-bold text-ms-charcoal">
                {displayName}
              </h1>
              <span className="rounded-full bg-ms-cream px-2.5 py-0.5 text-[11px] font-semibold uppercase text-ms-forest">
                {roleLabel}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-ms-muted">
              {isAuthenticated
                ? email
                : lang === "th"
                  ? "บัญชีประจำเครื่องมือถือนี้"
                  : "Device family account"}
            </p>
            <p className="mt-2 text-xs font-medium text-ms-charcoal">
              {lang === "th"
                ? `โพสต์ทั้งหมด ${myPosts.length} รายการ`
                : `${myPosts.length} posts shared`}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSaveName}
          className="mt-5 space-y-3 border-t border-ms-border pt-4"
        >
          <Input
            id="profile-name"
            label={lang === "th" ? "ชื่อที่แสดง" : "Display Name"}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />

          <div className="flex justify-end">
            <Button type="submit" size="sm" loading={saving}>
              <Check className="h-4 w-4" />
              {lang === "th" ? "บันทึกโปรไฟล์" : "Save Profile"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Family Members Link */}
      <Card padded={false}>
        <Link
          href="/family"
          className="flex items-center justify-between p-4 transition hover:bg-ms-cream/40"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ms-cream text-ms-forest">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ms-charcoal">
                {lang === "th"
                  ? `สมาชิกครอบครัว (${familyCount})`
                  : `Family Members (${familyCount})`}
              </p>
              <p className="text-xs text-ms-muted">
                {lang === "th"
                  ? "ส่องโพสต์ของคนในบ้าน และลบบัญชีที่เกิน"
                  : "View member posts and manage devices"}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-ms-muted" />
        </Link>
      </Card>

      {/* Language & Theme Settings */}
      <Card className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-ms-charcoal">
            <Languages className="h-4 w-4 text-ms-forest" />
            <span>{lang === "th" ? "ภาษา / Language" : "Language"}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setLang("th");
                showToast("เปลี่ยนเป็นภาษาไทยแล้ว");
              }}
              className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                lang === "th"
                  ? "border-ms-forest bg-ms-forest text-white"
                  : "border-ms-border bg-ms-bg text-ms-charcoal hover:bg-ms-cream/60"
              }`}
            >
              🇹🇭 ภาษาไทย
            </button>
            <button
              type="button"
              onClick={() => {
                setLang("en");
                showToast("Switched to English");
              }}
              className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                lang === "en"
                  ? "border-ms-forest bg-ms-forest text-white"
                  : "border-ms-border bg-ms-bg text-ms-charcoal hover:bg-ms-cream/60"
              }`}
            >
              🇬🇧 English
            </button>
          </div>
        </div>

        <div className="space-y-2 border-t border-ms-border pt-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-ms-charcoal">
            {theme === "light" ? (
              <Sun className="h-4 w-4 text-ms-forest" />
            ) : (
              <Moon className="h-4 w-4 text-ms-forest" />
            )}
            <span>{lang === "th" ? "ธีมหน้าจอ" : "Appearance"}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                theme === "light"
                  ? "border-ms-forest bg-ms-forest text-white"
                  : "border-ms-border bg-ms-bg text-ms-charcoal hover:bg-ms-cream/60"
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Light Mode
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                theme === "dark"
                  ? "border-ms-forest bg-ms-forest text-white"
                  : "border-ms-border bg-ms-bg text-ms-charcoal hover:bg-ms-cream/60"
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Dark Mode
            </button>
          </div>
        </div>
      </Card>

      {/* Own Posts Grid */}
      <Card>
        <h2 className="text-sm font-semibold text-ms-charcoal">
          {lang === "th" ? "โพสต์ของคุณ" : "My Posts"}
        </h2>

        {myPosts.length === 0 ? (
          <p className="mt-3 text-xs text-ms-muted">
            {lang === "th"
              ? "คุณยังไม่ได้โพสต์รูปภาพหรือวิดีโอ"
              : "You haven't shared any moments yet."}
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {myPosts.map((post) => {
              const thumb = post.photos[0];
              return (
                <Link
                  key={post.id}
                  href="/"
                  className="aspect-square overflow-hidden rounded-xl bg-ms-cream"
                >
                  {thumb ? (
                    thumb.media_type === "video" ? (
                      <video
                        src={thumb.public_url}
                        className="h-full w-full object-cover"
                        muted
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb.public_url}
                        alt={post.caption ?? "โพสต์"}
                        className="h-full w-full object-cover"
                      />
                    )
                  ) : null}
                </Link>
              );
            })}
          </div>
        )}
      </Card>

      {/* About MY SPACE */}
      <div className="flex items-center justify-center gap-1.5 py-2 text-xs text-ms-muted">
        <Sparkles className="h-3.5 w-3.5 text-ms-forest" />
        <span>MY SPACE • Private Family Photo Sharing App</span>
      </div>
    </div>
  );
}
