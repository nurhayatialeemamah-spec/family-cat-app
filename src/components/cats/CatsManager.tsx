"use client";

import { useState } from "react";
import { PawPrint, Plus, Pencil, Trash2, X, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Cat } from "@/types/database";

interface CatsManagerProps {
  currentUserId: string;
  isOwner: boolean;
  initialCats: Cat[];
}

function formatAge(birthDate: string | null): string | null {
  if (!birthDate) return null;
  const birth = new Date(birthDate);
  const now = new Date();
  let months =
    (now.getFullYear() - birth.getFullYear()) * 12 +
    (now.getMonth() - birth.getMonth());
  if (months < 0) return null;
  const years = Math.floor(months / 12);
  months = months % 12;
  if (years > 0 && months > 0) return `${years} ปี ${months} เดือน`;
  if (years > 0) return `${years} ปี`;
  return `${months} เดือน`;
}

export function CatsManager({
  currentUserId,
  isOwner,
  initialCats,
}: CatsManagerProps) {
  const [cats, setCats] = useState<Cat[]>(initialCats);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [breed, setBreed] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setName("");
    setNickname("");
    setBreed("");
    setBirthDate("");
    setBio("");
    setEditingId(null);
    setShowForm(false);
    setError(null);
  }

  function startEdit(cat: Cat) {
    setEditingId(cat.id);
    setName(cat.name);
    setNickname(cat.nickname ?? "");
    setBreed(cat.breed ?? "");
    setBirthDate(cat.birth_date ?? "");
    setBio(cat.bio ?? "");
    setShowForm(true);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setSaving(true);
    setError(null);

    const supabase = createClient();
    const payload = {
      name: name.trim(),
      nickname: nickname.trim() || null,
      breed: breed.trim() || null,
      birth_date: birthDate || null,
      bio: bio.trim() || null,
    };

    if (editingId) {
      const { data, error: updError } = await supabase
        .from("cats")
        .update(payload)
        .eq("id", editingId)
        .select("*")
        .single();

      if (updError || !data) {
        setError("บันทึกข้อมูลน้องแมวไม่สำเร็จ");
        setSaving(false);
        return;
      }

      setCats((prev) =>
        prev.map((c) => (c.id === editingId ? (data as Cat) : c))
      );
      setSaving(false);
      resetForm();
      return;
    }

    const { data, error: insError } = await supabase
      .from("cats")
      .insert({ ...payload, created_by: currentUserId })
      .select("*")
      .single();

    if (insError || !data) {
      setError("เพิ่มน้องแมวไม่สำเร็จ");
      setSaving(false);
      return;
    }

    setCats((prev) =>
      [...prev, data as Cat].sort((a, b) => a.name.localeCompare(b.name))
    );
    setSaving(false);
    resetForm();
  }

  async function handleDelete(cat: Cat) {
    if (!window.confirm(`ต้องการลบข้อมูล "${cat.name}" ใช่ไหม?`)) {
      return;
    }

    const supabase = createClient();
    const { error: delError } = await supabase
      .from("cats")
      .delete()
      .eq("id", cat.id);

    if (!delError) {
      setCats((prev) => prev.filter((c) => c.id !== cat.id));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PawPrint className="h-5 w-5 text-amber-500" />
          <h1 className="text-lg font-bold text-zinc-900">
            น้องแมวในบ้าน ({cats.length})
          </h1>
        </div>

        <button
          type="button"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-600"
        >
          {showForm ? (
            <>
              <X className="h-3.5 w-3.5" />
              ปิด
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" />
              เพิ่มน้องแมว
            </>
          )}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-2xl border border-amber-200 bg-white p-4 shadow-xs"
        >
          <h2 className="text-sm font-semibold text-zinc-900">
            {editingId ? "แก้ไขข้อมูลน้องแมว" : "เพิ่มน้องแมวตัวใหม่"}
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                ชื่อ *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น ถุงเงิน"
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                ชื่อเล่น
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="เช่น อ้วน"
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                สายพันธุ์
              </label>
              <input
                type="text"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="เช่น วิเชียรมาศ / Scottish Fold"
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-600">
                วันเกิด
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-600">
              นิสัย / ข้อมูลเพิ่มเติม
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="ชอบกินขนมแมวเลีย นอนเก่ง..."
              className="w-full rounded-xl border border-zinc-200 p-2.5 text-sm outline-none focus:border-amber-500"
            />
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-600"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? "กำลังบันทึก..." : "บันทึก"}
            </button>
          </div>
        </form>
      )}

      {cats.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-amber-200 bg-white p-8 text-center shadow-xs">
          <PawPrint className="mx-auto h-10 w-10 text-amber-400" />
          <p className="mt-3 text-sm font-medium text-zinc-800">
            ยังไม่มีข้อมูลน้องแมว
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            กดปุ่ม &ldquo;เพิ่มน้องแมว&rdquo; เพื่อสร้างโปรไฟล์ให้น้องแมวในบ้าน
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {cats.map((cat) => {
            const age = formatAge(cat.birth_date);
            const canManage = isOwner || cat.created_by === currentUserId;

            return (
              <div
                key={cat.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-amber-100 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                    <PawPrint className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-sm font-bold text-zinc-900">
                        {cat.name}
                      </h2>
                      {cat.nickname && (
                        <span className="text-xs text-zinc-500">
                          ({cat.nickname})
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-2 text-xs text-zinc-500">
                      {cat.breed && <span>พันธุ์: {cat.breed}</span>}
                      {age && <span>อายุ: {age}</span>}
                    </div>
                    {cat.bio && (
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                        {cat.bio}
                      </p>
                    )}
                  </div>
                </div>

                {canManage && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      aria-label="แก้ไขข้อมูลน้องแมว"
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      aria-label="ลบข้อมูลน้องแมว"
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
