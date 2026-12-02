"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Check, LogIn, LogOut, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { saveDeviceProfile } from "@/lib/family/device";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useLanguage, useToast } from "@/hooks/useAppSettings";
import type { PostWithRelations } from "@/types/database";

interface ProfileManagerProps {
  isAuthenticated: boolean;
  userId: string;
  actorId: string;
  email: string;
  initialName: string;
  initialAvatarUrl: string | null;
  roleLabel: string;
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
  myPosts,
}: ProfileManagerProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { lang } = useLanguage();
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

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-5">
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
                  ? "ระบุตัวตนตามเครื่องมือถือนี้"
                  : "Device-based family identity"}
            </p>
            <p className="mt-2 text-xs font-medium text-ms-charcoal">
              {lang === "th"
                ? `โพสต์ทั้งหมด ${myPosts.length} รายการ`
                : `${myPosts.length} posts shared`}
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveName} className="mt-5 space-y-3 border-t border-ms-border pt-4">
          <Input
            id="profile-name"
            label={lang === "th" ? "ชื่อที่แสดง" : "Display Name"}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            {isAuthenticated ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
                {lang === "th" ? "ออกจากระบบ" : "Sign Out"}
              </Button>
            ) : (
              <Link href="/login">
                <Button type="button" variant="secondary" size="sm">
                  <LogIn className="h-4 w-4" />
                  {lang === "th" ? "เข้าสู่ระบบ / ผูกบัญชี" : "Sign In / Link"}
                </Button>
              </Link>
            )}

            <Button type="submit" size="sm" loading={saving}>
              <Check className="h-4 w-4" />
              {lang === "th" ? "บันทึกโปรไฟล์" : "Save Profile"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Own Posts Grid */}
      <Card>
        <h2 className="text-sm font-semibold text-ms-charcoal">
          {lang === "th" ? "โพสต์ของคุณ" : "Your Moments"}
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
    </div>
  );
}
