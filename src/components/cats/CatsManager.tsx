"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  PawPrint,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Camera,
  ChevronRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Cat } from "@/types/database";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { ConfirmModal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/StateDisplay";
import { useLanguage, useToast } from "@/hooks/useAppSettings";

interface CatsManagerProps {
  currentUserId: string;
  currentDeviceId: string | null;
  currentDisplayName: string;
  isOwner: boolean;
  initialCats: Cat[];
  postCountsByCat: Record<string, number>;
}

function formatAge(birthDate: string | null, lang: "th" | "en"): string | null {
  if (!birthDate) return null;
  const birth = new Date(birthDate);
  const now = new Date();
  let months =
    (now.getFullYear() - birth.getFullYear()) * 12 +
    (now.getMonth() - birth.getMonth());
  if (months < 0) return null;
  const years = Math.floor(months / 12);
  months = months % 12;
  if (lang === "en") {
    if (years > 0 && months > 0) return `${years}y ${months}m`;
    if (years > 0) return `${years}y`;
    return `${months}m`;
  }
  if (years > 0 && months > 0) return `${years} ปี ${months} เดือน`;
  if (years > 0) return `${years} ปี`;
  return `${months} เดือน`;
}

export function CatsManager({
  currentUserId,
  currentDeviceId,
  currentDisplayName,
  isOwner,
  initialCats,
  postCountsByCat,
}: CatsManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { lang } = useLanguage();
  const { showToast } = useToast();

  const [cats, setCats] = useState<Cat[]>(initialCats);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Cat | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [breed, setBreed] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [ownerName, setOwnerName] = useState(currentDisplayName);
  const [bio, setBio] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function resetForm() {
    setName("");
    setNickname("");
    setBreed("");
    setBirthDate("");
    setOwnerName(currentDisplayName);
    setBio("");
    setAvatarFile(null);
    setAvatarPreview(null);
    setEditingId(null);
    setShowForm(false);
  }

  function startEdit(cat: Cat) {
    setEditingId(cat.id);
    setName(cat.name);
    setNickname(cat.nickname ?? "");
    setBreed(cat.breed ?? "");
    setBirthDate(cat.birth_date ?? "");
    setOwnerName(cat.owner_name ?? currentDisplayName);
    setBio(cat.bio ?? "");
    setAvatarFile(null);
    setAvatarPreview(cat.avatar_url);
    setShowForm(true);
  }

  function handleAvatarPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || saving) return;

    setSaving(true);
    const supabase = createClient();

    try {
      let uploadedAvatarUrl: string | undefined;
      if (avatarFile) {
        const ext = avatarFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `cats/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("cat-photos")
          .upload(path, avatarFile, { upsert: false });
        if (upErr) throw upErr;
        const {
          data: { publicUrl },
        } = supabase.storage.from("cat-photos").getPublicUrl(path);
        uploadedAvatarUrl = publicUrl;
      }

      const payload: Record<string, string | null> = {
        name: name.trim(),
        nickname: nickname.trim() || null,
        breed: breed.trim() || null,
        birth_date: birthDate || null,
        owner_name: ownerName.trim() || null,
        bio: bio.trim() || null,
      };
      if (uploadedAvatarUrl) {
        payload.avatar_url = uploadedAvatarUrl;
      }

      if (editingId) {
        const { data, error: updError } = await supabase
          .from("cats")
          .update(payload)
          .eq("id", editingId)
          .select("*")
          .single();

        if (updError || !data) throw updError ?? new Error("Update failed");

        setCats((prev) =>
          prev.map((c) => (c.id === editingId ? (data as Cat) : c))
        );
        showToast(
          lang === "th" ? "อัปเดตข้อมูลน้องแมวแล้ว" : "Cat profile updated"
        );
        resetForm();
        return;
      }

      const { data, error: insError } = await supabase
        .from("cats")
        .insert({
          ...payload,
          created_by: currentUserId,
          owner_device_id: currentDeviceId,
        })
        .select("*")
        .single();

      if (insError || !data) throw insError ?? new Error("Insert failed");

      setCats((prev) =>
        [...prev, data as Cat].sort((a, b) => a.name.localeCompare(b.name))
      );
      showToast(lang === "th" ? "เพิ่มน้องแมวเรียบร้อย" : "Cat added");
      resetForm();
    } catch {
      showToast(
        lang === "th" ? "บันทึกข้อมูลน้องแมวไม่สำเร็จ" : "Failed to save cat",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("cats")
      .delete()
      .eq("id", deleteTarget.id);

    if (error) {
      showToast(
        lang === "th" ? "ลบข้อมูลน้องแมวไม่สำเร็จ" : "Failed to delete cat",
        "error"
      );
    } else {
      setCats((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      showToast(lang === "th" ? "ลบข้อมูลน้องแมวแล้ว" : "Cat deleted");
      setDeleteTarget(null);
    }
    setDeleting(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PawPrint className="h-5 w-5 text-ms-forest" />
          <h1 className="text-lg font-bold text-ms-charcoal">
            {lang === "th"
              ? `น้องแมวของเรา (${cats.length})`
              : `Our Cats (${cats.length})`}
          </h1>
        </div>

        <Button
          size="sm"
          variant={showForm ? "secondary" : "primary"}
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
        >
          {showForm ? (
            <>
              <X className="h-3.5 w-3.5" />
              {lang === "th" ? "ปิด" : "Close"}
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              {lang === "th" ? "เพิ่มน้องแมว" : "Add Cat"}
            </>
          )}
        </Button>
      </div>

      {showForm && (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-sm font-semibold text-ms-charcoal">
              {editingId
                ? lang === "th"
                  ? "แก้ไขโปรไฟล์น้องแมว"
                  : "Edit Cat Profile"
                : lang === "th"
                  ? "เพิ่มน้องแมวตัวใหม่"
                  : "Add New Cat"}
            </h2>

            {/* Cat Avatar Picker */}
            <div className="flex items-center gap-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarPick}
                className="hidden"
              />
              {avatarPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarPreview}
                  alt="รูปน้องแมว"
                  className="h-16 w-16 rounded-2xl object-cover ring-1 ring-ms-sage"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ms-cream text-ms-forest">
                  <PawPrint className="h-7 w-7" />
                </div>
              )}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="h-4 w-4" />
                {lang === "th" ? "เลือกรูปโปรไฟล์แมว" : "Choose Avatar"}
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                id="cat-name"
                label={lang === "th" ? "ชื่อ *" : "Name *"}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === "th" ? "เช่น ถุงเงิน" : "e.g. Luna"}
              />
              <Input
                id="cat-nickname"
                label={lang === "th" ? "ชื่อเล่น" : "Nickname"}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={lang === "th" ? "เช่น อ้วน" : "e.g. Fluffy"}
              />
              <Input
                id="cat-breed"
                label={lang === "th" ? "สายพันธุ์" : "Breed"}
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder={lang === "th" ? "เช่น วิเชียรมาศ" : "e.g. Siamese"}
              />
              <Input
                id="cat-birth"
                type="date"
                label={lang === "th" ? "วันเกิด" : "Birth Date"}
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
            </div>

            <Input
              id="cat-owner"
              label={lang === "th" ? "เจ้าของ / ผู้ดูแล" : "Owner / Caretaker"}
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder={lang === "th" ? "เช่น แม่นุช" : "e.g. Mom"}
            />

            <Textarea
              id="cat-bio"
              label={lang === "th" ? "รายละเอียด / นิสัย" : "Bio / Notes"}
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={
                lang === "th"
                  ? "ชอบกินขนมแมวเลีย นอนเก่ง..."
                  : "Loves treats and sunny naps..."
              }
            />

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={resetForm}>
                {lang === "th" ? "ยกเลิก" : "Cancel"}
              </Button>
              <Button
                type="submit"
                size="sm"
                loading={saving}
                disabled={!name.trim()}
              >
                <Check className="h-3.5 w-3.5" />
                {lang === "th" ? "บันทึก" : "Save"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {cats.length === 0 ? (
        <EmptyState
          icon={<PawPrint className="h-6 w-6" />}
          title={lang === "th" ? "ยังไม่มีโปรไฟล์น้องแมว" : "No cat profiles yet"}
          description={
            lang === "th"
              ? "กดปุ่ม “เพิ่มน้องแมว” เพื่อสร้างโปรไฟล์ให้น้องแมวในบ้าน"
              : "Click “Add Cat” to create your first cat profile."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {cats.map((cat) => {
            const age = formatAge(cat.birth_date, lang);
            const canManage =
              isOwner ||
              (cat.owner_device_id && currentDeviceId
                ? cat.owner_device_id === currentDeviceId
                : cat.created_by === currentUserId);
            const postCount = postCountsByCat[cat.id] ?? 0;

            return (
              <Card key={cat.id} padded={false} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={`/cats/${cat.id}`}
                    className="flex min-w-0 flex-1 items-start gap-3.5 group"
                  >
                    {cat.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cat.avatar_url}
                        alt={cat.name}
                        className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-ms-border"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ms-cream text-ms-forest">
                        <PawPrint className="h-6 w-6" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-sm font-bold text-ms-charcoal group-hover:text-ms-forest">
                          {cat.name}
                        </h2>
                        {cat.nickname && (
                          <span className="text-xs text-ms-muted">
                            ({cat.nickname})
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ms-muted">
                        {cat.breed && <span>{cat.breed}</span>}
                        {age && <span>{age}</span>}
                        {cat.owner_name && (
                          <span>
                            {lang === "th" ? "เจ้าของ:" : "Owner:"}{" "}
                            {cat.owner_name}
                          </span>
                        )}
                      </div>

                      {cat.bio && (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ms-charcoal/85">
                          {cat.bio}
                        </p>
                      )}

                      <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-ms-forest">
                        {lang === "th"
                          ? `ดู ${postCount} โพสต์ของน้อง`
                          : `View ${postCount} moments`}
                        <ChevronRight className="h-3.5 w-3.5" />
                      </p>
                    </div>
                  </Link>

                  {canManage && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        aria-label="แก้ไขข้อมูลน้องแมว"
                        className="rounded-lg p-1.5 text-ms-muted hover:bg-ms-cream hover:text-ms-charcoal"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cat)}
                        aria-label="ลบข้อมูลน้องแมว"
                        className="rounded-lg p-1.5 text-ms-muted hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title={lang === "th" ? "ลบโปรไฟล์น้องแมว" : "Delete Cat Profile"}
        description={
          lang === "th"
            ? `ต้องการลบโปรไฟล์ "${deleteTarget?.name ?? ""}" ใช่ไหม?`
            : `Delete profile "${deleteTarget?.name ?? ""}"?`
        }
      />
    </div>
  );
}
